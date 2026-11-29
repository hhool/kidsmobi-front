# 域名迁移项目总结与后期运维计划

**版本**：v1.0
**日期**：2026-11-29
**站点**：`balancebiketoddler.com` → `kidstravellab.com`
**范围**：front（React19 + Vite + TS，SPA + prerender）／backend（Cloudflare Worker + D1 + R2）
**依据**：`.workbuddy/reports/prd-dual-track-domain-20261115.md`（原始 PRD）、`.workbuddy/reports/domain-migration-execution-20261127.md` v5.0（执行手册）
> 注：`doc/` 内的本文件随仓库版本化；所依据的两份原始文档位于工作区 `.workbuddy/reports/`（未纳入版本控制），路径为本机相对路径。
**结论**：技术侧迁移已完成并线上验证；**唯一未完成项是 Google Search Console 地址更改，必须由人工在 UI 提交**

---

## 一、执行摘要

| 维度 | 状态 | 证据 |
|---|---|---|
| 域名 / DNS / SSL | ✅ 完成 | apex + www 均 200，CNAME → `kidsmobi.pages.dev` |
| 品牌与 origin 参数化 | ✅ 完成 | 两个环境变量 `SITE_ORIGIN` / `SITE_BRAND`，单一解析器 `resolveSiteOrigin()` |
| 旧域 → 新域 301 | ✅ 完成 | 抽查 4 类路径全部 `301` 且保留路径 |
| 静态 HTML（爬虫视角） | ✅ 完成 | canonical / og:url / JSON-LD / sitemap 全新域 |
| SPA 水合态（读者视角） | ✅ 完成 | 8 条路由真实 Chrome 实测，`PROD_BAD_ROUTES=0` |
| sitemap | ✅ 完成 | 线上 405 条 loc，0 条旧域 |
| Bing WMT / IndexNow | ✅ 完成 | 属性 IsVerified，405 条已提交，配额消耗实测核对 |
| **GSC 地址更改** | ⛔ **未完成（人工）** | 无 API，只能 UI 操作 |
| 旧域 301 观察期 | ⏳ 进行中 | 需保持 ≥ 12 个月 |

---

## 二、PRD 与实际执行的偏差（必须如实记录）

**这是本项目最重要的一条事实：实际执行与 PRD 的决策方向相反。**

PRD v1.0（2026-11-15）明确选择的方案是**双轨并行**，并在「非目标」中逐条排除全站迁移：

> 不做全站迁移、不提交 GSC 地址更改、不把旧域 301 到新域。
> 不做跨域 canonical 互指。
> 不复制 A 站 266 个 URL 到 B 站。

PRD §1 给出的否决理由是：要解除品类锁定必须放弃 EMD，而放弃 EMD 会失去当前唯一有展现的品类；且 1k+ 品牌锚文本 301 到新域会造成锚文本／品牌错配。

**实际执行（2026-11-27）做的是 PRD 的方案 C**：全站单轨迁移 + 旧域全量 301 + GSC 地址更改。

### 偏差的可辩护性

执行记录 v5.0 没有记录这次决策反转的理由，因此以下为**推断，需项目负责人确认**：

1. PRD 的否决前提是「保住 EMD 的 balance-bike 存量」。但该存量的实测规模是 **3 个月 636 展现 / 20 点击**（PRD §1 自述），量级极小，迁移损失的实际风险低于 PRD 当时的估计。
2. PRD 担心的「锚文本／品牌错配」是 301 的固有代价，但可通过 12 个月以上 301 长留 + 品类锚文本多元化对冲。
3. 单站运维成本显著低于双站（双 D1、双 GSC、双外链台账、双内容产能），PRD §7.4 自己也把「资源稀释」列为最高优先级风险 R1。

### 结论

**技术上执行是成功的，但决策变更缺少书面记录。** 建议在运维计划中补一条：凡推翻 PRD 已明确否决的方案，必须在执行前留下「推翻理由 + 授权人」，否则事后无法区分「战略调整」与「执行走偏」。

---

## 三、已取得的成果

### 3.1 代码层：从 710 处字面引用收敛为单配置源

