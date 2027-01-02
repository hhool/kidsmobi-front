# Workflow 5 — Consistency Audit Reference

## Purpose

Protect B2B trust by ensuring FAQ, Methodology, Certification & Standards Notes, homepage rankings, category featured picks, and product card fields tell the same story. B2B buyers and editors check self-consistency first; unresolved conflicts depress outreach conversion.

## Procedure

1. Extract hard rules from the three policy surfaces and record their exact source location and quote.
2. Run the canonical guard: `npm run check:2bconsistency` in `front/`. For triage without failing builds, use `npm run check:2bconsistency:report`.
3. Run the detector self-test: `npm run check:2bconsistency:selftest`. It must prove the guard can fire on injected defects at the real call sites.
4. For each finding, classify by conflict type and propose one concrete resolution.

## Conflict Classes

| Class | Detection | Required resolution |
| --- | --- | --- |
| `rule-conflict` | A policy prohibition (e.g. FAQ discourages coaster brakes) contradicts a ranked or featured product's published brake field | Either remove/filter the violating product from the ranking, or revise the policy with an explicit age/segment scope and explain the change in Methodology. Never leave both silent. |
| `wording-conflict` | Copy implies first-party instruments or lab testing (`test weights`, `rigorously evidence-based`, `simulated road test conditions`, `stress tolerances`, `hands-on category judgment`) while the footer / FAQ / Methodology state public-spec basis | Rewrite to published-spec / public-record verification wording, or add an explicit, verifiable disclosure of real testing. |
| `classification-conflict` | A featured or ranked item's category / title signals a different category than the shelf it occupies (e.g. `3-in-1 Trio Travel System` under `Jogging Stroller`) | Verify CMS `categoryId` and title; re-shelf the item or correct the shelf label and explain in Methodology. |
| `threshold-drift` | A numeric threshold (e.g. `<=42mm`, `<30%`, `2.5 cm`, `170-degree`) appears in one surface without matching policy text or without a verifiable source reference | Remove the unsourced number, or cite the standard / public record explicitly in both surfaces. |

## Fix Ticket Format

```markdown
### [2B-CONS-<id>] <conflict class> — <short title>
- Location: <file>:<line> or <URL> + section
- Policy quote: "<exact original sentence>"
- Conflicting quote / field: "<exact original sentence or CMS field>"
- Evidence: <CMS product id / standard clause / public record>
- Resolution (choose one): A) <filter/rank action>  B) <policy revision + Methodology changelog>
- Blocking: true | false
- Verification: re-run `npm run check:2bconsistency` → findings 0
```

## Guard Methodology (do not violate)

- `{ ok: new Error(msg) }` is truthy and never fails — always return `{ ok: boolean, detail }`.
- Inject defects at the **real effective call site**, not at a constant that is merely imported from the tested module.
- Coverage is measured by **which files and artifact types were traversed**, not by how many rules were written. Include non-HTML artifacts (`llms.txt`, JSON snapshots) with positive counters.
- A permanently red guard becomes an ignored guard. Do not allowlist real conflicts; if a known exception is accepted, record an explicit reason and print the hit count.
- Default to strict (fail on conflicts). `--report-only` is an explicit triage override, never the default.
- Deleting a policy rule to make the guard green is a defect, not a fix: the guard asserts positive counts for policy anchors.

## Baseline Findings (2026-12-29, first audit)

The first audit against the built `dist/` and `src/` recorded real blocking conflicts in all three major classes. See `.workbuddy/reports/2b-consistency-audit-2026-12-29.md` in the workspace for exact quotes, file locations, and fix proposals. Do not allowlist these; fix them or formally accept the risk after an explicit policy decision.
