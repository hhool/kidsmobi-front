# Article Keyword Extraction (10 pages, 2026-12-14)

> Source: 10 URLs supplied by the user (10 unique after de-dup; electric-car and
> 1-year-old each appeared twice). Method: fetch the live HTML and extract keyword
> signals from `title` / `meta description` / `H1` / `H2` / visible body text /
> JSON-LD. `title+H1+H2` is the primary editorial-intent signal; body frequency
> is corroboration. The two numbers are read as **GSC clicks / impressions**
> (`-` = not supplied).
>
> Caveat: this is **what the pages actually say**, not keyword volume or rank.
> `<meta name="keywords">` has not been a Google ranking signal since 2019;
> it is listed only to contrast with the site's declared keywords.

---

## Summary

| # | Page | Clicks/Impr | Primary keyword (from content) | Current meta keywords | Verdict |
|---|---|---|---|---|---|
| 0 | reviews/single/cubsala…bmx-style | 5 / 71 | cubsala kids bike review, 12/14/16/18 inch, BMX style, training wheels | travel stroller, jogging stroller, kids dirt bike… | 🔴 **mismatch** |
| 1 | guides/best/best-electric-car-for-kids-2026 | 3 / 191 | best electric car for kids, 12V vs 24V, ride-on, weight limit, parental remote | kids electric cars, kids electric car, kids ride on, ride on toys 12v | 🟢 match |
| 2 | guides/beginner/best-balance-bike-for-1-year-old | 3 / 122 | balance bike for 1 year old, toddler balance bike, safety standards, 3-step learning | Balance Bike Toddler, toddler balance bike, 1 year old balance bike… | 🟢 match |
| 3 | news/new_product/new-balance-bikes-2026 | – / – | new balance bike 2026, Strider 12 Comp, Micro Ultra LED, seat range / rider weight | new balance bike releases, kids bike launches… | 🟢 match |
| 4 | guides/beginner/kids-bike-size-chart | 0 / 640 | kids bike size chart, inseam, minimum seat height, standover, wheel size | kids bike size chart, kids bike size by height, kids bike inseam… | 🟠 high-impr 0-click |
| 5 | kids-stroller-size-chart/ | 0 / 167 | stroller size chart, open/folded dimensions, doorway width, 45 models | stroller size chart, stroller dimensions inches, folded stroller size… | 🟠 match but 0-click |
| 6 | guides/beginner/graco-modes-pramette-travel-system | 0 / 113 | Graco Modes Pramette, travel system, 3 stroller modes, infant car seat | Graco Modes Pramette, travel system, stroller car seat combo… | 🟢 match |
| 7 | kids-bike-by-age/ | – / – | kids bike by age, age range 2/6/12, which bike fits at 6, 19 of 23 rated 6yr | kids bike for 2/5/8/12 year old, kids bike age range… | 🟢 match |
| 8 | products/kids-bikes/kids_bikes-b0c772bkg2 | 0 / 82 | Cubsala 12/14/16/18 inch kids bike review, high-carbon steel, coaster brake, 2–10 yrs | cubsala Toddler Bike, kids bike, **kids electric bike**, product review… | 🟡 retired term + competes with #0 |
| 9 | guides/budget/kids-bike-under-100 | – / – | kids bike under $100, cheap first bike, 16 inch sweet spot, chain guard, no licensed characters | kids bike under 100, cheap kids bike, affordable 16 inch bike… | 🟢 match |

---

## Per-page extraction

### #0 Cubsala review (5 clicks / 71 impr) 🔴 mismatch
- **Primary**: `cubsala kids bike review`, `cubsala 12 14 16 18 inch`, `BMX style kids bike`
- **Variants**: training wheels / coaster brake / high-tensile carbon steel / four wheel sizes / ages 2–10
- **Declared**: `travel stroller, jogging stroller, kids dirt bike, stroller reviews, lightweight stroller, toddler bike` — unrelated to a kids-bike review; the review-detail keyword branch likely missed.
- **Cannibalisation**: #8 is the product page for the same bike with a near-identical H1; both have their own canonical and both are indexed.

