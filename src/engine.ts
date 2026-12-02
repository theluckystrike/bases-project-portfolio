export type RagStatus = 'green' | 'amber' | 'red';
export type RiskSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface PortfolioSourceNote {
	path: string;
	title: string;
	folder?: string;
	tags?: string[];
	properties?: Record<string, unknown>;
	body?: string;
}

export interface BasePortfolioConfig {
	viewName: string;
	folderFilter: string;
	tagFilter: string;
	portfolioFilter: string;
	ragFilter: string;
	columns: string[];
}

export interface ProjectRiskItem {
	id: string;
	projectTitle: string;
	projectPath: string;
	portfolio: string;
	summary: string;
	severity: RiskSeverity;
	owner: string;
	mitigation: string;
	status: 'open' | 'mitigated';
}

export interface BudgetHealthResult {
	budget: number;
	actual: number;
	variance: number;
	spendPercent: number;
	burnRatio: number;
	overBudget: boolean;
	rag: RagStatus;
}

export interface PortfolioProject {
	id: string;
	title: string;
	path: string;
	portfolio: string;
	owner: string;
	sponsor: string;
	phase: string;
	targetDate: string;
	progressPercent: number;
	budget: number;
	actual: number;
	variance: number;
	spendPercent: number;
	burnRatio: number;
	overBudget: boolean;
	rag: RagStatus;
	openRiskCount: number;
	highRiskCount: number;
	risks: ProjectRiskItem[];
}

export interface ProgramRollup {
	portfolio: string;
	projectCount: number;
	totalBudget: number;
	totalActual: number;
	totalVariance: number;
	spendPercent: number;
	averageProgressPercent: number;
	greenCount: number;
	amberCount: number;
	redCount: number;
	openRiskCount: number;
}

export interface PortfolioReportInput {
	notes: PortfolioSourceNote[];
	baseYaml?: string;
	scopeFolder?: string;
	scopeTag?: string;
	portfolioFilter?: string;
	ragFilter?: string;
	currencySymbol?: string;
	isPro?: boolean;
}

export interface PortfolioReport {
	viewName: string;
	currencySymbol: string;
	isPro: boolean;
	truncated: boolean;
	truncatedReason: string;
	totalProjectsScanned: number;
	projectCount: number;
	greenCount: number;
	amberCount: number;
	redCount: number;
	totalBudget: number;
	totalActual: number;
	totalVariance: number;
	overallSpendPercent: number;
	averageProgressPercent: number;
	openRiskCount: number;
	highRiskCount: number;
	availablePortfolios: string[];
	projects: PortfolioProject[];
	programs: ProgramRollup[];
	riskRegister: ProjectRiskItem[];
	summaryMarkdown: string;
	boardDeckMarkdown: string;
	portfolioCsv: string;
	riskRegisterCsv: string;
}

export const FREE_PROJECT_CAP = 6;
export const PRO_PROJECT_CAP = 150;

const SEVERITY_RANK: Record<RiskSeverity, number> = {
	critical: 4,
	high: 3,
	medium: 2,
	low: 1,
};

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}

function asNumber(value: unknown, fallback = 0): number {
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value === 'string') {
		const cleaned = value.replace(/[^0-9.-]/g, '');
		const parsed = Number(cleaned);
		if (Number.isFinite(parsed) && cleaned.length > 0) return parsed;
	}
	return fallback;
}

function asString(value: unknown, fallback = ''): string {
	if (typeof value === 'string') return value.trim();
	if (typeof value === 'number' || typeof value === 'boolean') return String(value);
	return fallback;
}

