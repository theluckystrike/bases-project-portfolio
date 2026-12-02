# Bases Project Portfolio

Bases Project Portfolio reads your Obsidian Bases `.base` files and project frontmatter to render an executive portfolio dashboard with RAG status badges, budget-vs-actual bars, and a consolidated risk register inside your vault. Everything runs locally on your Markdown notes with zero cloud sync and zero telemetry.

<img src="https://raw.githubusercontent.com/theluckystrike/bases-project-portfolio/HEAD/docs/bases-project-portfolio.gif" alt="Bases Project Portfolio cycling through RAG badges, budget-vs-actual bars, and the portfolio risk register" width="720">

## Features

### Executive RAG status badges and Bases portfolio views

<img src="https://raw.githubusercontent.com/theluckystrike/bases-project-portfolio/HEAD/docs/portfolio-rag-overview.png" alt="Bases Project Portfolio overview showing Green, Amber, and Red project status badges" width="720">

Most project trackers live in a separate browser tab and go stale two days after kickoff. You end up pasting numbers into slide decks on Friday afternoon because nobody trusts the master spreadsheet anymore.

Bases Project Portfolio scans the Markdown project notes you already maintain in Obsidian. You can scope the dashboard with a standard `.base` YAML snippet (`file.inFolder`, `file.hasTag`, `portfolio ==`, `rag ==`) or use your plugin default folder and tag settings. Each project card shows its owner, phase, completion percentage, and an automatic Green, Amber, or Red badge derived from spend pace and open high-severity risks. If a project lead sets an explicit `rag` property during a weekly review, the badge respects that override immediately.

### Budget-vs-actual bars and program rollups

<img src="https://raw.githubusercontent.com/theluckystrike/bases-project-portfolio/HEAD/docs/portfolio-budget-risks.png" alt="Bases Project Portfolio budget-vs-actual progress bars and consolidated risk register" width="720">

Completion percentages hide financial drift. A project sitting at 35% progress after burning 90% of its budget needs attention weeks before the deadline slips.

The engine compares `actual` spend against `budget` and `progress` to compute spend percentage, net variance, and burn ratio for every project. Visual budget-vs-actual bars highlight over-budget initiatives in red so exceptions stand out in seconds. Program rollups group projects by `portfolio` or `program` frontmatter, giving leadership total budget, actual spend, variance, and RAG counts per department without manual spreadsheet formulas.

The built-in risk register extracts both frontmatter `risks` entries and inline `- [!] Risk:` bullets from every scanned project note. Risks sort automatically with open critical and high items at the top alongside their named owner and mitigation plan.

### Pro board-deck Markdown and CSV export

<img src="https://raw.githubusercontent.com/theluckystrike/bases-project-portfolio/HEAD/docs/portfolio-pro-board-deck.png" alt="Bases Project Portfolio Pro executive board-deck briefing and RFC-4180 CSV export" width="720">

Leadership reviews grow past six active initiatives fast. When your PMO tracks dozens of projects across Engineering, Revenue, and Operations, copying summaries by hand turns into weekly busywork.

NoteMods Pro raises the cap from 6 projects to 150 projects across unlimited portfolios. One command writes a dated executive board-deck Markdown briefing, an RFC-4180 project portfolio CSV, and a separate RFC-4180 risk register CSV directly into your configured vault export folder.

## Install

Install Bases Project Portfolio directly in Obsidian through BRAT or a manual GitHub release download.

1. Open Settings, go to Community plugins, and install BRAT if you don't already have it.
2. Open BRAT settings, select Add Beta plugin, and enter `theluckystrike/bases-project-portfolio`.
3. Enable Bases Project Portfolio under Community plugins and run `Open project portfolio dashboard` from the command palette.

## Usage

Add YAML frontmatter to each project note and list inline risks with `- [!] Risk:` when blockers appear.

```yaml
---
type: project
portfolio: Infrastructure
owner: Elena
phase: Execution
progress: 72
budget: 180000
actual: 142000
target_date: 2026-11-30
---
- [!] Risk: Legacy database cutover window (severity: high, owner: Elena, mitigation: Blue-green rehearsal)
```

Embed a live portfolio view inside any executive hub note with a `bases-project-portfolio` code block. Paste a `.base` YAML snippet inside the block to restrict the dashboard by folder, tag, portfolio, or RAG state.

