import { describe, expect, it, vi } from 'vitest';
import { App, type PluginManifest } from 'obsidian';
import BasesProjectPortfolioPlugin from '../src/main';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/settings';
import { MONTHLY_SPONSOR_URL, ONE_TIME_SPONSOR_URL, PRO_UI } from '../src/pro';
import { renderPortfolioReport } from '../src/modal';
import { buildPortfolioReport } from '../src/engine';

const MANIFEST: PluginManifest = {
	id: 'bases-project-portfolio',
	name: 'Bases Project Portfolio',
	version: '1.0.0',
	minAppVersion: '1.13.4',
	description: 'Multi-project executive portfolio view',
	author: 'Michael Lip',
	isDesktopOnly: false,
};

describe('bases-project-portfolio plugin lifecycle and settings', () => {
	it('normalizes settings cleanly', () => {
		const norm = normalizeSettings({ scopeFolder: ' Projects ', scopeTag: '#project', currencySymbol: '£' });
		expect(norm.scopeFolder).toBe('Projects');
		expect(norm.scopeTag).toBe('project');
		expect(norm.currencySymbol).toBe('£');
		expect(norm.exportFolder).toBe(DEFAULT_SETTINGS.exportFolder);
	});

	it('exposes the live native GitHub Sponsors tier URLs and pricing copy', () => {
		expect(ONE_TIME_SPONSOR_URL).toBe(
			'https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565',
		);
		expect(MONTHLY_SPONSOR_URL).toBe(
			'https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690564',
		);
		expect(PRO_UI.priceText).toContain('$29 once (Tier 2, next $49, final $79) or $9 a month');
	});

	it('loads and unloads cleanly with commands and code block processor registered', async () => {
		const app = new App();
		const plugin = new BasesProjectPortfolioPlugin(app, MANIFEST);
		const cmdSpy = vi.spyOn(plugin, 'addCommand');
		const cbSpy = vi.spyOn(plugin, 'registerMarkdownCodeBlockProcessor');
		await plugin.onload();
		expect(cmdSpy).toHaveBeenCalled();
		expect(cbSpy).toHaveBeenCalledWith('bases-project-portfolio', expect.any(Function));
		plugin.onunload();
		expect(plugin.pro).toBeNull();
	});

	it('renders KPI cards, project cards with RAG badges, and risk rows into the DOM', () => {
		const report = buildPortfolioReport({
			notes: [
				{
					path: 'Projects/Cloud.md',
					title: 'Cloud Migration',
					properties: { type: 'project', portfolio: 'Infra', owner: 'Elena', progress: 70, budget: 100000, actual: 65000 },
					body: '- [!] Risk: Cutover window (severity: high, owner: Elena)',
				},
			],
		});
		const host = document.createElement('div');
		renderPortfolioReport(host, report);
		expect(host.querySelectorAll('.bpp-kpi-card').length).toBe(4);
		expect(host.querySelectorAll('.bpp-project-card').length).toBe(1);
		expect(host.querySelectorAll('.bpp-rag-badge').length).toBe(1);
		expect(host.querySelectorAll('.bpp-risk-row').length).toBe(1);
	});

	it('renders empty state cleanly when no projects match', () => {
		const report = buildPortfolioReport({ notes: [] });
		const host = document.createElement('div');
		renderPortfolioReport(host, report);
		expect(host.querySelector('.bpp-empty')).not.toBeNull();
	});
});
