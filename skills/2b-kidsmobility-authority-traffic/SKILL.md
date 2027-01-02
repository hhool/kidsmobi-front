---
name: 2b-kidsmobility-authority-traffic
description: This skill executes compliance-decision SEO, quarterly citable benchmark reports, recall-issue industry outreach, bilingual standards comparison, and site-wide evaluation-consistency auditing for 2B data/safety evaluation sites such as KidsTravelLab.com. Use when asked to build or audit /standards/, /safety-data/, /buying-guide/ decision pages, produce a quarterly public-spec benchmark report with citation snippet, draft segmented industry outreach, align en/zh standards comparison with hreflang and canonical, or run the pre-publish Workflow 5 consistency gate on FAQ, Methodology, Certification & Standards Notes, rankings, and category picks.
agent_created: true
---

# 2B Kids Mobility Authority Traffic

## Overview

Turn a public-specification and public-recall evaluation site into a citable authority for procurement, QA, brand compliance, distributors, and vertical media. Every claim must remain traceable to published specifications, standards text, or regulatory records — never to fictional in-house lab testing.

## Required Inputs

Confirm these fields before executing any workflow; do not invent missing values:

| Field | Allowed / expected shape |
| --- | --- |
| `category` | `balance-bike` / `kids-bike` / `jogging-stroller` / `kids-scooter` / `kids-electric-car` / `kids-car-seat` |
| `standards_scope` | subset of `ASTM F963`, `CPSC`, `ISO 8098`, `GB 14746`, `EN 71` |
| `dataset_snapshot` | public spec table snapshot with weights, brake type, lever reach, load limit, wheel diameter, battery protection, parental remote override, public recall records |
| `locale_pair` | `en` (overseas buyers / editors / brands) + `zh` (export factories / supply-chain QA) |
| `methodology_rules` | published scoring rules, safety thresholds, FAQ conclusions |

## Workflow Decision Tree

1. **Before any ranking change, new decision page, or external outreach** → run Workflow 5 first. Blocking findings must be resolved or formally ticketed before proceeding.
2. **Building evergreen B2B landing pages or bilingual standards comparison** → Workflow 1 + Workflow 4 together, so `hreflang`/`canonical` and evidence-boundary language are wired from the start.
3. **Producing a linkable asset or industry outreach** → Workflow 2 → Workflow 3, in that order; outreach may only cite published numbers from the quarterly report.

## Workflow 1 — B2B Decision & Compliance Pages

- Keep broad family shopping pages in their existing sections. Create procurement / QA / compliance pages separately under `/standards/`, `/safety-data/`, `/buying-guide/`.
- Build pages by `standard number + category + concrete metric or inspection action` (e.g. brake lever grip reach `<= 42mm`, bike weight `< 30%` of child body weight, electric ride-on overcharge/short-circuit protection and parental remote override checklist, public recall screening flow).
- Every page contains four verifiable modules: (1) applicable standard and clause location, (2) factory / procurement sampling checklist, (3) public spec field mapping, (4) category `Recall Record` entry point.
- State the evidence boundary explicitly: "Based on published specifications / public records" — never present aggregated public specs as laboratory measurements.

## Workflow 2 — Quarterly Citable Benchmark Report

- Extract the same public field set per category from `dataset_snapshot` each quarter: weight distribution, brake configuration share, load-limit range, battery protection and remote-override disclosure rate.
- Publish 1 web summary page + 1 downloadable PDF data table. Place a copyable **Citation Snippet** and a fixed anchor URL at the top of the summary page.
- Record sample size, collection date, and missing-field count alongside every chart and statistic so an external editor can reconcile against source rows.
- Attach B2B action entries at the bottom: subscribe to quarterly safety data updates, submit a spec correction.

Use `scripts/gen_quarterly_summary.mjs` to derive the field table and citation snippet from a JSON snapshot; it refuses to invent values for missing fields.

## Workflow 3 — Issue Discovery to Industry Outreach

- Monthly: scan public recall notices and category-wide risk patterns (brake configuration, frame geometry and Q-Factor, solid-foam-wheel damping, 4-wheel electric ride-on tip-over and battery protection) and produce 1 objective issue brief.
- State only public records, standard clauses, and spec-table statistics. Never disparage a single uninvolved brand, and never accept paid placement or score changes.
- Produce 3 segmented outreach variants: industry editors / vertical media (headline stats + original citation link + ready-to-use comparison data); parenting KOLs (3 parent-checkable hard metrics: weight ratio, brake reach, recall lookup entry); overseas distributors / buyers (supplier screening checklist + quarterly PDF data link).
- Log source page, citing URL, and inbound lead for every outreach. Promote issues that generate real backlinks or inquiries into evergreen quarterly topics.

