# 文章关键词提取（10 篇，2026-12-14）

> 来源：用户给出的 10 条 URL（去重后 10 篇，其中 3 条重复：electric-car、1-year-old 各出现两次）。
> 方法：抓取线上实际 HTML，从 `title` / `meta description` / `H1` / `H2` / 正文可见文本 / JSON-LD
> 提取关键词信号；`title+H1+H2` 作为编辑意图主信号，正文词频作为覆盖佐证。
> 两列数字按用户所列理解为 **GSC 点击 / 展示**（`-` = 用户未提供）。
>
> ⚠️ 口径：这是**页面内容里实际写了什么词**的提取结果，不是关键词热度或排名。
> `<meta name="keywords">` 自 2019 年起已非 Google 排名信号，列出仅为对照站点当前声明。

---

## 汇总表

| # | 页面 | 点击/展示 | 主关键词（内容判定） | 当前 meta keywords | 判定 |
|---|---|---|---|---|---|
| 0 | reviews/single/cubsala…bmx-style | 5 / 71 | cubsala kids bike review, 12/14/16/18 inch, BMX style, training wheels | travel stroller, jogging stroller, kids dirt bike… | 🔴 **严重错配** |
| 1 | guides/best/best-electric-car-for-kids-2026 | 3 / 191 | best electric car for kids, 12V vs 24V, ride-on, weight limit, parental remote | kids electric cars, kids electric car, kids ride on, ride on toys 12v | 🟢 匹配 |
| 2 | guides/beginner/best-balance-bike-for-1-year-old | 3 / 122 | balance bike for 1 year old, toddler balance bike, safety standards, 3-step learning | Balance Bike Toddler, toddler balance bike, 1 year old balance bike… | 🟢 匹配 |
| 3 | news/new_product/new-balance-bikes-2026 | – / – | new balance bike 2026, Strider 12 Comp, Micro Ultra LED, seat range / rider weight | new balance bike releases, kids bike launches… | 🟢 匹配 |
| 4 | guides/beginner/kids-bike-size-chart | 0 / 640 | kids bike size chart, inseam, minimum seat height, standover, wheel size | kids bike size chart, kids bike size by height, kids bike inseam… | 🟠 **高曝光0点击** |
| 5 | kids-stroller-size-chart/ | 0 / 167 | stroller size chart, open/folded dimensions, doorway width, 45 models | stroller size chart, stroller dimensions inches, folded stroller size… | 🟠 匹配但0点击 |
| 6 | guides/beginner/graco-modes-pramette-travel-system | 0 / 113 | Graco Modes Pramette, travel system, 3 stroller modes, infant car seat | Graco Modes Pramette, travel system, stroller car seat combo… | 🟢 匹配 |
| 7 | kids-bike-by-age/ | – / – | kids bike by age, age range 2/6/12, which bike fits at 6, 19 of 23 rated 6yr | kids bike for 2/5/8/12 year old, kids bike age range… | 🟢 匹配 |
| 8 | products/kids-bikes/kids_bikes-b0c772bkg2 | 0 / 82 | Cubsala 12/14/16/18 inch kids bike review, high-carbon steel, coaster brake, 2–10 yrs | cubsala Toddler Bike, kids bike, **kids electric bike**, product review… | 🟡 含退役错词 + 与 #0 竞争 |
| 9 | guides/budget/kids-bike-under-100 | – / – | kids bike under $100, cheap first bike, 16 inch sweet spot, chain guard, no licensed characters | kids bike under 100, cheap kids bike, affordable 16 inch bike… | 🟢 匹配 |

---

## 逐篇关键词提取

### #0 Cubsala review（5 点击 / 71 展示）🔴 严重错配
- **主关键词**：`cubsala kids bike review`、`cubsala 12 14 16 18 inch`、`BMX style kids bike`
- **语义变体**：training wheels / coaster brake / high-tensile carbon steel / four wheel sizes / ages 2–10
- **当前声明关键词**：`travel stroller, jogging stroller, kids dirt bike, stroller reviews, lightweight stroller, toddler bike` — 与页面内容（儿童自行车评测）几乎无关，疑为 review 详情页兜底关键词未命中。
- **同题竞争**：#8 是同一款 Cubsala 的产品页，H1 近乎相同（`…Kids Bike Review(s)`），两者各自 canonical、都 index。

### #1 Best Electric Car for Kids 2026（3 / 191）🟢
- **主关键词**：`best electric car for kids`、`kids electric cars 2026`
- **语义变体**：12V vs 24V / ride on toys / weight limit safety / parental remote control / terrain grip / two seats / $100/$200/$300
- **当前声明**：`kids electric cars, kids electric car, kids ride on, ride on toys 12v` — 匹配。

