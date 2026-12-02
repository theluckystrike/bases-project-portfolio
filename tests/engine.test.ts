import { describe, expect, it } from 'vitest';
import {
	buildPortfolioReport,
	computeBudgetHealth,
	extractProjectRisks,
	FREE_PROJECT_CAP,
	parseBasePortfolioConfig,
	type PortfolioSourceNote,
} from '../src/engine';

describe('parseBasePortfolioConfig', () => {
	it('returns defaults when baseYaml is empty', () => {
		const cfg = parseBasePortfolioConfig('');
		expect(cfg.viewName).toBe('Executive Project Portfolio');
		expect(cfg.folderFilter).toBe('');
		expect(cfg.columns.length).toBeGreaterThan(3);
	});

	it('parses view name, folder, tag, portfolio, rag, and columns', () => {
		const yaml = `
views:
  - type: table
    name: Q4 Engineering Portfolio
    filters:
      and:
        - file.inFolder("Projects/2026")
        - file.hasTag("#project")
        - portfolio == "Platform"
        - rag == "red"
    order:
      - title
      - rag
      - budget
`;
		const cfg = parseBasePortfolioConfig(yaml);
		expect(cfg.viewName).toBe('Q4 Engineering Portfolio');
		expect(cfg.folderFilter).toBe('Projects/2026');
		expect(cfg.tagFilter).toBe('project');
		expect(cfg.portfolioFilter).toBe('Platform');
		expect(cfg.ragFilter).toBe('red');
		expect(cfg.columns).toEqual(['title', 'rag', 'budget']);
	});
});

describe('computeBudgetHealth', () => {
	it('marks healthy spend and progress as green', () => {
		const h = computeBudgetHealth(100000, 60000, 70, 0, null);
		expect(h.rag).toBe('green');
		expect(h.spendPercent).toBe(60);
		expect(h.variance).toBe(40000);
		expect(h.overBudget).toBe(false);
	});

	it('marks tight spend or one high risk as amber', () => {
		const h = computeBudgetHealth(100000, 96000, 90, 0, null);
		expect(h.rag).toBe('amber');
		const h2 = computeBudgetHealth(100000, 50000, 60, 1, null);
		expect(h2.rag).toBe('amber');
	});

	it('marks major budget overrun as red', () => {
		const h = computeBudgetHealth(100000, 118000, 55, 0, null);
		expect(h.rag).toBe('red');
		expect(h.overBudget).toBe(true);
		expect(h.variance).toBe(-18000);
	});

	it('marks two or more open high risks as red', () => {
		const h = computeBudgetHealth(100000, 40000, 50, 2, null);
		expect(h.rag).toBe('red');
	});

	it('respects explicit RAG status override', () => {
		const h = computeBudgetHealth(100000, 30000, 80, 0, 'amber');
		expect(h.rag).toBe('amber');
	});

	it('handles zero budget safely without NaN', () => {
		const h = computeBudgetHealth(0, 0, 0, 0, null);
		expect(h.spendPercent).toBe(0);
		expect(h.burnRatio).toBe(0);
		expect(h.rag).toBe('green');
	});
});

describe('extractProjectRisks', () => {
	it('extracts inline open and mitigated risks with metadata', () => {
		const note: PortfolioSourceNote = {
			path: 'Projects/Alpha.md',
			title: 'Alpha',
			body: [
				'- [!] Risk: Vendor delay (severity: critical, owner: Dana, mitigation: Dual sourcing)',
				'- [x] Risk: Old cert expiry (severity: low, owner: Sam)',
			].join('\n'),
		};
		const risks = extractProjectRisks(note, 'Core', 'Lead');
		expect(risks).toHaveLength(2);
		expect(risks[0]?.severity).toBe('critical');
		expect(risks[0]?.owner).toBe('Dana');
		expect(risks[0]?.mitigation).toBe('Dual sourcing');
		expect(risks[0]?.status).toBe('open');
		expect(risks[1]?.status).toBe('mitigated');
	});

	it('extracts structured and string frontmatter risks', () => {
		const note: PortfolioSourceNote = {
			path: 'Projects/Beta.md',
			title: 'Beta',
			properties: {
				risks: [
					'Scope creep in reporting module',
					{ summary: 'API quota ceiling', severity: 'high', owner: 'Ken', status: 'open' },
				],
			},
		};
		const risks = extractProjectRisks(note, 'Growth', 'Owner');
		expect(risks).toHaveLength(2);
		expect(risks[0]?.summary).toBe('Scope creep in reporting module');
		expect(risks[1]?.severity).toBe('high');
	});
});