## Workflow 4 — Bilingual & Cross-Region Standards Comparison

- Maintain 1 evergreen comparison matrix per core category aligning `ASTM F963 / CPSC` (US), `EN 71` (EU), `ISO 8098` (international), and `GB 14746` (China) on scope, core concerns, and document-verification items.
- Do not machine-translate word for word. `en` leads with overseas buyer / brand-compliance tasks (how to review a supplier spec sheet, which undisclosed items require return); `zh` leads with export factory / QA tasks (which fields to complete in spec sheets, labels, test reports, and risk checks per destination market).
- Configure reciprocal `hreflang` (`en` / `zh`, plus `x-default` where the site requires it) and self-referencing `canonical` on each edition. Run the site's existing hreflang guard after build.

## Workflow 5 — Pre-Publish Consistency Audit (Mandatory)

- Extract hard rules from `FAQ`, `Methodology`, and `Certification & Standards Notes`; compare them against homepage rankings, category featured picks, and product card fields.
- Block publishing and emit a fix ticket on any conflict: rule conflicts (e.g. FAQ discourages coaster brakes while ranking front-runners list them), wording conflicts (public-spec basis vs implied lab testing such as `test weights`, `rigorously evidence-based`, `simulated road test conditions`), classification conflicts (e.g. a 3-in-1 travel system featured under `Jogging Stroller`).
- Append a dated entry to `Methodology` after every scoring-rule or ranking-criterion change.

For the canonical kidsmobi project, run `scripts/run_audit.sh` in this package. It delegates to the single canonical project guard `front/scripts/check-2b-consistency.mjs` (driven by `front/scripts/2b-consistency-rules.json`) — do not create a second independent parser. Use `--report-only` for triage; the default fails on conflicts to enforce the quality red line.

### Phase check & traffic target ladder (read-only GSC effect verification)

Run `python3 scripts/phase_check.py` to harvest GSC Search Analytics + URL Inspection + Sitemaps status, record a dated snapshot under `.workbuddy/tmp/gsc-2b/<date>/`, and write `.workbuddy/reports/2b-gsc-effect-<date>_zh.md`. It compares against the previous snapshot and the Workflow 5 blocking count, then scores **weekly exposure and click targets** from `config/traffic-targets.json` (P0 150/1 → P1 300/3 → P2 600/6 → P3 1200/12 impressions/clicks, plus B2B decision-query impressions and share).

Metric discipline: weekly impressions and clicks come from the property-level `date` dimension; B2B query share comes from the `query` dimension only — never compare or sum across dimensions. Stage gating uses consistency blockers + impressions + B2B share; clicks are the goal KPI but a click verdict requires weekly impressions ≥ 300 (otherwise 0 clicks has no statistical power). A weekly ACTIVE automation (`KidsMobi · 2B Skill 流量目标周巡检（曝光/点击/GSC 效果，只读）`, Mondays 10:00 +08) runs this check; it never edits code, CMS, rankings, or deployment.

## Standard Output Template

Deliver all four sections after execution:

1. New / rebuilt URL list (locale versions, `hreflang` pairing, target B2B role).
2. Quarterly report or issue brief core field table + citation snippet.
3. Segmented outreach groups and email / DM key points.
4. Consistency audit report (conflict location, original quote, fix proposal).

## Quality Red Lines

- Never package "published specification aggregation" as "our own laboratory test results".
- Never publish a new ranking or send media outreach before passing Workflow 5.
- Never fabricate numeric thresholds absent from standard text or public recall records.

## Resources

- `references/workflow-5-audit.md` — audit procedure, fix-ticket format, guard methodology, known baseline conflicts.
- `references/standards-matrix.md` — standards scope, evidence boundary, clause-location discipline.
- `references/outreach-playbook.md` — audience segmentation, logging schema, compliance rules.
- `config/traffic-targets.json` — single source of truth for baseline, P0–P3 exposure/click targets, sample-size guard, and metric contract.
- `scripts/run_audit.sh` — canonical audit entry point for the kidsmobi workspace.
- `scripts/phase_check.py` — read-only GSC harvest + Workflow 5 consistency trend + exposure/click target scorecard.
- `scripts/gen_quarterly_summary.mjs` — deterministic public-spec field table + citation snippet generator.
- `assets/` — checkable templates for consistency rules, bilingual standards page, quarterly report, outreach emails, and methodology changelog.