PRD 目标是「源点 ≤ 10 处，切换新域只需改 1 处配置 + 1 处 Worker env」。**已达成**：

| 项 | 结果 |
|---|---|
| 前端 | `SITE_ORIGIN` + `SITE_BRAND` 两个环境变量 |
| Worker | `SEO_SITE_BASE_URL` / `CANONICAL_HOST` / `SITE_BRAND` 三个 `[vars]` |
| 解析器 | `resolveSiteOrigin(cmsSettings)` 唯一；`entityGraph.ts` 为唯一源 |
| 写盘出口 | `applySiteOriginToHtml()` + `build-static-home.mjs` 共用 `scripts/siteOriginRewrite.mjs` |

这条收敛本身是本次迁移最大的长期资产：**下一个域名变更不再需要改代码。**

### 3.2 有意保留旧域的四处（不得清理）

这四处是设计决策，不是清理遗漏：

| 位置 | 原因 |
|---|---|
| `store.balancebiketoddler.com` | 媒体桶，仍在服务全部图片（抽查 /guides 的 115 处旧域**全部**来自此处） |
| `sync_redirects_to_worker.mjs` 的 `zone_name` | 旧域区的历史 301 规则 |
| `seoRouteMap` 绝对 URL 键 | 旧 CMS 历史 id |
| `hostname.includes("balancebiketoddler")` | 主题开关 |

**邮箱仍在旧域同样是有意的**：`kidstravellab.com` 无 MX 记录，改 mailto 会把唯一联系通道变成死链。

### 3.3 验收方式的教训：v4.0 曾误判「完成」

这是本项目最有价值的单条教训：

> **v4.0 宣布「收口完成」是错的。** 静态 HTML 全部正确，但 4 条路由里 3 条水合后的 canonical / og:url 指回旧域。

两个根因：

1. **CMS 记录压过构建身份**：`settings.seoGlobal.siteOrigin` 仍是旧域，而 `App.tsx` 的 29 处 origin 链把它排在第一位。静态 HTML 完全正确，SPA 一挂载就覆盖。
2. **重写只认字面量**：分享链接把 URL 塞进 query，旧域以 `https%3A%2F%2F…` 形态存在；所有重写器和所有守卫都只 grep 字面量，因此**整整一轮迁移期间无人看见**。

`VITE_PRIMARY_SITE_ORIGIN` 从未被注入，29 个分支全是死代码，而 CMS 项生效且为旧域 —— 这是「看起来有兜底，实际只有一条路」的典型。

### 3.4 已固化的守卫与不变式

| 守卫 | 作用 |
|---|---|
| `check:siteorigin` | 扫 dist 全部 HTML + sitemap + robots，任意拼法（字面 / 编码 / 大小写） |
| `check:workerparity` | Worker 与 front 两侧 sitemap 生成一致（含 image:title 品牌） |
| `check:hydration` | 水合后可见文本 / meta / JSON-LD 残留旧品牌即失败 |
| `check:footer` | 分享链接断言落在**实参**，不只是函数被调用 |

**本轮（2026-11-29）新增修好的四项**：

- 守卫 `rewrite-anchor-in-lockstep`：把 `seo:check` 的锚点与 `prerender-pages.ts` 的 `DEFAULT_ORIGIN` 绑死
- `check:media`：只重试传输失败，不重试状态码（状态码是确定性答案）
- `check:fonts`：让守卫走与构建相同的品牌重写，而非拿重写前的源比产物
- `check:firstpaint:selftest`：此前 alias 不存在，35 条 fixture **从未在 CI 跑过**

---

## 四、本轮已完成的修复（2026-11-29，四个 commit）

| commit | 内容 |
|---|---|
| `e35c90d` | purge 步骤的诊断计数器在 `bash -e` 下静默杀死 step（16192f8 的真实死因） |
| `ebba8ff` | IndexNow 无法表达「URL 集不变但内容变了」→ 新增 `--urls=`，且不写 snapshot |
| `3fd4902` | IndexNow 从不提交**已删除**的 URL；四 hub 重复提交；>10000 条会被整体 422 |
| `1a007f4` | URL Inspection 工具查错 Search Console 属性 → 132 条全 403、报告无效 |

