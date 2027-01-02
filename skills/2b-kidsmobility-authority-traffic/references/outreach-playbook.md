# Industry Outreach Playbook

## Precondition

Workflow 5 must pass with zero blocking findings before any outreach email or DM is sent. Outreach may cite only figures published in the quarterly benchmark report or issue brief, with sample size, collection date, and missing-field count attached.

## Segments

| Segment | Value offered | Required enclosures | Prohibited |
| --- | --- | --- | --- |
| Industry editors / vertical media | Headline statistics + original citation link + ready-to-use comparison data | Fixed anchor URL, Citation Snippet, PDF data table, `n` / date / missing count | Embargoed claims, paid placement offers, exclusive previews contingent on coverage |
| Parenting KOLs | 3 parent-checkable hard metrics (weight ratio, brake lever reach, recall lookup entry) | Recall lookup URL, plain-language checklist, public-spec basis note | Brand disparagement, "our lab tested" framing |
| Overseas distributors / buyers | Supplier initial-screening checklist + quarterly PDF | Spec field mapping, bilingual standards matrix link, correction-submission channel | Guaranteed compliance certification claims, score guarantees |

## Outreach Log Schema

Record each send in a CSV/JSON log with these fields:

- `date`, `segment`, `recipient_or_publication`, `source_page`, `citation_url`, `variant_template`, `attachments`, `reply_or_backlink_url`, `status` (`sent` / `replied` / `linked` / `lead` / `closed`), `follow_up_date`, `notes`.

Promote an issue into the evergreen quarterly topic set only when it produces a real backlink or inbound inquiry.

## Compliance Rules

- Present only public records, standard clauses, and spec-table statistics.
- Do not name or disparage a single uninvolved brand.
- Never accept payment to modify a score, ranking, or editorial conclusion.
- Clearly label all data as public-spec / public-record aggregation.