### #2 Best Balance Bike for 1-Year-Old（3 / 122）🟢
- **主关键词**：`balance bike for 1 year old`、`best balance bike for a 1-year-old`
- **语义变体**：toddler balance bike / 10–24 months / baby balance bike ride-on / safety standards / silent wheels / 3-step learning
- **当前声明**：`Balance Bike Toddler, toddler balance bike, kids balance bike, 1 year old balance bike, ride-on balance bike` — 匹配。

### #3 New Balance Bike Launches 2026（– / –）🟢
- **主关键词**：`new balance bike 2026`、`balance bike launches / new models`
- **语义变体**：Strider 12 Comp（first since 2017）/ Micro Balance Bike Ultra LED Neochrome / seat range / maximum rider weight / aluminum vs steel
- **当前声明**：`new balance bike releases, kids bike launches, new ride-on toys, balance bike new model` — 匹配。

### #4 Kids Bike Size Chart（0 / 640）🟠 高曝光 0 点击
- **主关键词**：`kids bike size chart`、`kids bike size by height`
- **语义变体**：inseam / minimum seat height / standover / wheel size / 3 charts compared / 23 listings published
- **当前声明**：覆盖充分（含 inseam、minimum seat height、12/16 inch 等）。
- **观察**：640 展示 0 点击，标题强调 `3 Charts Compared` 而查询词多为 `kids bike size chart`——意图契合度可复核；此为 CTR/标题问题，非关键词缺失。

### #5 Stroller Size Chart（0 / 167）🟠
- **主关键词**：`stroller size chart`、`stroller dimensions`
- **语义变体**：open length/width/height / folded footprint / doorway width / 45 models / 6 publish folded size
- **当前声明**：匹配（stroller size chart, dimensions inches, folded stroller size, width doorway…）。

### #6 Graco Modes Pramette Travel System（0 / 113）🟢
- **主关键词**：`Graco Modes Pramette`、`Graco travel system`
- **语义变体**：3 stroller modes / included infant car seat (SnugRide) / lie-flat / from-birth / car seat combo / what to verify before buying
- **当前声明**：匹配（含 Graco Modes Pramette, travel system, stroller car seat combo）。

### #7 Kids Bike by Age（– / –）🟢
- **主关键词**：`kids bike by age`、`kids bike age range`
- **语义变体**：for 2 / 5 / 8 / 12 year old / what age for a kids bike / 19 of 23 still rated 6 years / first kids bike age
- **当前声明**：`kids bike for 2/5/8/12 year old, kids bike age range, first kids bike age, what age for a kids bike` — 匹配。
- **注意**：JSON-LD 的 `keywords` 数组含 `kids bike age range / for 2 / for 5 / by age`，与 meta 一致。

### #8 Cubsala product page（0 / 82）🟡
- **主关键词**：`Cubsala kids bike review`、`Cubsala 12 14 16 18 inch`
- **语义变体**：high-carbon steel frame 10.73 lb / training wheels / BMX style / coaster brake / best for 2–10 years / inseam match
- **当前声明**：`cubsala Toddler Bike, kids bike, toddler bike, kids electric bike, product review, product specs`
  - ⚠️ `kids electric bike` 是站点 2026-10 已退役的错误词（《seoKeywordMap.ts》注释明确），此处仍在。
- **同题竞争**：与 #0（review 页）指向同一产品、H1 近乎相同。

### #9 Best Kids Bike Under $100（– / –）🟢
- **主关键词**：`kids bike under $100`、`best budget kids bike`
- **语义变体**：cheap first bike / 16 inch sweet spot / chain guard / skip licensed character bikes / safety not budget-dependent / weight & brakes
- **当前声明**：`kids bike under 100, cheap kids bike, best budget kids bike, affordable 16 inch bike, kids bike training wheels…` — 匹配。

---

## 需要人工决策的 TODO（不在本次提取范围，仅提出）
1. **#0 关键词错配**：review 详情页声明了 stroller/dirt bike 词，应核对 `pageKeywords.ts` 的 review 详情分支为何未命中（或与 #8 合并/差异化 canonical）。
2. **#8 退役错词**：`kids electric bike` 应从关键词映射移除。
3. **#0 与 #8 同题竞争**：两页同产品、H1 近乎相同，建议差异化意图（测评 vs 产品规格）或 canonical 归一。
4. **#4 640 展示 0 点击**：核对标题/描述与 `kids bike size chart` 主查询的契合度（CTR 层面，非关键词缺失）。