### IndexNow 协议的三处纠正（读官方文档得出，非推断）

1. **删除的 URL 必须提交**。FAQ 明确：*"Should I submit redirected or deleted URLs using IndexNow? **Yes.**"* 之前只打印 `-N removed` 却不提交 → 所有退役 URL 无信号通道。
2. **只打一个端点**。规范：各引擎 *"agree that submitted URLs will be automatically shared"*；FAQ：*"may submit to only one ... endpoint"*。四 hub 各发一份 = 白送 4 倍流量。
3. **单次 POST ≤ 10000 条**，超限 422。改为分块而非截断。

---

## 五、Google 侧已收录核查结论（决定「要不要补提交」）

按「先查已收录、减少影响面」的要求做了全量核查：

| 项 | 结果 |
|---|---|
| 已退役 URL 总数 | 132 |
| URL Inspection 记录 | 132，**0 error** |
| **Google 已知** | **0（132/132 `URL is unknown to Google`）** |
| 线上行为 | 全部 `301` → 可索引页，单跳 |

**阳性对照证明检测器有效**：`/guides`、`/`、`/reviews` 三个均 `PASS / Submitted and indexed`（11-27、11-28 抓取）。

**结论：不需要为已退役 URL 做任何提交。** 它们既不在 Google 索引里，线上也已正确 301，再提交只会白烧抓取预算。

> 注：11-13 Pages 导出里 `/products/balance_bike` 有 109 次曝光，那是**旧属性**的历史数据，与「新域未知」不矛盾 —— 这正是迁移的预期。

---

## 六、后期运维计划

### 6.1 必须由人工完成（唯一阻塞项）

**GSC 地址更改** —— 无 API（Search Console API 仅 9 个方法，无 Change of Address）：

1. 用**旧**属性 `sc-domain:balancebiketoddler.com` 进入
2. 设置 → 地址更改 → 选择 `sc-domain:kidstravellab.com`
3. Validate → Submit
4. 前置条件：两个属性都在同一账号且均 verified（✅ 已确认，均为 `siteOwner`）

**纪律**：180 天窗口内完成；旧域 301 **保留 ≥ 12 个月**；**永不删除旧属性**。

### 6.2 观察节点

| 时点 | 指标 | 目标 |
|---|---|---|
| T+1 / T+7 | 新域是否开始出现抓取记录；旧域 301 是否存活 | 有抓取记录 |
| T+30 | 新域索引覆盖率 | ≥ 50% |
| T+90 | 非 balance-bike 查询条数 | > 30 条 |
| T+180 | 流量恢复到迁移前 | ≥ 80% |

**当前基线**：迁移前 3 个月 636 展现 / 20 点击；新域 405 条 sitemap，抽样 4 个核心页均 200。

### 6.3 定期巡检（建议每周）

| 检查 | 命令 / 方式 | 判据 |
|---|---|---|
| 站点健康 | `node scripts/seo/site-health-check.mjs` | 100/100 |
| 身份一致性 | `npm run check:siteorigin` | 0 旧域（除四处允许清单） |
| Worker 双侧一致 | `npm run check:workerparity` | 全绿 |
| 水合态身份 | `npm run check:hydration` | 0 旧品牌/旧域 |
| IndexNow | `npm run seo:indexnow -- --dry-run` | delta 符合预期 |
| 重定向完整性 | `npm run check:redirects` | `ok:true`（当前 99/100 行，**仅剩 1 行预算**） |

### 6.4 已知待办（低优先级，按「减少影响面」暂不做）

> **⚠️ 硬约束：`public/_redirects` 已用 99 / 100 行，仅剩 1 行。** Cloudflare 上限约 120 行且溢出会**静默丢弃**，本地守卫 `budget=100` 提前拦截。这意味着**几乎无法再往 `_redirects` 加规则**；新增退役/迁移 301 必须走 Worker 的 `legacyRedirects.generated.ts`（无预算限制）。这正是下方第 1 条不复用 301 的另一个理由。