describe('buildPortfolioReport', () => {
	const sampleNotes: PortfolioSourceNote[] = [
		{
			path: 'Projects/Cloud.md',
			title: 'Cloud Migration',
			folder: 'Projects',
			tags: ['project'],
			properties: {
				type: 'project',
				portfolio: 'Infra',
				owner: 'Elena',
				phase: 'Build',
				progress: 75,
				budget: 200000,
				actual: 140000,
			},
			body: '- [ ] Risk: DNS TTL propagation (severity: medium, owner: Elena)',
		},
		{
			path: 'Projects/Billing.md',
			title: 'Billing v2',
			folder: 'Projects',
			tags: ['project'],
			properties: {
				type: 'project',
				portfolio: 'Revenue',
				owner: 'Marcus',
				phase: 'Build',
				progress: 35,
				budget: 100000,
				actual: 120000,
			},
			body: '- [!] Risk: Tax engine timeout (severity: critical, owner: Marcus, mitigation: Edge cache)',
		},
		{
			path: 'Notes/Random.md',
			title: 'Random Note',
			folder: 'Notes',
			tags: ['daily'],
			properties: { type: 'note' },
		},
	];

	it('ignores non-project notes and computes RAG counts and totals', () => {
		const report = buildPortfolioReport({ notes: sampleNotes, isPro: false });
		expect(report.projectCount).toBe(2);
		expect(report.greenCount).toBe(1);
		expect(report.redCount).toBe(1);
		expect(report.totalBudget).toBe(300000);
		expect(report.totalActual).toBe(260000);
		expect(report.totalVariance).toBe(40000);
	});

	it('sorts red projects before amber and green', () => {
		const report = buildPortfolioReport({ notes: sampleNotes, isPro: false });
		expect(report.projects[0]?.title).toBe('Billing v2');
		expect(report.projects[0]?.rag).toBe('red');
	});

	it('sorts risk register by open status then severity descending', () => {
		const report = buildPortfolioReport({ notes: sampleNotes, isPro: false });
		expect(report.riskRegister[0]?.severity).toBe('critical');
		expect(report.riskRegister[1]?.severity).toBe('medium');
	});

	it('filters by scopeFolder and portfolioFilter', () => {
		const report = buildPortfolioReport({
			notes: sampleNotes,
			scopeFolder: 'Projects',
			portfolioFilter: 'Infra',
		});
		expect(report.projectCount).toBe(1);
		expect(report.projects[0]?.title).toBe('Cloud Migration');
	});

	it('filters by ragFilter', () => {
		const report = buildPortfolioReport({ notes: sampleNotes, ragFilter: 'red' });
		expect(report.projectCount).toBe(1);
		expect(report.projects[0]?.title).toBe('Billing v2');
	});

	it('enforces Free cap of 6 projects and leaves Pro exports empty', () => {
		const many: PortfolioSourceNote[] = Array.from({ length: 9 }, (_, i) => ({
			path: `Projects/P${i + 1}.md`,
			title: `Project ${i + 1}`,
			folder: 'Projects',
			tags: ['project'],
			properties: { type: 'project', budget: 50000, actual: 20000, progress: 50 },
		}));
		const report = buildPortfolioReport({ notes: many, isPro: false });
		expect(report.totalProjectsScanned).toBe(9);
		expect(report.projectCount).toBe(FREE_PROJECT_CAP);
		expect(report.truncated).toBe(true);
		expect(report.boardDeckMarkdown).toBe('');
		expect(report.portfolioCsv).toBe('');
		expect(report.riskRegisterCsv).toBe('');
	});

	it('generates board deck Markdown and RFC-4180 CSVs for Pro users', () => {
		const report = buildPortfolioReport({ notes: sampleNotes, isPro: true });
		expect(report.truncated).toBe(false);
		expect(report.boardDeckMarkdown).toContain('Executive Board Deck');
		expect(report.boardDeckMarkdown).toContain('Program Rollups');
		expect(report.portfolioCsv).toContain('Project,Path,Portfolio,Owner');
		expect(report.portfolioCsv).toContain('Billing v2');
		expect(report.riskRegisterCsv).toContain('Severity,Status,Portfolio,Project');
		expect(report.riskRegisterCsv).toContain('critical,open,Revenue,Billing v2');
	});

	it('computes program rollups across portfolios', () => {
		const report = buildPortfolioReport({ notes: sampleNotes, isPro: true });
		expect(report.programs).toHaveLength(2);
		expect(report.programs[0]?.portfolio).toBe('Infra');
		expect(report.programs[1]?.portfolio).toBe('Revenue');
	});

	it('escapes commas and quotes in RFC-4180 CSV cells', () => {
		const quoted: PortfolioSourceNote[] = [
			{
				path: 'Projects/Q.md',
				title: 'Project "Alpha", Phase 1',
				properties: { type: 'project', portfolio: 'Core', budget: 10000, actual: 5000, progress: 50 },
			},
		];
		const report = buildPortfolioReport({ notes: quoted, isPro: true });
		expect(report.portfolioCsv).toContain('"Project ""Alpha"", Phase 1"');
	});

	it('supports custom currency symbols in summary Markdown', () => {
		const report = buildPortfolioReport({ notes: sampleNotes, currencySymbol: '€', isPro: false });
		expect(report.summaryMarkdown).toContain('€300,000');
	});
});
