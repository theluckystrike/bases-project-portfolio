import { Modal, type App } from 'obsidian';
import type { PortfolioReport } from './engine';
import type BasesProjectPortfolioPlugin from './main';
import { isPro, PORTFOLIO_SCALE_PRO_LEAD, proNotice, RISK_REGISTER_PRO_LEAD } from './pro';

function formatMoney(amount: number, symbol: string): string {
	const sign = amount < 0 ? '-' : '';
	return `${sign}${symbol}${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
}

export function renderPortfolioReport(container: HTMLElement, report: PortfolioReport): void {
	container.empty();
	const root = container.createDiv({ cls: 'bpp-root' });

	const header = root.createDiv({ cls: 'bpp-header' });
	header.createEl('h3', { text: report.viewName, cls: 'bpp-title' });
	header.createSpan({
		text: `${report.projectCount} projects | ${report.greenCount}G / ${report.amberCount}A / ${report.redCount}R`,
		cls: 'bpp-subtitle',
	});

	if (report.truncated) {
		const banner = root.createDiv({ cls: 'bpp-banner' });
		banner.setText(report.truncatedReason);
	}

	const kpiGrid = root.createDiv({ cls: 'bpp-kpi-grid' });
	const kpis = [
		{
			label: 'Portfolio Health',
			value: `${report.greenCount}G / ${report.amberCount}A / ${report.redCount}R`,
		},
		{
			label: 'Budget vs Actual',
			value: `${formatMoney(report.totalActual, report.currencySymbol)} / ${formatMoney(report.totalBudget, report.currencySymbol)}`,
		},
		{
			label: 'Avg Progress',
			value: `${report.averageProgressPercent}%`,
		},
		{
			label: 'Open Risks',
			value: `${report.openRiskCount} (${report.highRiskCount} high)`,
		},
	];
	for (const kpi of kpis) {
		const card = kpiGrid.createDiv({ cls: 'bpp-kpi-card' });
		card.createDiv({ text: kpi.label, cls: 'bpp-kpi-label' });
		card.createDiv({ text: kpi.value, cls: 'bpp-kpi-value' });
	}

	if (report.projects.length === 0) {
		root.createDiv({
			text: 'No project notes matched this portfolio scope. Add type: project frontmatter or budget properties to get started.',
			cls: 'bpp-empty',
		});
		return;
	}

	const list = root.createDiv({ cls: 'bpp-project-list' });
	for (const proj of report.projects) {
		const card = list.createDiv({ cls: 'bpp-project-card' });
		const top = card.createDiv({ cls: 'bpp-project-top' });
		top.createEl('strong', { text: proj.title, cls: 'bpp-project-name' });
		top.createSpan({
			text: proj.rag.toUpperCase(),
			cls: `bpp-rag-badge bpp-rag-${proj.rag}`,
		});

		card.createDiv({
			text: `${proj.portfolio} | Owner: ${proj.owner} | Phase: ${proj.phase} | Progress: ${proj.progressPercent}%`,
			cls: 'bpp-project-meta',
		});

		const budgetRow = card.createDiv({ cls: 'bpp-budget-row' });
		budgetRow.createSpan({
			text: `Spend: ${formatMoney(proj.actual, report.currencySymbol)} of ${formatMoney(proj.budget, report.currencySymbol)} (${proj.spendPercent}%)`,
		});
		const bar = card.createDiv({ cls: 'bpp-budget-bar' });
		const fill = bar.createDiv({
			cls: `bpp-budget-fill ${proj.overBudget ? 'bpp-over-budget' : ''}`,
		});
		fill.style.width = `${Math.min(100, Math.max(0, proj.spendPercent))}%`;
	}

	if (report.riskRegister.length > 0) {
		const riskSection = root.createDiv({ cls: 'bpp-risk-section' });
		riskSection.createEl('h4', { text: 'Portfolio risk register' });
		for (const risk of report.riskRegister.slice(0, 8)) {
			const row = riskSection.createDiv({ cls: 'bpp-risk-row' });
			row.createSpan({
				text: risk.severity.toUpperCase(),
				cls: `bpp-sev-badge bpp-sev-${risk.severity}`,
			});
			row.createSpan({
				text: `${risk.projectTitle} - ${risk.summary} (${risk.owner})`,
				cls: 'bpp-risk-text',
			});
		}
	}
}

export class BasesProjectPortfolioModal extends Modal {
	private plugin: BasesProjectPortfolioPlugin;
	private showRiskExport = false;

	constructor(app: App, plugin: BasesProjectPortfolioPlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen(): void {
		this.plugin.openModals.add(this);
		void this.render();
	}

	onClose(): void {
		this.plugin.openModals.delete(this);
		this.contentEl.empty();
	}

	private async render(): Promise<void> {
		const { contentEl } = this;
		contentEl.empty();

		const report = await this.plugin.evaluateCurrentVault();
		if (report.truncated && !isPro()) { proNotice(PORTFOLIO_SCALE_PRO_LEAD); }

		const toolbar = contentEl.createDiv({ cls: 'bpp-toolbar' });
		const copyBtn = toolbar.createEl('button', { text: 'Copy Markdown summary' });
		copyBtn.addEventListener('click', () => {
			void this.plugin.copyCurrentReportMarkdown();
		});

		const riskBtn = toolbar.createEl('button', { text: 'Export risk register CSV (Pro)' });
		riskBtn.addEventListener('click', () => {
			this.showRiskExport = true;
			if (this.showRiskExport && !isPro()) { proNotice(RISK_REGISTER_PRO_LEAD); }
			else {
				void this.plugin.exportBoardDeckToVault();
			}
		});

		const exportBtn = toolbar.createEl('button', { text: 'Export board deck (Pro)' });
		exportBtn.addEventListener('click', () => {
			void this.plugin.exportBoardDeckToVault();
		});

		const body = contentEl.createDiv();
		renderPortfolioReport(body, report);
	}
}