```bases-project-portfolio
views:
  - type: table
    name: Q4 Infrastructure Portfolio
    filters:
      and:
        - file.inFolder("Projects")
        - file.hasTag("project")
        - portfolio == "Infrastructure"
```

## Settings

Open Settings and select Bases Project Portfolio to set your vault defaults. Scope folder and Scope tag limit which notes the plugin scans when no `.base` snippet is supplied. Default portfolio lets you focus the modal on one department automatically.

Currency symbol controls the prefix shown on budget-vs-actual bars and Markdown summaries (such as `$`, `€`, or `£`). Export folder sets where NoteMods Pro writes dated board-deck briefings and RFC-4180 CSV tables.

## FAQ

### Does Bases Project Portfolio modify my project notes

No. Scanning project frontmatter, calculating budget health, and compiling the risk register are strictly read-only. The plugin only creates new files inside your configured export folder when you run the Pro board-deck export command.

### How does automatic RAG scoring work

The engine checks budget spend percentage, burn ratio (`spendPercent / progressPercent`), and open high-severity risks. Projects past 110% of budget, with a burn ratio of 1.4 or higher, or carrying two or more open high risks turn Red. Spend above 95% or a single open high risk flags Amber. Adding `rag: green`, `rag: amber`, or `rag: red` in frontmatter overrides the automatic status.

### Can I track mitigated risks without deleting them

Yes. Mark an inline risk checkbox as `- [x] Risk:` or set `status: mitigated` in frontmatter. Mitigated risks stay in the audit trail while dropping out of your open risk count and RAG penalty.

## NoteMods Pro

The free MIT core handles automatic RAG badges, budget-vs-actual bars, program rollups, inline risk extraction, embedded `.base` views, and clipboard Markdown summaries for up to 6 projects with no account required. NoteMods Pro raises the limit to 150 projects across unlimited portfolios and writes dated board-deck Markdown and RFC-4180 CSV reports into your vault.

NoteMods Pro costs $29 once (Tier 2, next $49, final $79) or $9 a month, and one sponsorship activates Pro across every NoteMods plugin.

- [Sponsor $29 once on GitHub Sponsors](https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565) for lifetime Tier 2 Pro access.
- [Sponsor $9 a month on GitHub Sponsors](https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690564) for monthly Pro access.

## Payment, account and network

The core features are free. Pro features need a GitHub Sponsors sponsorship of theluckystrike: $9 a month or more, or $29 once. A total payment of $29 meets the payment requirement for Pro without further payment. Sign-in and the checks below still apply. Your notes stay readable and editable with or without Pro.

[One payment turns on Pro in every NoteMods plugin](https://notemods.com/pro/).

GitHub handles the payment. Sponsor at https://notemods.com/pro/go?p=bases-project-portfolio&s=readme. You need no account for the free features. Pro needs the GitHub account that sponsors.

Until you select "Sign in with GitHub" in the settings, Bases Project Portfolio makes no network requests. Sign in uses the GitHub device flow. Bases Project Portfolio sends its public client ID and the scope `read:user` to `https://github.com/login/device/code` and shows you a code. While you enter the code at https://github.com/login/device, it asks `https://github.com/login/oauth/access_token` every few seconds to check the sign-in status. The scope permits profile reads only. GitHub needs this access to show the sponsorship tier. It grants no repository scope and no write access.

After sign in, Bases Project Portfolio sends one query to `https://api.github.com/graphql`. It checks if the signed-in account sponsors theluckystrike. It asks for the tier and the total payment to theluckystrike. The plugin reuses a successful check for 7 days. Failed checks can retry after 6 hours. Select Refresh to request an earlier check. It sends no note content, file names or other vault data, and it has no telemetry.

After a successful check, Pro can work offline for up to 14 days. Sign out or a negative sponsorship answer turns Pro off. The plugin stores the GitHub token through the secret storage API of Obsidian. It does not put the token in its saved settings or its local sponsorship data. The local storage of this device keeps your GitHub login, the tier and the time of the last check. Sign out clears the token. You can also revoke the access in your GitHub settings, under Applications.

## Support

Report bugs or request portfolio features on the [Bases Project Portfolio GitHub repository](https://github.com/theluckystrike/bases-project-portfolio/issues). You can also browse the [NoteMods documentation](https://notemods.com/docs/bases-project-portfolio/) and starter vault templates at [notemods.com](https://notemods.com/starter-vault/).