function normalizeTag(tag: string): string {
	return tag.trim().replace(/^#/, '').toLowerCase();
}

function normalizeRag(value: unknown): RagStatus | null {
	const raw = asString(value).toLowerCase();
	if (raw === 'green' || raw === 'on-track' || raw === 'healthy' || raw === 'g') return 'green';
	if (raw === 'amber' || raw === 'yellow' || raw === 'at-risk' || raw === 'warning' || raw === 'a') {
		return 'amber';
	}
	if (raw === 'red' || raw === 'off-track' || raw === 'critical' || raw === 'blocked' || raw === 'r') {
		return 'red';
	}
	return null;
}

function normalizeSeverity(value: unknown): RiskSeverity {
	const raw = asString(value).toLowerCase();
	if (raw === 'critical' || raw === 'sev1' || raw === 'p0') return 'critical';
	if (raw === 'high' || raw === 'sev2' || raw === 'p1') return 'high';
	if (raw === 'low' || raw === 'sev4' || raw === 'p3') return 'low';
	return 'medium';
}

function csvCell(value: string | number | boolean): string {
	const s = String(value);
	if (/[",\r\n]/.test(s)) {
		return `"${s.replace(/"/g, '""')}"`;
	}
	return s;
}

function formatMoney(amount: number, symbol: string): string {
	const sign = amount < 0 ? '-' : '';
	const abs = Math.abs(Math.round(amount));
	return `${sign}${symbol}${abs.toLocaleString('en-US')}`;
}

export function parseBasePortfolioConfig(baseYaml?: string): BasePortfolioConfig {
	const config: BasePortfolioConfig = {
		viewName: 'Executive Project Portfolio',
		folderFilter: '',
		tagFilter: '',
		portfolioFilter: '',
		ragFilter: '',
		columns: ['title', 'portfolio', 'rag', 'progress', 'budget', 'actual', 'risks'],
	};
	if (!baseYaml || !baseYaml.trim()) return config;

	const lines = baseYaml.split(/\r?\n/);
	const parsedColumns: string[] = [];
	let inColumns = false;

	for (const rawLine of lines) {
		const line = rawLine.trim();
		if (!line || line.startsWith('#')) continue;

		const nameMatch = /^name:\s*["']?([^"']+)["']?$/i.exec(line);
		if (nameMatch?.[1]) {
			config.viewName = nameMatch[1].trim();
			inColumns = false;
			continue;
		}

		const folderMatch = /file\.inFolder\(\s*["']([^"']+)["']\s*\)/i.exec(line);
		if (folderMatch?.[1]) {
			config.folderFilter = folderMatch[1].trim();
			continue;
		}

		const tagMatch = /file\.hasTag\(\s*["']#?([^"']+)["']\s*\)/i.exec(line);
		if (tagMatch?.[1]) {
			config.tagFilter = normalizeTag(tagMatch[1]);
			continue;
		}

		const portfolioMatch = /(?:portfolio|program)\s*==\s*["']([^"']+)["']/i.exec(line);
		if (portfolioMatch?.[1]) {
			config.portfolioFilter = portfolioMatch[1].trim();
			continue;
		}

		const ragMatch = /(?:rag|health)\s*==\s*["']([^"']+)["']/i.exec(line);
		if (ragMatch?.[1]) {
			const rag = normalizeRag(ragMatch[1]);
			if (rag) config.ragFilter = rag;
			continue;
		}

		if (/^(?:order|columns):$/i.test(line)) {
			inColumns = true;
			continue;
		}

		if (inColumns) {
			const colMatch = /^-\s*([A-Za-z0-9_.-]+)$/.exec(line);
			if (colMatch?.[1]) {
				parsedColumns.push(colMatch[1].trim());
			} else if (!line.startsWith('-')) {
				inColumns = false;
			}
		}
	}

	if (parsedColumns.length > 0) {
		config.columns = parsedColumns;
	}
	return config;
}

export function computeBudgetHealth(
	budgetRaw: number,
	actualRaw: number,
	progressRaw: number,
	openHighRiskCount = 0,
	explicitRag: RagStatus | null = null,
): BudgetHealthResult {
	const budget = Math.max(0, round2(budgetRaw));
	const actual = Math.max(0, round2(actualRaw));
	const progress = Math.max(0, Math.min(100, round2(progressRaw)));
	const variance = round2(budget - actual);
	const spendPercent = budget > 0 ? round2((actual / budget) * 100) : actual > 0 ? 100 : 0;
	const burnRatio = progress > 0 ? round2(spendPercent / progress) : spendPercent > 0 ? 2 : 0;
	const overBudget = budget > 0 && actual > budget;

	let computedRag: RagStatus = 'green';
	if (
		spendPercent > 110 ||
		(progress < 40 && spendPercent > 75) ||
		burnRatio >= 1.4 ||
		openHighRiskCount >= 2
	) {
		computedRag = 'red';
	} else if (
		spendPercent > 95 ||
		burnRatio >= 1.15 ||
		openHighRiskCount >= 1 ||
		(progress < 50 && spendPercent > 60)
	) {
		computedRag = 'amber';
	}

	// Respect explicit escalation, or use explicit status when provided
	const rag = explicitRag ?? computedRag;

	return {
		budget,
		actual,
		variance,
		spendPercent,
		burnRatio,
		overBudget,
		rag,
	};
}

export function extractProjectRisks(
	note: PortfolioSourceNote,
	portfolio: string,
	defaultOwner: string,
): ProjectRiskItem[] {
	const risks: ProjectRiskItem[] = [];
	const props = note.properties ?? {};

	// Frontmatter risks array
	if (Array.isArray(props.risks)) {
		props.risks.forEach((entry, idx) => {
			if (typeof entry === 'string' && entry.trim()) {
				risks.push({
					id: `${note.path}#fm-${idx + 1}`,
					projectTitle: note.title,
					projectPath: note.path,
					portfolio,
					summary: entry.trim(),
					severity: 'medium',
					owner: defaultOwner,
					mitigation: '',
					status: 'open',
				});
			} else if (entry && typeof entry === 'object') {
				const rec = entry as Record<string, unknown>;
				const summary = asString(rec.summary ?? rec.title ?? rec.risk);
				if (!summary) return;
				const statusRaw = asString(rec.status).toLowerCase();
				risks.push({
					id: `${note.path}#fm-${idx + 1}`,
					projectTitle: note.title,
					projectPath: note.path,
					portfolio,
					summary,
					severity: normalizeSeverity(rec.severity ?? rec.impact),
					owner: asString(rec.owner, defaultOwner),
					mitigation: asString(rec.mitigation),
					status: statusRaw === 'mitigated' || statusRaw === 'closed' ? 'mitigated' : 'open',
				});
			}
		});
	}

	// Inline risk lines: - [!] Risk: Vendor API delay (severity: high, owner: Alex, mitigation: Cache fallback)
	const body = note.body ?? '';
	const lineRe = /^-\s*\[([ !xX])\]\s*Risk:\s*(.+)$/gim;
	let match: RegExpExecArray | null;
	let inlineIndex = 0;
	while ((match = lineRe.exec(body)) !== null) {
		inlineIndex += 1;
		const marker = (match[1] ?? ' ').toLowerCase();
		const rest = (match[2] ?? '').trim();
		if (!rest) continue;

		let summary = rest;
		let severity: RiskSeverity = marker === '!' ? 'high' : 'medium';
		let owner = defaultOwner;
		let mitigation = '';

		const metaMatch = /\(([^)]+)\)\s*$/.exec(rest);
		if (metaMatch?.[1]) {
			summary = rest.slice(0, metaMatch.index).trim();
			const parts = metaMatch[1].split(',');
			for (const part of parts) {
				const [k, ...vParts] = part.split(':');
				if (!k || vParts.length === 0) continue;
				const key = k.trim().toLowerCase();
				const val = vParts.join(':').trim();
				if (key === 'severity' || key === 'sev' || key === 'impact') {
					severity = normalizeSeverity(val);
				} else if (key === 'owner') {
					owner = val || defaultOwner;
				} else if (key === 'mitigation' || key === 'plan') {
					mitigation = val;
				}
			}
		}

		risks.push({
			id: `${note.path}#line-${inlineIndex}`,
			projectTitle: note.title,
			projectPath: note.path,
			portfolio,
			summary,
			severity,
			owner,
			mitigation,
			status: marker === 'x' ? 'mitigated' : 'open',
		});
	}

	return risks;
}

function isProjectNote(note: PortfolioSourceNote): boolean {
	const props = note.properties ?? {};
	const type = asString(props.type).toLowerCase();
	if (type === 'project' || type === 'initiative' || type === 'program') return true;
	const tags = (note.tags ?? []).map(normalizeTag);
	if (tags.includes('project') || tags.includes('portfolio')) return true;
	return (
		props.budget !== undefined ||
		props.actual !== undefined ||
		props.rag !== undefined ||
		props.portfolio !== undefined
	);
}

function noteMatchesScope(
	note: PortfolioSourceNote,
	folderFilter: string,
	tagFilter: string,
): boolean {
	if (folderFilter) {
		const normFolder = folderFilter.replace(/^\/+|\/+$/g, '').toLowerCase();
		const noteFolder = (note.folder ?? '').replace(/^\/+|\/+$/g, '').toLowerCase();
		const pathLower = note.path.toLowerCase();
		if (
			noteFolder !== normFolder &&
			!noteFolder.startsWith(`${normFolder}/`) &&
			!pathLower.startsWith(`${normFolder}/`)
		) {
			return false;
		}
	}
	if (tagFilter) {
		const wanted = normalizeTag(tagFilter);
		const tags = (note.tags ?? []).map(normalizeTag);
		if (!tags.includes(wanted)) return false;
	}
	return true;
}

function buildSummaryMarkdown(
	viewName: string,
	projects: PortfolioProject[],
	totalBudget: number,
	totalActual: number,
	greenCount: number,
	amberCount: number,
	redCount: number,
	currency: string,
): string {
	const lines: string[] = [
		`# ${viewName}`,
		'',
		`Projects: ${projects.length} | Green: ${greenCount} | Amber: ${amberCount} | Red: ${redCount}`,
		`Total budget: ${formatMoney(totalBudget, currency)} | Actual spend: ${formatMoney(totalActual, currency)} | Variance: ${formatMoney(totalBudget - totalActual, currency)}`,
		'',
		'| Project | Portfolio | RAG | Progress | Budget | Actual | Open Risks |',
		'| --- | --- | --- | --- | --- | --- | --- |',
	];
	for (const p of projects) {
		lines.push(
			`| ${p.title} | ${p.portfolio} | ${p.rag.toUpperCase()} | ${p.progressPercent}% | ${formatMoney(p.budget, currency)} | ${formatMoney(p.actual, currency)} | ${p.openRiskCount} |`,
		);
	}
	return lines.join('\n');
}

function buildBoardDeckMarkdown(
	viewName: string,
	projects: PortfolioProject[],
	programs: ProgramRollup[],
	riskRegister: ProjectRiskItem[],
	totalBudget: number,
	totalActual: number,
	averageProgressPercent: number,
	greenCount: number,
	amberCount: number,
	redCount: number,
	currency: string,
): string {
	const lines: string[] = [
		`# ${viewName} Executive Board Deck`,
		'',
		'## Portfolio KPI Summary',
		'',
		`- Active projects: ${projects.length} (${greenCount} Green, ${amberCount} Amber, ${redCount} Red)`,
		`- Average completion: ${averageProgressPercent}%`,
		`- Total budget: ${formatMoney(totalBudget, currency)}`,
		`- Total actual spend: ${formatMoney(totalActual, currency)}`,
		`- Net budget variance: ${formatMoney(totalBudget - totalActual, currency)}`,
		`- Open portfolio risks: ${riskRegister.filter((r) => r.status === 'open').length}`,
		'',
		'## Program Rollups',
		'',
		'| Program | Projects | Avg Progress | Budget | Actual | Variance | RAG (G/A/R) |',
		'| --- | --- | --- | --- | --- | --- | --- |',
	];
	for (const prog of programs) {
		lines.push(
			`| ${prog.portfolio} | ${prog.projectCount} | ${prog.averageProgressPercent}% | ${formatMoney(prog.totalBudget, currency)} | ${formatMoney(prog.totalActual, currency)} | ${formatMoney(prog.totalVariance, currency)} | ${prog.greenCount}/${prog.amberCount}/${prog.redCount} |`,
		);
	}
	lines.push(
		'',
		'## Project Status Table',
		'',
		'| Project | Owner | Phase | RAG | Progress | Spend % | Budget | Actual | Target Date |',
		'| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
	);
	for (const p of projects) {
		lines.push(
			`| ${p.title} | ${p.owner} | ${p.phase} | ${p.rag.toUpperCase()} | ${p.progressPercent}% | ${p.spendPercent}% | ${formatMoney(p.budget, currency)} | ${formatMoney(p.actual, currency)} | ${p.targetDate || 'TBD'} |`,
		);
	}
	lines.push(
		'',
		'## Top Risk Register',
		'',
		'| Severity | Project | Risk | Owner | Mitigation | Status |',
		'| --- | --- | --- | --- | --- | --- |',
	);
	for (const r of riskRegister) {
		lines.push(
			`| ${r.severity.toUpperCase()} | ${r.projectTitle} | ${r.summary} | ${r.owner} | ${r.mitigation || 'Pending'} | ${r.status} |`,
		);
	}
	return lines.join('\n');
}

function buildPortfolioCsv(projects: PortfolioProject[]): string {
	const header = [
		'Project',
		'Path',
		'Portfolio',
		'Owner',
		'Sponsor',
		'Phase',
		'RAG',
		'ProgressPercent',
		'Budget',
		'Actual',
		'Variance',
		'SpendPercent',
		'BurnRatio',
		'OverBudget',
		'OpenRisks',
		'TargetDate',
	].join(',');
	const rows = projects.map((p) =>
		[
			p.title,
			p.path,
			p.portfolio,
			p.owner,
			p.sponsor,
			p.phase,
			p.rag,
			p.progressPercent,
			p.budget,
			p.actual,
			p.variance,
			p.spendPercent,
			p.burnRatio,
			p.overBudget,
			p.openRiskCount,
			p.targetDate,
		]
			.map(csvCell)
			.join(','),
	);
	return [header, ...rows].join('\r\n');
}

function buildRiskRegisterCsv(risks: ProjectRiskItem[]): string {
	const header = ['Severity', 'Status', 'Portfolio', 'Project', 'Risk', 'Owner', 'Mitigation'].join(
		',',
	);
	const rows = risks.map((r) =>
		[r.severity, r.status, r.portfolio, r.projectTitle, r.summary, r.owner, r.mitigation]
			.map(csvCell)
			.join(','),
	);
	return [header, ...rows].join('\r\n');
}

export function buildPortfolioReport(input: PortfolioReportInput): PortfolioReport {
	const config = parseBasePortfolioConfig(input.baseYaml);
	const folderFilter = (input.scopeFolder ?? '').trim() || config.folderFilter;
	const tagFilter = normalizeTag(input.scopeTag ?? '') || config.tagFilter;
	const portfolioFilter = (input.portfolioFilter ?? '').trim() || config.portfolioFilter;
	const ragFilter = normalizeRag(input.ragFilter ?? '') ?? (config.ragFilter as RagStatus | '');
	const currencySymbol = (input.currencySymbol ?? '$').trim() || '$';
	const isPro = Boolean(input.isPro);

	const scopedNotes = input.notes.filter(
		(note) => isProjectNote(note) && noteMatchesScope(note, folderFilter, tagFilter),
	);

	const allProjects: PortfolioProject[] = scopedNotes.map((note) => {
		const props = note.properties ?? {};
		const portfolio = asString(props.portfolio ?? props.program, 'Core Portfolio');
		const owner = asString(props.owner ?? props.lead, 'Unassigned');
		const sponsor = asString(props.sponsor, '');
		const phase = asString(props.phase ?? props.stage, 'Execution');
		const targetDate = asString(props.target_date ?? props.targetDate ?? props.due, '');
		const progressPercent = Math.max(0, Math.min(100, round2(asNumber(props.progress ?? props.completion, 0))));
		const budget = asNumber(props.budget, 0);
		const actual = asNumber(props.actual ?? props.spent ?? props.spend, 0);
		const explicitRag = normalizeRag(props.rag ?? props.health);

		const risks = extractProjectRisks(note, portfolio, owner);
		const openRisks = risks.filter((r) => r.status === 'open');
		const highRiskCount = openRisks.filter(
			(r) => r.severity === 'critical' || r.severity === 'high',
		).length;

		const health = computeBudgetHealth(budget, actual, progressPercent, highRiskCount, explicitRag);

		return {
			id: note.path.toLowerCase(),
			title: note.title,
			path: note.path,
			portfolio,
			owner,
			sponsor,
			phase,
			targetDate,
			progressPercent,
			budget: health.budget,
			actual: health.actual,
			variance: health.variance,
			spendPercent: health.spendPercent,
			burnRatio: health.burnRatio,
			overBudget: health.overBudget,
			rag: health.rag,
			openRiskCount: openRisks.length,
			highRiskCount,
			risks,
		};
	});

	const availablePortfolios = [...new Set(allProjects.map((p) => p.portfolio))].sort((a, b) =>
		a.localeCompare(b),
	);

	const filtered = allProjects
		.filter((p) => (!portfolioFilter ? true : p.portfolio.toLowerCase() === portfolioFilter.toLowerCase()))
		.filter((p) => (!ragFilter ? true : p.rag === ragFilter))
		.sort((a, b) => {
			const ragRank: Record<RagStatus, number> = { red: 3, amber: 2, green: 1 };
			if (ragRank[b.rag] !== ragRank[a.rag]) return ragRank[b.rag] - ragRank[a.rag];
			return a.title.localeCompare(b.title);
		});

	const totalProjectsScanned = filtered.length;
	const cap = isPro ? PRO_PROJECT_CAP : FREE_PROJECT_CAP;
	const truncated = totalProjectsScanned > cap;
	const truncatedReason = truncated
		? isPro
			? `Showing first ${PRO_PROJECT_CAP} of ${totalProjectsScanned} projects.`
			: `Free tier displays up to ${FREE_PROJECT_CAP} projects (${totalProjectsScanned} scanned). Upgrade to Pro for up to ${PRO_PROJECT_CAP} projects.`
		: '';

	const projects = filtered.slice(0, cap);

	let greenCount = 0;
	let amberCount = 0;
	let redCount = 0;
	let totalBudget = 0;
	let totalActual = 0;
	let progressSum = 0;

	const programMap = new Map<string, PortfolioProject[]>();
	const riskRegister: ProjectRiskItem[] = [];

	for (const p of projects) {
		if (p.rag === 'green') greenCount += 1;
		else if (p.rag === 'amber') amberCount += 1;
		else redCount += 1;
		totalBudget += p.budget;
		totalActual += p.actual;
		progressSum += p.progressPercent;

		const list = programMap.get(p.portfolio) ?? [];
		list.push(p);
		programMap.set(p.portfolio, list);
		riskRegister.push(...p.risks);
	}

	riskRegister.sort((a, b) => {
		if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
		if (SEVERITY_RANK[b.severity] !== SEVERITY_RANK[a.severity]) {
			return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
		}
		return a.projectTitle.localeCompare(b.projectTitle);
	});

	totalBudget = round2(totalBudget);
	totalActual = round2(totalActual);
	const totalVariance = round2(totalBudget - totalActual);
	const overallSpendPercent =
		totalBudget > 0 ? round2((totalActual / totalBudget) * 100) : totalActual > 0 ? 100 : 0;
	const averageProgressPercent =
		projects.length > 0 ? round2(progressSum / projects.length) : 0;

	const openRiskCount = riskRegister.filter((r) => r.status === 'open').length;
	const highRiskCount = riskRegister.filter(
		(r) => r.status === 'open' && (r.severity === 'critical' || r.severity === 'high'),
	).length;

	const programs: ProgramRollup[] = [...programMap.entries()]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([portfolio, list]) => {
			const pBudget = round2(list.reduce((s, x) => s + x.budget, 0));
			const pActual = round2(list.reduce((s, x) => s + x.actual, 0));
			const pProg = round2(list.reduce((s, x) => s + x.progressPercent, 0) / list.length);
			return {
				portfolio,
				projectCount: list.length,
				totalBudget: pBudget,
				totalActual: pActual,
				totalVariance: round2(pBudget - pActual),
				spendPercent: pBudget > 0 ? round2((pActual / pBudget) * 100) : 0,
				averageProgressPercent: pProg,
				greenCount: list.filter((x) => x.rag === 'green').length,
				amberCount: list.filter((x) => x.rag === 'amber').length,
				redCount: list.filter((x) => x.rag === 'red').length,
				openRiskCount: list.reduce((s, x) => s + x.openRiskCount, 0),
			};
		});

	const summaryMarkdown = buildSummaryMarkdown(
		config.viewName,
		projects,
		totalBudget,
		totalActual,
		greenCount,
		amberCount,
		redCount,
		currencySymbol,
	);

	const boardDeckMarkdown = isPro
		? buildBoardDeckMarkdown(
				config.viewName,
				projects,
				programs,
				riskRegister,
				totalBudget,
				totalActual,
				averageProgressPercent,
				greenCount,
				amberCount,
				redCount,
				currencySymbol,
			)
		: '';
	const portfolioCsv = isPro ? buildPortfolioCsv(projects) : '';
	const riskRegisterCsv = isPro ? buildRiskRegisterCsv(riskRegister) : '';

	return {
		viewName: config.viewName,
		currencySymbol,
		isPro,
		truncated,
		truncatedReason,
		totalProjectsScanned,
		projectCount: projects.length,
		greenCount,
		amberCount,
		redCount,
		totalBudget,
		totalActual,
		totalVariance,
		overallSpendPercent,
		averageProgressPercent,
		openRiskCount,
		highRiskCount,
		availablePortfolios,
		projects,
		programs,
		riskRegister,
		summaryMarkdown,
		boardDeckMarkdown,
		portfolioCsv,
		riskRegisterCsv,
	};
}
