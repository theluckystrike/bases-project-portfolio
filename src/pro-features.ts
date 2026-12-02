import type { WhatProFeature } from './license/github-obsidian';

export const PRO_FEATURES: WhatProFeature[] = [
	{
		id: 'portfolio-scale',
		line: 'Track up to 150 projects across unlimited portfolios instead of the 6-project free cap.',
		gate: {
			file: 'src/modal.ts',
			text: 'if (report.truncated && !isPro()) { proNotice(PORTFOLIO_SCALE_PRO_LEAD); }',
		},
	},
	{
		id: 'risk-register-rollup',
		line: 'Roll up cross-portfolio risks by severity and export an RFC-4180 risk register CSV.',
		gate: {
			file: 'src/modal.ts',
			text: 'if (this.showRiskExport && !isPro()) { proNotice(RISK_REGISTER_PRO_LEAD); }',
		},
	},
	{
		id: 'board-deck-export',
		line: 'Write executive board-deck Markdown briefings and RFC-4180 portfolio CSV tables into your vault.',
		gate: {
			file: 'src/main.ts',
			text: 'if (!isPro()) { proNotice(BOARD_DECK_PRO_LEAD); return; }',
		},
	},
];