1. **8 个连字符单数 hub 形态 404**：`/products/balance-bike/`、`kids-bike`、`kids-scooter`、`electric-car`、`kids-tricycle`、`safety-seat`、`kids-wagon`、`kids-ride-on`。根因是重定向表只收下划线形态，且以连字符形式**零入链**（仅 `/products/stroller/` 一条被 `App.tsx` 引用）。**若确认外部有历史链接指向，必须加到 Worker 表而非 `_redirects`。**
2. **CI Pages 部署 workflow 仍为 manual-only**：`CLOUDFLARE_API_TOKEN` 缺 `Pages:Edit`，恢复需更新 token 权限。生产实际由 Cloudflare 原生 git build 部署，不影响线上。
3. **`CLOUDFLARE_ZONE_ID` 仍指旧 zone**：属基础设施决策，未擅自改动。

### 6.5 外链建设

沿用既有台账与节奏（数据根 `~/Desktop/seo-ops`），按 40/30/20/10 配比投放品类锚文本，只用 `verdict=recommend` 且 `spam_risk=0` 的机会；**不继承**旧站 1k+ 品牌锚文本到新域（语义错配）。

---

## 七、风险与缓解

| # | 风险 | 缓解 |
|---|---|---|
| R1 | 短期流量下跌（高概率 / 中影响） | 旧域 301 保留 ≥12 个月；锚文本多元化 |
| R2 | GSC 地址更改失败 | 已确认同账号、均为 siteOwner；www 与非 www 均验证 |
| R3 | 双侧 sitemap 漂移 | 任何 front 解析器改动都跑 `check:workerparity` 并重新生成 `workerSitemapPaths.generated.ts` |
| R4 | 媒体域误伤 | `store.*` 未迁移；CORS/CSP 不变 |
| R5 | D1 免费版行读取烧穿 | 写成功但读 500 ≠ 部署失败；UTC 午夜重置 |
| R6 | Pages Functions 偶发 `Unknown internal error` | 三步（Vercel / Purge / Quality Gates）全绿才算上线 |
| R7 | 决策变更无记录 | 见 §2：推翻 PRD 结论须留书面理由与授权人 |

---

## 八、不变式（迁移沉淀，长期有效）

1. **任何新的 HTML/XML 写盘出口都要经过同一个 origin+brand 改写器**；只改 HTML 不改 sitemap 会留下 `<image:title>` 旧品牌。
2. **`createRoot` 站点里读者看到的是 SPA**；静态产物正确不代表水合后正确，必须有浏览器侧断言。
3. **origin 重写必须覆盖 URL 编码形态**，且编码源要映射到**编码目标**（否则产出 `https://new%2F` 半编码，比原状更坏）。
4. **origin 解析器必须唯一，且 CMS 不能否决构建身份**（`resolveSiteOrigin` 只在与本部署同站时采纳 CMS 值）。
5. **构建工具的默认值也是泄漏源**：`vite define` 兜底进的是 JS bundle，HTML 重写器永远碰不到。
6. **守卫必须断言正向真值**；只查「没有旧值」会连 expect 设错都通过。守卫不能只断言「函数被调用」，断言必须落在**实参**上。
7. **旧域不是都该改**：媒体桶、历史 301 规则、小写邮箱/域名必须保留；删掉真实事实来让守卫变绿是错的。
8. **`bash -e` + `grep -c` 是静默杀手**：无匹配退出 1 → step 死在断言之前，日志只剩一行。诊断计数器一律 `|| true`。

---

## 九、结论

**迁移在技术层面已经完成且可验证**：域名、DNS、品牌参数化、301、sitemap、静态与 SPA 双面身份全部通过，旧域仍正确 301，Google 侧已退役 URL 零收录且无需补提交。

**剩余工作只有两类**：
1. **人工一次性操作**：GSC 地址更改（阻塞索引权重转移，无 API）
2. **时间**：T+30 / +90 / +180 观察，旧域 301 保留满 12 个月

**最需要记住的一条**：本项目在「宣布完成」这件事上已经错过一次（v4.0 → v5.0）。**任何 identity 相关验收，必须包含水合态断言，且必须在真实浏览器里跑。** 只 grep 静态产物必然漏。