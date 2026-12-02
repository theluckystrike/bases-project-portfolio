import { PluginSettingTab, type App, type Setting, type SettingDefinitionItem } from 'obsidian';
import { helloSettingItems } from './hello/settings';
import {
	proNoticeKind,
	renderProValueCard,
	sponsorsSettingItemsWithWhatPro,
} from './license/github-obsidian';
import type BasesProjectPortfolioPlugin from './main';
import { PLUGIN_ID, PRO_UI } from './pro';

export interface BasesProjectPortfolioSettings {
	scopeFolder: string;
	scopeTag: string;
	defaultPortfolio: string;
	currencySymbol: string;
	exportFolder: string;
}

export const DEFAULT_SETTINGS: BasesProjectPortfolioSettings = {
	scopeFolder: '',
	scopeTag: '',
	defaultPortfolio: '',
	currencySymbol: '$',
	exportFolder: 'Portfolio-Reports',
};

export function normalizeSettings(
	raw: Partial<BasesProjectPortfolioSettings> | null | undefined,
): BasesProjectPortfolioSettings {
	const currency = (raw?.currencySymbol ?? DEFAULT_SETTINGS.currencySymbol).trim().slice(0, 4);
	return {
		scopeFolder: typeof raw?.scopeFolder === 'string' ? raw.scopeFolder.trim() : '',
		scopeTag: typeof raw?.scopeTag === 'string' ? raw.scopeTag.trim().replace(/^#/, '') : '',
		defaultPortfolio: typeof raw?.defaultPortfolio === 'string' ? raw.defaultPortfolio.trim() : '',
		currencySymbol: currency || DEFAULT_SETTINGS.currencySymbol,
		exportFolder:
			typeof raw?.exportFolder === 'string' && raw.exportFolder.trim()
				? raw.exportFolder.trim()
				: DEFAULT_SETTINGS.exportFolder,
	};
}

export class BasesProjectPortfolioSettingTab extends PluginSettingTab {
	private plugin: BasesProjectPortfolioPlugin;

	constructor(app: App, plugin: BasesProjectPortfolioPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			...(this.plugin.hello ? helloSettingItems(this.plugin.hello) : []),
			{
				name: 'Portfolio defaults',
				items: [
					{
						name: 'Scope folder',
						desc: 'Optional folder path to scan when no .base snippet is provided.',
						control: { type: 'text', key: 'scopeFolder', placeholder: 'Projects' },
					},
					{
						name: 'Scope tag',
						desc: 'Optional tag filter without the leading hash.',
						control: { type: 'text', key: 'scopeTag', placeholder: 'project' },
					},
					{
						name: 'Default portfolio',
						desc: 'Optional program or portfolio name to filter by default.',
						control: { type: 'text', key: 'defaultPortfolio', placeholder: 'Infrastructure' },
					},
					{
						name: 'Currency symbol',
						desc: 'Symbol displayed on budget-vs-actual bars and executive exports.',
						control: { type: 'text', key: 'currencySymbol', placeholder: '$' },
					},
					{
						name: 'Export folder',
						desc: 'Vault folder where Pro writes board-deck Markdown and RFC-4180 CSV reports.',
						control: { type: 'text', key: 'exportFolder', placeholder: 'Portfolio-Reports' },
					},
				],
			},
			{
				name: 'Pro catalog value',
				visible: () => !this.plugin.pro || proNoticeKind(this.plugin.pro) === 'pitch',
				render: (setting: Setting) => {
					setting.settingEl.empty();
					renderProValueCard(setting.settingEl, {
						pluginId: PLUGIN_ID,
						surface: 'settings',
						detail: PRO_UI.proSummary,
					});
				},
			},
			...(this.plugin.pro
				? sponsorsSettingItemsWithWhatPro(this.plugin.pro, PRO_UI, () => this.plugin.openWhatPro())
				: []),
		];
	}

	getControlValue(key: string): unknown {
		return (this.plugin.settings as unknown as Record<string, unknown>)[key];
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		const next: Record<string, unknown> = { ...this.plugin.settings, [key]: value };
		this.plugin.settings = normalizeSettings(next);
		await this.plugin.saveSettings();
	}
}
