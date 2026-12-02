import type { App } from 'obsidian';
import type { SponsorsManager } from './license/index';
import {
	showWhatProAdds,
	type WhatProDemoFeature,
	type WhatProModal,
} from './license/github-obsidian';
import { buildPortfolioReport, type PortfolioSourceNote } from './engine';
import { PRO_UI, SPONSORS } from './pro';
import { PRO_FEATURES } from './pro-features';

const SAMPLE_NOTES: PortfolioSourceNote[] = [
	{
		path: 'Projects/Cloud-Migration.md',
		title: 'Cloud Migration',
		folder: 'Projects',
		tags: ['project'],
		properties: {
			type: 'project',
			portfolio: 'Infrastructure',
			owner: 'Elena',
			phase: 'Execution',
			progress: 72,
			budget: 180000,
			actual: 142000,
			target_date: '2026-11-30',
		},
		body: '- [!] Risk: Legacy database cutover window (severity: high, owner: Elena, mitigation: Blue-green rehearsal)',
	},
	{
		path: 'Projects/Billing-v2.md',
		title: 'Billing v2 Rollout',
		folder: 'Projects',
		tags: ['project'],
		properties: {
			type: 'project',
			portfolio: 'Revenue',
			owner: 'Marcus',
			phase: 'Build',
			progress: 35,
			budget: 95000,
			actual: 108000,
			target_date: '2026-10-15',
		},
		body: '- [!] Risk: Tax engine latency spike (severity: critical, owner: Marcus, mitigation: Regional edge cache)',
	},
];

function demoText(el: HTMLElement, label: string, body: string): void {
	el.createEl('p', { text: label, cls: 'setting-item-description' });
	el.createEl('pre', { text: body });
}

const DEMOS: Record<string, WhatProDemoFeature['demo']> = {
	'portfolio-scale': (el) => {
		demoText(
			el,
			'Track up to 150 active projects across unlimited programs without hitting the 6-project free cap.',
			'Free cap: 6 projects | Pro cap: 150 projects across unlimited portfolios',
		);
	},
	'risk-register-rollup': (el) => {
		const report = buildPortfolioReport({ notes: SAMPLE_NOTES, isPro: true });
		const lines = report.riskRegister.map(
			(r) => `[${r.severity.toUpperCase()}] ${r.projectTitle}: ${r.summary} (${r.owner})`,
		);
		demoText(el, 'Consolidated risk register sorted by severity.', lines.join('\n'));
	},
	'board-deck-export': (el) => {
		const report = buildPortfolioReport({ notes: SAMPLE_NOTES, isPro: true });
		demoText(
			el,
			'Board-deck Markdown and RFC-4180 CSV written straight into your vault.',
			report.boardDeckMarkdown.slice(0, 420),
		);
	},
};

export function whatProFeatures(): WhatProDemoFeature[] {
	return PRO_FEATURES.map((f) => ({
		...f,
		demo: DEMOS[f.id] ?? ((el: HTMLElement) => void el.createEl('p', { text: f.line })),
	}));
}

export function openWhatPro(
	app: App,
	pro: SponsorsManager | null,
	pluginId: string,
	pluginName: string,
): WhatProModal {
	return showWhatProAdds(
		app,
		pro,
		{
			pluginId,
			pluginName,
			features: whatProFeatures(),
			priceText: PRO_UI.priceText,
		},
		SPONSORS,
	);
}
