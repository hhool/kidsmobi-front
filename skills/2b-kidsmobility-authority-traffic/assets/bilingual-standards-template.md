# Bilingual Standards Comparison Page Template

Target path: `/standards/<category>-standards/` (`en`) and `/zh/standards/<category>-standards/` (`zh`).

## Head wiring (both editions, static HTML)

```html
<link rel="canonical" href="https://kidstravellab.com/standards/<category>-standards/" />
<link rel="alternate" hreflang="en" href="https://kidstravellab.com/standards/<category>-standards/" />
<link rel="alternate" hreflang="zh" href="https://kidstravellab.com/zh/standards/<category>-standards/" />
<link rel="alternate" hreflang="x-default" href="https://kidstravellab.com/standards/<category>-standards/" />
```

On the `zh` edition, swap the canonical to the `zh` URL and keep the same three `alternate` tags (self-referencing canonical + reciprocal hreflang).

## EN block — Buyer / Brand Compliance Task

> **Evidence boundary:** Based on published specifications, standards frameworks, and public recall records — not laboratory measurements. Not a certification body.

1. **Applicable standards & clause location** — table of `ASTM F963 / CPSC`, `EN 71`, `ISO 8098`, `GB 14746` with scope, core concern, and exact clause reference verified against current official text.
2. **Supplier spec-sheet review** — which declared fields must be present; which missing disclosures require return to the supplier.
3. **Public spec field mapping** — field name, unit, where it appears in the published table, and `n` / missing count.
4. **Recall Record entry** — category recall index link and screening steps.

## ZH block — Export Factory / QA Task

> **证据边界**：基于公开规格、标准框架与公开召回记录，非自有实验室实测；本站非认证机构。

1. **适用标准与条款定位** — 四套标准的适用范围、核心关注点与经核对的条款号。
2. **出口市场字段补齐清单** — 面向不同目标市场，规格书、标签、测试报告与风险排查需补齐的字段。
3. **公开规格字段映射** — 字段名、单位、来源位置、样本量与缺失数。
4. **Recall Record 入口** — 品类公开召回索引与筛查流程。

## Four mandatory modules (both editions)

| Module | EN | ZH |
| --- | --- | --- |
| 1 | Applicable standard & clause location | 适用标准与条款定位 |
| 2 | Factory / procurement sampling checklist | 出厂/采购抽检清单 |
| 3 | Public spec field mapping | 公开规格字段映射 |
| 4 | Category Recall Record entry | 品类公开召回记录入口 |

Do not machine-translate the lead paragraphs; each audience performs a different task.