### #1 Best Electric Car for Kids 2026 (3 / 191) 🟢
- **Primary**: `best electric car for kids`, `kids electric cars 2026`
- **Variants**: 12V vs 24V / ride on toys / weight-limit safety / parental remote control / terrain grip / two seats / $100/$200/$300
- **Declared**: matches.

### #2 Best Balance Bike for 1-Year-Old (3 / 122) 🟢
- **Primary**: `balance bike for 1 year old`, `best balance bike for a 1-year-old`
- **Variants**: toddler balance bike / 10–24 months / baby balance bike ride-on / safety standards / silent wheels / 3-step learning
- **Declared**: matches.

### #3 New Balance Bike Launches 2026 (– / –) 🟢
- **Primary**: `new balance bike 2026`, `balance bike launches / new models`
- **Variants**: Strider 12 Comp (first since 2017) / Micro Balance Bike Ultra LED Neochrome / seat range / maximum rider weight / aluminum vs steel
- **Declared**: matches.

### #4 Kids Bike Size Chart (0 / 640) 🟠 high-impressions 0-click
- **Primary**: `kids bike size chart`, `kids bike size by height`
- **Variants**: inseam / minimum seat height / standover / wheel size / 3 charts compared / 23 listings published
- **Declared**: comprehensive (inseam, minimum seat height, 12/16 inch, etc.).
- **Observation**: 640 impressions but 0 clicks; the title leads with `3 Charts Compared` while the query is `kids bike size chart` — worth a CTR/title-intent review, not a keyword gap.

### #5 Stroller Size Chart (0 / 167) 🟠
- **Primary**: `stroller size chart`, `stroller dimensions`
- **Variants**: open length/width/height / folded footprint / doorway width / 45 models / 6 publish a folded size
- **Declared**: matches.

### #6 Graco Modes Pramette Travel System (0 / 113) 🟢
- **Primary**: `Graco Modes Pramette`, `Graco travel system`
- **Variants**: 3 stroller modes / included infant car seat (SnugRide) / lie-flat / from-birth / car seat combo / what to verify before buying
- **Declared**: matches.

### #7 Kids Bike by Age (– / –) 🟢
- **Primary**: `kids bike by age`, `kids bike age range`
- **Variants**: for 2 / 5 / 8 / 12 year old / what age for a kids bike / 19 of 23 still rated 6 years / first kids bike age
- **Declared**: matches; JSON-LD `keywords` agrees with meta.

### #8 Cubsala product page (0 / 82) 🟡
- **Primary**: `Cubsala kids bike review`, `Cubsala 12 14 16 18 inch`
- **Variants**: high-carbon steel frame 10.73 lb / training wheels / BMX style / coaster brake / best for 2–10 years / inseam match
- **Declared**: `cubsala Toddler Bike, kids bike, toddler bike, kids electric bike, product review, product specs`
  - ⚠️ `kids electric bike` is a retired term (per `seoKeywordMap.ts`, retired 2026-10) still present here.
- **Cannibalisation**: same product as #0, near-identical H1.

### #9 Best Kids Bike Under $100 (– / –) 🟢
- **Primary**: `kids bike under $100`, `best budget kids bike`
- **Variants**: cheap first bike / 16 inch sweet spot / chain guard / skip licensed character bikes / safety not budget-dependent / weight & brakes
- **Declared**: matches.

---

## TODO for a human decision (flagged, not changed)
1. **#0 mismatch**: review-detail declared stroller/dirt-bike terms — check why `pageKeywords.ts` review branch missed (or merge / differentiate canonical with #8).
2. **#8 retired term**: remove `kids electric bike` from the keyword map.
3. **#0 vs #8 cannibalisation**: same product, near-identical H1 — differentiate intent (review vs specs) or canonicalise.
4. **#4 640 impr / 0 clicks**: review title/description fit with the `kids bike size chart` query (a CTR issue, not a keyword gap).
