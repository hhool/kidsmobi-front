# Standards Matrix & Evidence Boundary Reference

## Scope

Use `ASTM F963`, `CPSC`, `ISO 8098`, `GB 14746`, and `EN 71` as editorial reference frameworks. A citation to a framework is **not** proof that a listed product is certified. The site is not a certification body and does not operate an instrumented test lab.

| Framework | Primary jurisdiction / scope | Typical verification items in a public-spec workflow |
| --- | --- | --- |
| `CPSC` | US consumer-product safety framework | Mandatory warning/label language, recall notices, age-grading guidance, hazard signals in public records |
| `ASTM F963` | US toy safety standard, relevant to toy-adjacent ride-ons and material claims | Material / heavy-metal caution language, small-parts and sharp-edge disclosures as stated in supplier documentation |
| `ISO 8098` | International children's bicycle safety | Brake type and lever reach disclosure, handlebar / saddle geometry, wheel and frame specification fields |
| `EN 71` | EU toy safety directive harmonised standards | Mechanical/physical property declarations, chemical compliance declarations, CE / EU DoC document presence |
| `GB 14746` | China national standard for children's bicycles | Brake and structure requirements, labelling and instruction-manual completeness for export / domestic QA comparison |

Verify exact clause numbers against the current official standard text before citing a clause in a published page. Never invent a clause number or a numeric threshold.

## Information Boundary Rules

- Allowed wording: "based on published specifications", "based on public recall records", "we compare supplier-declared fields", "cross-check against public standards frameworks".
- Prohibited wording: "test weights", "lab-measured", "rigorously evidence-based" when the underlying evidence is a spec sheet, "simulated road test conditions", "independent hands-on testing", "stress tolerances verified".
- Every 2B decision page must include: sample size (`n`), collection date, missing-field count, and a link to the source dataset or spec field mapping.
- Numeric thresholds already published by the site and treated as hard rules: `<= 42mm` brake lever grip reach, `< 30%` product weight relative to child body weight, `2.5 cm` minimum saddle-to-inseam clearance, `170-degree` recline claim check. Each must retain its source quotation in the rules table; do not introduce new numeric thresholds without a verified standard clause or public recall record.

## Bilingual Task Framing

- `en`: supplier spec-sheet review, missing disclosure items that require return, buyer cross-region compliance check.
- `zh`: export-market field completion for spec sheets, labels, test reports, and QA risk screening by destination region.
- Reciprocal `hreflang` (`en` / `zh`) and self-referencing `canonical` on both editions; verify with the site's hreflang guard after build.
