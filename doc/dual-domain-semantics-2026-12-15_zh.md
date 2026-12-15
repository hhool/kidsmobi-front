# 双域语义书面定义（D6）

**版本**：v1.0
**日期**：2026-12-15
**范围**：所有承载站点内容的 hostname 的角色、预期行为与违规判据
**实测时间**：2026-12-15（全部结论取自当次真实请求与 Cloudflare API，不取自配置推断）
**关联**：`doc/domain-migration-summary-20261129_zh.md`、`doc/redirects_zh.md`

---

## 一、生效决定

**本项目采用「单一 canonical 域 + 301 桥接」，不要求双 200 同内容。**

- **canonical 域**：`kidstravellab.com`（apex，无尾斜杠 URL 形态）
- **桥接域**：`www.kidstravellab.com`、`balancebiketoddler.com`、`www.balancebiketoddler.com`
- **不承载内容的域**：`store.balancebiketoddler.com`（CMS API 与 Worker sitemap）

若业务改为要求「双 200 同内容」，则当前状态即为 **P1 失败**，且该失败**早于** 2026-12-15 的任何发布。本文件不改变该要求，只记录现状与判据。

---

## 二、实测行为矩阵（2026-12-15）

| hostname | `/` | 已知路径 | 未知路径 | 实现者 | 指纹证据 |
|---|---|---|---|---|---|
| `kidstravellab.com` | 200 | 200 | 404 | Cloudflare Pages 项目 `kidsmobi` | `cache-control: public, max-age=0, must-revalidate`、`cf-cache-status: DYNAMIC`、`text/html; charset=utf-8` |
| `www.kidstravellab.com` | 301 → apex | 301 → apex | 301 → apex | **Worker** `kidsmobi-api-v1` | 已部署路由 `www.kidstravellab.com/*`；`cache-control: public, max-age=31536000` |
| `balancebiketoddler.com` | 301 → apex | 301 → apex | 301 → apex | **zone Dynamic Redirect 规则** | ruleset `default` / phase `http_request_dynamic_redirect` / 2 条 enabled 规则 |
| `www.balancebiketoddler.com` | 301 → apex | 301 → apex | 301 → apex | 同上 | 同上（Pages 上该自定义域 status 仍为 `pending`） |
| `kidsmobi.pages.dev` | 200 | 200 | 404 | Pages | canonical 指向 apex；robots.txt 与 apex **逐字节一致**且都声明 apex sitemap |
| `store.balancebiketoddler.com` | — | CMS API / sitemap | — | Worker | 已部署路由 `store.*/api/*`、`store.*/sitemap*` |

**路径与 query 保留**：两个桥接域的 301 均保留完整 path；旧域规则显式 `preserve_query_string: true`。
**`/api/` 例外**：旧域 Dynamic Redirect 规则显式排除 `starts_with(http.request.uri.path, "/api/")`，API 调用不被改写。

---

## 三、各 hostname 的实现者（权威来源）

**旧域 301 由 zone 级 Dynamic Redirect 规则实现，不是 Worker，也不是 Pages `_redirects`。**

判定过程（逐项排除，均为实测）：

| 候选 | 排除依据 |
|---|---|
| Worker | 旧域 zone **已部署**路由 289 条、含通配 18 条，**不存在** `balancebiketoddler.com/*` 通配 |
| Pages `_redirects` | `public/_redirects` 与 `dist/_redirects` 逐字节一致（98 行），**无任何 host 维度规则**，全部为站内路径规则 |
| zone Page Rules | 两 zone 均为 0 条 |
| zone `http_request_redirect` ruleset | 两 zone 均无该 phase 的规则 |
| **zone `http_request_dynamic_redirect`** | **命中**：旧域 zone ruleset `default`，2 条 enabled 规则 |

> **方法论更正**：仅按 `?phase=http_request_redirect` 过滤 ruleset 会**漏掉** `http_request_dynamic_redirect`，从而得出「旧域无重定向规则」的错误结论。排查重定向必须遍历 **全部 phase**。

**`www.kidstravellab.com` 的 301 由 Worker 实现**，与旧域不是同一套机制——两者指纹不同（Worker 带 `max-age=31536000`，Dynamic Redirect 不下发 `cache-control`）。

---

## 四、违规判据

以下任一条成立即视为违反本定义：

1. 任何**非 apex** 的内容 hostname 对内容路径返回 **200 且带正文**。
2. 任何桥接 301 **不保留 path**，或**丢失 query**。
3. 桥接返回 **302 / 307 / 200** 等非 301/308 状态。
4. apex 页面的 `<link rel="canonical">` 指向**非 apex** host。
5. `kidsmobi.pages.dev` 的 robots.txt 与 apex 出现分歧，或其页面丢失 canonical。
6. `/api/` 路径被桥接规则误改写。

---

## 五、已知缺口（均已记录，当前不构成违规）

| # | 缺口 | 影响 | 处置建议 |
|---|---|---|---|
| 1 | 旧域 301 **不下发 `cache-control`**（Dynamic Redirect 不设置） | 每次回源，性能成本小，正确性无碍 | 可接受；若需缓存须改用 Worker 实现 |
| 2 | 桥接 301 对**未知路径同样生效** → 旧域上的退役 URL 需 **2 跳**才到 404 | 轻微；不影响收录 | 可接受 |
| 3 | `www.balancebiketoddler.com` 在 Pages 上 status=`pending` | 当前由 zone 规则兜住可正常 301；**若 zone 规则被删会静默失效** | 补齐 Pages 自定义域，或在删除 zone 规则前先验证 |
| 4 | 旧域 zone 存在一条 **disabled** 的缓存规则（`Cache prerendered HTML`，edge_ttl 7200） | 当前无影响 | 一旦启用需重新评估 purge 策略 |
| 5 | **purge 工作流 purge 的是旧域 zone**，apex zone 从不被 purge | 今天无害：apex zone **没有任何 zone 级 ruleset**，响应恒为 `DYNAMIC` | 若给 apex 开启任何缓存规则，purge 会**静默失效**；建议改为 purge apex zone 或加「apex 必须 DYNAMIC」断言 |

---

## 六、对既有文档的更正

| 文档 | 原文 | 现状 |
|---|---|---|
| `doc/domain-migration-summary-20261129_zh.md` §一 | 「apex + www 均 200」 | **已过时**。`www.kidstravellab.com` 现为 **Worker 301**。该文件写于 11-29，www 行为其后变更 |
| 同上 §一 | 「sitemap 线上 405 条 loc」 | 现为 **407** 条 |
| `.workbuddy/reports/prd-dual-track-domain-20261115.md` | 选择**双轨并行**，并在非目标中明确排除「把旧域 301 到新域」 | 实际执行的是**单轨 + 301**（迁移总结 §二 已自行记录该反转） |

**关于 PRD 反转的授权问题**：迁移总结已指出「决策变更缺少书面记录」并建议补「推翻理由 + 授权人」。**本文件记录的是当前生效的技术语义，不构成对该次反转的追认。** 追认仍需项目负责人书面确认。

---

## 七、验证方式

行为矩阵可随时复测：

```bash
for h in kidstravellab.com www.kidstravellab.com balancebiketoddler.com www.balancebiketoddler.com; do
  curl -sS -o /dev/null -D - "https://$h/" | grep -iE '^HTTP|^location|^cache-control'
done
```

仓库侧已自动化部分判据：`scripts/check-live-sitemap-drift.mjs` 断言旧域与 www 的 sitemap 均 301 到 apex sitemap（`npm run check:livesitemap`）。
