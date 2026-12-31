/**
 * Single source of truth for <meta name="keywords"> on every route.
 *
 * Mirrors src/lib/documentTitle.ts: the prerender (scripts/prerender-pages.ts)
 * and the hydrated SPA (src/App.tsx) used to compute keywords with two
 * different code paths, so the static HTML Google reads had no keywords meta at
 * all while a visitor's browser tab did. Both sides now call the functions here,
 * which are DOM-free so node scripts (prerender + the check:spakeywords guard)
 * can import them too.
 *
 * Route families this module resolves:
 *   - home / products / reviews / evaluations / guides / news / about
 *   - category hubs  (/products/<slug>/)
 *   - the 7 Plan-B reference assets
 *   - transparency pages
 *   - product detail pages  (via buildProductDetailKeywords with the product)
 *   - review detail pages  (/reviews/<type>/<id> add a fixed keyword set)
 *   - guides article detail pages  (/guides/<topic>/<slug>)
 *   - news channel + article detail pages  (/news/<channel>[/<slug>])
 *   - review type hubs  (/reviews/<type>)
 *
 * Anything not matched here falls back to the home keyword block — which is
 * how every guides article, news page and review-type hub silently published
 * "jogging stroller / kids electric cars" for months. The check:spakeywords
 * guard asserts no route other than "/" may publish the home block, so a new
 * route family that forgets a branch fails the build instead of shipping.
 *
 * Default-route keywords come from DEFAULT_SEO_CONFIGS, the same static base
 * the prerender emits. The SPA may additionally apply CMS overrides for those
 * routes (resolveCmsRouteSeoConfig); that divergence is tolerated the same way
 * the title guard tolerates it — the keyword guard verifies the prerender
 * emitted the static base correctly, not that the SPA's CMS override matches.
 */

import { SEO_TDK_LIMITS, DEFAULT_SEO_CONFIGS } from "../config/defaultSeo";
import { getProductDisplayTitle } from "./productSeoText";
import { getProductSeoKeywords, getReviewSeoKeywords } from "../config/seoKeywordMap";
import {
  SIZING_PATH,
  sizingSeo,
} from "../data/balanceBikeSizing";
import {
  KIDS_SIZING_PATH,
  kidsBikeSizingSeo,
} from "../data/kidsBikeSizing";
import { AGE_PATH, ageSeo } from "../data/balanceBikeAge";
import { KIDS_AGE_PATH, kidsAgeSeo } from "../data/kidsBikeAge";
import { KIDS_PRICE_PATH, kidsPriceSeo } from "../data/kidsBikePrice";
import { STABILITY_PATH, stabilitySeo } from "../data/balanceBikeStability";
import { BUDGET_PATH, budgetSeo } from "../data/balanceBikeBudget";
import { WEIGHT_PATH, weightSeo } from "../data/balanceBikeWeight";
import { SAFETY_PATH, safetySeo } from "../data/balanceBikeSafety";
import { KIDS_SAFETY_PATH, kidsSafetySeo } from "../data/kidsBikeSafety";
import { KIDS_WEIGHT_PATH, kidsWeightSeo } from "../data/kidsBikeWeight";
import { KIDS_STABILITY_PATH, kidsStabilitySeo } from "../data/kidsBikeStability";
import { KIDS_BUYER_FEEDBACK_PATH, kidsBuyerFeedbackSeo } from "../data/kidsBuyerFeedback";
import { KIDS_RECALLS_PATH, kidsRecallsSeo } from "../data/kidsBikeRecalls";
import { BUYER_FEEDBACK_PATH, buyerFeedbackSeo } from "../data/balanceBikeBuyerFeedback";
import { RECALL_SAFETY_PATH, recallSeo } from "../data/safetyRecallRecord";
import { KIDS_SCOOTER_SEO_BY_PATH } from "../data/kidsScooterSeo";
import { KIDS_RIDE_ON_SEO_BY_PATH } from "../data/kidsRideOnSeo";
import { KIDS_TRICYCLE_SEO_BY_PATH } from "../data/kidsTricycleSeo";
import { KIDS_STROLLER_SEO_BY_PATH } from "../data/kidsStrollerSeo";
import { CATEGORY_GUIDE_LIST } from "../data/categoryGuides";
import { TRANSPARENCY_PAGES, getTransparencyPageByPath } from "../data/transparencyPages";
import {
  GUIDES_TOPIC_PAGES,
  normalizeGuidesTopicId,
  type GuidesTopicPageId,
} from "./guidesTopicPages";
import { GUIDE_SLUG_CATEGORY, GUIDE_SLUG_KEYWORDS } from "../data/guideArticleCategories.generated";
import {
  GUIDE_CATEGORY_LABELS,
  GUIDE_TOPIC_LABELS,
  GUIDE_TOPIC_PLAIN_LABELS,
  guideCategoryIdFromRouteSlug,
  isGuideCategoryId,
  isGuideTopicId,
  type GuideCategoryId,
  type GuideTopicId,
} from "./guidesCategoryTopic";

export type KeywordLang = "zh" | "en";

/** Local copy of the trimToLimit helper — kept out of the defaultSeo export so
 *  the prerender/guard stay free of app-only surface area. */
const trimSeoText = (value: string, limit: number): string => {
  const text = String(value || "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length <= limit ? text : text.slice(0, limit - 1).trimEnd();
};

/** Trims each candidate to the per-keyword cap and keeps the total under limit. */
export function fitKeywordsToLimit(keywords: string[], totalLimit: number): string[] {
  return keywords.reduce<string[]>((acc, keyword) => {
    const trimmed = trimSeoText(keyword, SEO_TDK_LIMITS.keyword);
    if (!trimmed) return acc;
    const next = [...acc, trimmed].join(", ");
    return next.length <= totalLimit ? [...acc, trimmed] : acc;
  }, []);
}

export const PRODUCT_DETAIL_KEYWORD_TEXT_LIMIT = 100;

/**
 * Keywords for a single product detail page. Accepts a pre-resolved categoryId
 * so the DOM-free callers (prerender, the guard) don't have to re-run category
 * inference — the SPA still passes resolveProductCategoryId(product).
 */
export function buildProductDetailKeywords(
  product: { brand?: unknown; [key: string]: unknown },
  lang: KeywordLang,
  categoryId?: string,
): string[] {
  const dedupedDisplayTitle = String(getProductDisplayTitle(product as any, lang) || "");
  const rawBrand = String(product.brand || "").trim();
  const categoryKeywords = getProductSeoKeywords(categoryId || "all", lang);
  const genericKeywords =
    lang === "zh"
      ? ["产品评测", "产品参数", "BalanceBikeToddler"]
      : ["product review", "product specs", "BalanceBikeToddler"];

  const rawCandidates = [
    dedupedDisplayTitle,
    dedupedDisplayTitle.toLowerCase().includes(rawBrand.toLowerCase()) ? "" : rawBrand,
    ...categoryKeywords.slice(0, 3),
    ...genericKeywords,
  ]
    .map((item) => String(item || "").trim())
    .filter(Boolean);

  const deduped = Array.from(new Set(rawCandidates));
  return fitKeywordsToLimit(deduped, PRODUCT_DETAIL_KEYWORD_TEXT_LIMIT);
}

/**
 * Bespoke TDK for /products/:category hubs. Kept in this shared module so the
 * prerender and the SPA can't drift apart. Mirrors PRODUCT_CATEGORY_PAGES in
 * scripts/prerender-pages.ts (which now DERIVES its titles/descriptions from
 * this map — edit here only).
 *
 * Titles are final <title> values INCLUDING the brand suffix and must stay
 * <= 65 chars: buildDocumentTitle() (prerender) and publishSectionTitle()
 * (SPA) both leave an already-suffixed title under the cap untouched, which
 * is what keeps the two renderers byte-identical. scripts/check-spa-titles.ts
 * recomputes the SPA value from this map and fails the build on drift.
 */
export const CATEGORY_TDK_MAP: Record<
  string,
  { en: { title: string; description: string; keywords: string[] }; zh: { title: string; description: string; keywords: string[] } }
> = {
  stroller: {
    en: {
      title: "Best Jogging Stroller & Travel Stroller | BalanceBikeToddler",
      description: "Compare evidence-based jogging stroller, travel stroller, and double stroller models with safety scores, stability metrics, and foldability insights.",
      keywords: ["jogging stroller", "travel stroller", "double stroller", "lightweight stroller", "baby stroller"],
    },
    zh: {
      title: "2026 慢跑婴儿推车与旅行推车评测 | BalanceBikeToddler",
      description: "对照公开规格比较慢跑婴儿推车、旅行推车与双人推车，重点查看安全评分、稳定性指标与折叠便携表现。",
      keywords: ["慢跑婴儿推车", "旅行婴儿推车", "双人婴儿推车", "轻便婴儿推车", "婴儿推车"],
    },
  },
  balance_bike: {
    en: {
      title: "Best Toddler Balance Bikes 2026 | BalanceBikeToddler",
      description: "Compare published specifications and safety records for the safest toddler balance bikes. Compare weight capacity, stability scores, and features for top ride-on brands.",
      keywords: ["toddler balance bike", "kids balance bike", "1 year old balance bike", "ride-on balance bike"],
    },
    zh: {
      title: "2026最佳儿童无脚踏平衡车深度评测 | BalanceBikeToddler",
      description: "探索BalanceBikeToddler无脚踏儿童滑步平衡车评分矩阵。深度比较车重工效、几何结构与核心通过性指数，助您科学决策。",
      keywords: ["儿童平衡车", "儿童滑步车", "1岁平衡车", "平衡训练车", "BalanceBikeToddler"],
    },
  },
  kids_bikes: {
    en: {
      title: "Best Kids Bikes & Toddler Bicycles 2026 | BalanceBikeToddler",
      // Every attribute named here is backed by the published set — see
      // scripts/count-kids-bikes-figures.mjs. The previous description claimed
      // "dual suspension"; the Suspension Type attribute is Rigid on 17 of 24
      // published listings and Dual on exactly one, so the claim is gone.
      description: "Compare kids bikes by wheel size (12-24 inch), brake style and rider age 2-14 — including BMX style bikes with training wheels and cruiser frames.",
      keywords: ["kids bike training wheels", "12 inch kids bike", "kids bmx bike", "coaster brake kids bike", "toddler bicycle"],
    },
    zh: {
      title: "2026最佳适龄儿童自行车与充气轮单车深度评测 | BalanceBikeToddler",
      description: "获取2至14岁最适合最安全的儿童自行车候选数据库。极速对比辅助轮装配、前叉避震、机械双刹等力学客观指标。",
      keywords: ["儿童自行车", "儿童单车", "BMX儿童自行车", "带辅助轮自行车", "BalanceBikeToddler"],
    },
  },
  kids_scooters: {
    en: {
      // The 7 published listings in this category are all kick scooters — the
      // CMS does carry 6 adult electric scooters under the same raw category,
      // but none of them is published here. Three of the four previous
      // keywords promised "electric", which the page cannot back up.
      title: "Kids Kick Scooters & 3-Wheel Models | BalanceBikeToddler",
      description: "Compare source-reviewed kids kick scooters and 3-wheel scooters, including foldable frames, lean-to-steer starters and LED wheel models.",
      keywords: ["kids kick scooter", "3 wheel scooter for kids", "foldable kids scooter", "toddler scooter", "lean to steer scooter"],
    },
    zh: {
      title: "2026 儿童脚踏滑板车与三轮滑板车评测 | BalanceBikeToddler",
      description: "基于公开规格对照儿童脚踏滑板车与三轮滑板车，覆盖折叠收纳、倾斜转向入门稳定性与 LED 发光轮等配置。",
      keywords: ["儿童滑板车", "儿童脚踏滑板车", "三轮儿童滑板车", "可折叠儿童滑板车", "倾斜转向滑板车"],
    },
  },
  electric_vehicles: {
    en: {
      title: "Best Kids Electric Cars & Ride-On Toys | BalanceBikeToddler",
      description: "Review evidence-based kids electric cars, 12V/24V ride-on toys, and electric ride-on options with battery safety, braking control, and runtime benchmarks.",
      keywords: ["kids electric cars", "kids electric car", "kids ride on", "ride on toys 12v"],
    },
    zh: {
      title: "2026 儿童电动汽车与骑乘电动车评测 | BalanceBikeToddler",
      description: "对照公开资料评估儿童电动汽车与 12V/24V 骑乘电动车，重点关注电池安全、制动控制与续航稳定性。",
      keywords: ["儿童电动汽车", "儿童电动车", "儿童骑乘电动车", "12V 儿童电动车"],
    },
  },
  car_seat: {
    en: {
      title: "Best Convertible & Toddler Car Seats 2026 | BalanceBikeToddler",
      description: "Find the safest convertible and booster car seats for your child. Compare evidence-based scores, weight limits, and safety features for top brands like Graco and Evenflo.",
      keywords: ["convertible car seat", "booster car seat", "infant car seat", "child safety car seat"],
    },
    zh: {
      title: "2026最佳儿童汽车安全提篮与成长座椅深度评测 | BalanceBikeToddler",
      description: "探求最安全的儿童汽车安全座椅（安全提篮/增高垫）。对比侧向撞击防护技术、ISOFIX 硬接口安装兼容性等公开规格。",
      keywords: ["安全座椅", "儿童安全提篮", "成长型安全座椅", "侧向防护座椅", "BalanceBikeToddler"],
    },
  },
  // Legacy "other" bucket re-homed (P0-2): /products/kids-tricycles/ now lists
  // tricycles (including push-handle convertibles) only; ride-ons and pull-along
  // wagons have their own directories and must not be named in this hub's meta
  // (audit M3). The SPA resolves this key for activeProductCategory ===
  // "kids_tricycles"; the prerender keeps its internal categoryId
  // "other_tricycles" for detail-page grouping.
  kids_tricycles: {
    en: {
      title: "Best Kids Tricycles & Push Ride-On Toys | BalanceBikeToddler",
      description: "Evidence-based kids tricycles and push-handle trikes with stability scores, weight limits, and age-fit guidance for toddlers.",
      keywords: ["kids tricycle", "tricycle for toddlers", "push handle trike", "ride on toys"],
    },
    zh: {
      title: "儿童三轮车与滑行玩具 2026 精选 | BalanceBikeToddler",
      description: "已覆盖的儿童三轮车与带推把三轮车，包含稳定性评分、承重上限与适龄建议。",
      keywords: ["儿童三轮车", "带推把三轮车", "幼儿三轮车", "儿童骑乘玩具"],
    },
  },
  // New physical directories split from the legacy "other" bucket (P0-2).
  kids_push_ride_ons: {
    en: {
      title: "Best Kids Ride-On Toys & Push Cars 2026 | BalanceBikeToddler",
      description: "Evidence-based push cars, wiggle cars and foot-to-floor ride-on toys for toddlers — with stability scores, weight limits and age-fit guidance.",
      keywords: ["kids ride on toys", "push car for toddlers", "wiggle car", "foot to floor ride on"],
    },
    zh: {
      title: "儿童推行车与滑行车 2026 精选 | BalanceBikeToddler",
      description: "已覆盖的儿童推行车、滑行车与脚踏滑行玩具，含稳定性评分、承重与适龄建议。",
      keywords: ["儿童推行车", "滑行车", "扭扭车", "儿童骑乘玩具"],
    },
  },
  kids_pull_along_wagons: {
    en: {
      title: "Best Kids Wagons & Stroller Wagons 2026 | BalanceBikeToddler",
      description: "Classic pull wagons and stroller wagons for ages 1+, reviewed for stability, fold size and weight capacity — real measurements, no filler.",
      keywords: ["kids wagon", "stroller wagon", "pull along wagon", "radio flyer wagon"],
    },
    zh: {
      title: "儿童拖车与露营推车 2026 精选 | BalanceBikeToddler",
      description: "已覆盖的经典拉货车与露营推车，适合 1 岁 +，含稳定性、折叠尺寸与承重实测数据。",
      keywords: ["儿童拖车", "露营推车", "拉货车", "Radio Flyer"],
    },
  },
  playard: {
    en: {
      title: "Best Kids Playards & Pack n Play 2026 | BalanceBikeToddler",
      description: "Portable playards, pack n play and nursery centers for travel and home — reviewed for mesh breathability, fold size and mattress fit.",
      keywords: ["playard", "pack n play", "portable crib", "nursery center"],
    },
    zh: {
      title: "儿童游戏床与便携式婴儿床 2026 精选 | BalanceBikeToddler",
      description: "已覆盖的便携式游戏床、Pack n Play 与婴儿护理中心，含网布透气性、折叠尺寸与床垫适配实测。",
      keywords: ["游戏床", "便携式婴儿床", "Pack n Play", "婴儿护理中心"],
    },
  },
};

const SLUG_TO_CATEGORY_ID: Record<string, string> = {
  strollers: "stroller",
  "balance-bikes": "balance_bike",
  "kids-bikes": "kids_bikes",
  "kids-scooters": "kids_scooters",
  "electric-cars": "electric_vehicles",
  "safety-seats": "car_seat",
  "kids-tricycles": "kids_tricycles",
  "kids-ride-ons": "kids_push_ride_ons",
  "kids-wagons": "kids_pull_along_wagons",
  "kids-playards": "playard",
};

// Review detail pages share ONE template across every product family (car
// seat, scooter, bike, stroller, wagon, ride-on …), so family-specific words
// are always wrong for most of the 31 detail pages. Before 2026-12-14 this set
// was stroller/dirt-bike words ("travel stroller", "jogging stroller", "kids
// dirt bike" …), which is why a Cubsala kids-bike review published stroller
// keywords. These are deliberately FAMILY-NEUTRAL review terms: true of every
// evaluation, so no detail page can advertise a product it does not cover.
// Kept static (not derived from the evaluation dataset) so the prerender, the
// hydrated SPA and check:spakeywords can all reproduce them from the route.
// Exported so the SPA publishes the same constant instead of a second literal.
export const REVIEW_DETAIL_KEYWORDS: Record<KeywordLang, string[]> = {
  en: ["product review", "spec-based comparison", "safety review", "kids gear review", "buyer guide"],
  zh: ["产品评测", "规格对比", "安全评测", "儿童用品评测", "选购指南"],
};

// News channels (/news/<channel> and /news/<channel>/<slug>). Canonical ids
// mirror NEWS_ROUTE_CATEGORY_IDS in src/App.tsx; the alias map mirrors
// NEWS_ROUTE_CATEGORY_ALIASES so a URL segment and the SPA's activeNewsCategory
// resolve to the same set. These are deliberately fresh copy — the /news hub
// keywords in DEFAULT_SEO_CONFIGS are still the five-category legacy block
// (tracked separately), and articles must not inherit THOSE either.
const NEWS_CHANNEL_KEYWORDS: Record<string, Record<KeywordLang, string[]>> = {
  industry: {
    en: ["balance bike industry news", "kids bike market trends", "ride-on toy industry news", "balance bike market report"],
    zh: ["平衡车行业资讯", "儿童自行车市场趋势", "骑乘玩具行业新闻"],
  },
  new_product: {
    en: ["new balance bike releases", "kids bike launches", "new ride-on toys", "balance bike new model"],
    zh: ["平衡车新品发布", "儿童自行车新品", "新骑乘玩具"],
  },
  brand_news: {
    en: ["balance bike brand news", "kids bike brand updates", "balance bike manufacturer news"],
    zh: ["平衡车品牌动态", "儿童自行车品牌资讯"],
  },
  science: {
    en: ["balance bike safety research", "kids bike safety studies", "child development research", "balance bike standards news"],
    zh: ["平衡车安全研究", "儿童自行车安全标准", "儿童发展研究"],
  },
};

// Union of the alias maps that exist for news categories — App.tsx's
// NEWS_ROUTE_CATEGORY_ALIASES (routing) and NewsSection's normalizeNewsCategory
// (article loading) — so a raw CMS category in a prerendered URL and the SPA's
// canonical activeNewsCategory always resolve to the same set.
const NEWS_CHANNEL_ALIASES: Record<string, string> = {
  brand_trend: "brand_news",
  brand_dynamics: "brand_news",
  trends: "industry",
  policy: "science",
  regulation: "science",
  regulations: "science",
  new: "new_product",
  launches: "new_product",
};

/** Keyword set for a news channel, resolved from a URL segment or a CMS
 *  category value. Unknown channels fall back to the /news hub set, never to
 *  the home block. */
export function newsChannelKeywords(channelSegment: string, lang: KeywordLang): string[] {
  const raw = String(channelSegment || "").trim().toLowerCase().replace(/[-\s]+/g, "_");
  const canonical = NEWS_CHANNEL_ALIASES[raw] || raw;
  const channel = NEWS_CHANNEL_KEYWORDS[canonical];
  return channel ? [...channel[lang]] : defaultKeywords("news", lang);
}

/**
 * Stroller keyword clusters, from the 2026-11-23 trending-keyword review
 * (.workbuddy/reports/stroller-trending-keywords-20261123.html, section 2).
 *
 * These are SEARCH TERMS, not factual claims: only low/medium-risk dimension
 * words are used. Model names, weights, prices and recall conclusions (clusters
 * C2/C3/C4 high-risk rows) are deliberately absent — the GROUNDING RULE and the
 * honesty guard would require a sourced, "not measured by us" note for each of
 * those, which a <meta name="keywords"> tag cannot carry.
 *
 * Google ignores this meta, but Bing/Yandex read it, and the project's own
 * parity guard requires the static HTML and the hydrated SPA to publish the
 * same set. Before this branch every one of the 21 published stroller guides
 * published the balance-bike topic words instead.
 */
const STROLLER_BASE_KEYWORDS: Record<KeywordLang, readonly string[]> = {
  en: ["stroller buying guide", "travel stroller", "stroller safety"],
  zh: ["婴儿推车选购指南", "旅行婴儿推车", "婴儿推车安全"],
};

/**
 * The three core stroller keyword families specified on 2026-11-23:
 * travel stroller / jogging stroller / lightweight stroller.
 *
 * Each of the 21 stroller guide detail pages publishes EXACTLY ONE of them,
 * chosen from its own subject, so the guides do not compete with each other
 * for the same query. /products/strollers/ already carries all three in one
 * set and stays the family-wide landing page. Slot 1 of the base set is the
 * core slot; the other two slots are generic buying-guide terms.
 *
 * Before this split the base set hard-coded "travel stroller" on every page,
 * which left `lightweight stroller` at 0/21 and `jogging stroller` at 2/21
 * even though four articles are about each of those families.
 */
const STROLLER_CORE_KEYWORDS = {
  travel: { en: "travel stroller", zh: "旅行婴儿推车" },
  jogging: { en: "jogging stroller", zh: "慢跑婴儿推车" },
  lightweight: { en: "lightweight stroller", zh: "轻便婴儿推车" },
} as const;

type StrollerCoreFamily = keyof typeof STROLLER_CORE_KEYWORDS;

/** Subject -> core family. Order matters: specific beats the travel catch-all. */
function strollerCoreFamily(slug: string): StrollerCoreFamily {
  const s = slug.toLowerCase();
  if (/jogging|jogger|all-terrain/.test(s)) return "jogging";
  if (/lightweight|compact|ultra|under-15|umbrella-vs-full/.test(s)) return "lightweight";
  return "travel";
}

const STROLLER_CLUSTERS: Record<string, Record<KeywordLang, readonly string[]>> = {
  // C1 holiday / Black Friday — 0/21 coverage before this change.
  holiday: {
    en: ["travel stroller for holiday flying 2026", "Black Friday stroller deal"],
    zh: ["节日出行旅行推车", "黑五婴儿推车"],
  },
  // C8 cabin / IATA — 11/21.
  cabin: {
    en: ["overhead bin stroller", "cabin-size stroller"],
    zh: ["可登机婴儿推车", "登机箱旅行推车"],
  },
  // C3 carbon / ultralight — 0/21. No weight figures (9.9 lb vs 11.6 lb differ
  // by model; see the report — never let a model guess write that number).
  ultralight: {
    en: ["carbon fiber travel stroller", "lightest travel stroller 2026"],
    zh: ["碳纤维婴儿推车", "超轻旅行推车"],
  },
  // C6 one-hand / self-standing fold — 9/21.
  fold: {
    en: ["one-hand fold stroller", "self-standing fold"],
    zh: ["单手折叠推车", "自立折叠推车"],
  },
  // C7 standards — 9/21. Standard names only, never "model X is certified".
  safety: {
    en: ["ASTM F833 stroller", "5-point harness stroller"],
    zh: ["ASTM F833 婴儿推车", "五点式安全带推车"],
  },
  // C4 recall — 1/21. Query intent only, no recall conclusion.
  recall: {
    en: ["stroller recall 2026", "check stroller model recall"],
    zh: ["婴儿推车召回查询", "2026 婴儿推车召回"],
  },
  canopy: {
    en: ["UPF 50+ stroller canopy", "breathable mesh stroller"],
    zh: ["UPF50+ 遮阳篷", "透气网布推车"],
  },
  newborn: {
    en: ["lie-flat travel stroller", "from-birth stroller 2026"],
    zh: ["可平躺婴儿推车", "新生儿可用推车"],
  },
  budget: {
    en: ["stroller under $200", "budget travel stroller"],
    zh: ["200 美元内婴儿推车", "平价旅行推车"],
  },
  // C2 as a pure query, without any manufacturer model name.
  models: {
    en: ["2026 travel stroller models", "new stroller models 2026"],
    zh: ["2026 新款旅行推车", "2026 婴儿推车型号"],
  },
  terrain: {
    en: ["all-terrain stroller", "jogging stroller guide"],
    zh: ["全地形婴儿推车", "慢跑推车选购"],
  },
};

/** Two clusters per article, chosen from the slug so the 21 pages do not all
 *  publish one identical keyword string. Order matters: "2026"/"best" and the
 *  specific feature words must win over the generic "travel" catch-all. */
function strollerClusterIds(slug: string): string[] {
  const s = slug.toLowerCase();
  if (/best-|2026/.test(s)) return ["models", "holiday"];
  if (/safety|recall|standards|tips/.test(s)) return ["safety", "recall"];
  if (/newborn|pramette|travel-system|double|twins|umbrella-vs-full/.test(s)) return ["newborn", "fold"];
  if (/lightweight|compact|ultra|under-15/.test(s)) return ["ultralight", "fold"];
  if (/under-200|budget|price/.test(s)) return ["budget", "fold"];
  if (/jogging|all-terrain/.test(s)) return ["terrain", "safety"];
  if (/clean|maintenance|how-to|choose/.test(s)) return ["canopy", "fold"];
  return ["holiday", "cabin"];
}

/**
 * Keyword set for a guides article detail page (/guides/<topic>/<slug>).
 *
 * articleSlug is optional so existing callers that only know the topic keep
 * working; both the prerender (resolveRouteKeywords) and the SPA
 * (GuidesSection) pass the URL slug, so the two render paths stay identical.
 * The slug -> productCategory lookup comes from a generated CMS snapshot
 * module, because a path-only resolver otherwise has no way to know that
 * "graco-modes-pramette-travel-system" is a stroller guide.
 *
 * Only the stroller family is split out in this round (21 published guides,
 * the scope of the 2026-11-23 review). Other families keep inheriting their
 * topic set; extend STROLLER_CLUSTERS-style tables when they get the same
 * treatment.
 */
export function guidesArticleKeywords(
  topicSegment: string,
  lang: KeywordLang,
  articleSlug?: string,
): string[] {
  const slug = String(articleSlug || "").trim().toLowerCase();
  const category = slug ? GUIDE_SLUG_CATEGORY[slug] : undefined;

  // Stroller keeps its composed set: the family is split by core type
  // (travel/jogging/lightweight) and the result carries the CORE_TERMS quota
  // that check:guidekw asserts on. The CMS keyword lists are per-article and
  // specific ("stroller tip over", "stroller wheel care") — good for the long
  // tail, but they do not carry the core family terms, so replacing the set
  // with them drops "travel stroller" from 10 pages to 1 and turns that guard
  // red on a correct build. Union instead: the composed set first, the
  // article's own terms after it.
  if (slug && category === "stroller") {
    const base = [...STROLLER_BASE_KEYWORDS[lang]];
    base[1] = STROLLER_CORE_KEYWORDS[strollerCoreFamily(slug)][lang];
    const composed = [
      ...base,
      ...strollerClusterIds(slug).flatMap((id) => [...(STROLLER_CLUSTERS[id]?.[lang] || [])]),
    ];
    return articleKeywordSet([...composed, ...articleOwnKeywords(slug, lang)]);
  }

  // Every other family: the article's OWN keywords when the CMS has them.
  //
  // Before this, the only source was the topic axis, and all seven topic
  // blocks (beginner/scenario/best/budget/risk/special/maintenance) contain a
  // balance-bike set. A scooter article inherited "balance bike guide, first
  // balance bike, …" purely because of the directory it sat in: measured on
  // the built output, 72 of 122 article pages published a foreign family's
  // terms, and check:guidekw could not see it at all (it only walked
  // /guides/<family>/ category indexes, and on an article the segment it read
  // as "family" is the TOPIC, which is not in FAMILY_KEYWORD, so every page
  // was skipped).
  const own = articleOwnKeywords(slug, lang);
  if (own.length) {
    // The family default is appended rather than dropped: an article's own
    // list is a long tail, and a page still needs to say what it is about in
    // the broadest sense. CATEGORY_TDK_MAP is the one table that already holds
    // a clean set per category; it is keyed by CMS id, not by the generated
    // taxonomy value, so the two vocabularies are bridged explicitly below.
    return articleKeywordSet([...own, ...categoryFamilyKeywords(category, lang)]);
  }

  const topic = normalizeGuidesTopicId(topicSegment);
  const page = GUIDES_TOPIC_PAGES[topic as GuidesTopicPageId];

  // Last resort: an article whose CMS record has no keyword list of its own
  // (2 of 117 at the time of writing). Falling through to the TOPIC set here
  // would put the balance-bike block back on a scooter or electric-car page,
  // which is the defect this whole branch exists to remove — so the family
  // default wins, and the topic set is used only when the family has no entry
  // either.
  const familyDefault = categoryFamilyKeywords(category, lang);
  if (familyDefault.length) return articleKeywordSet(familyDefault);

  return page ? [...page.keywords[lang]] : [...GUIDES_TOPIC_PAGES.beginner.keywords[lang]];
}

/**
 * Dedupe, then fit the whole tag inside SEO_TDK_LIMITS.keywordText.
 *
 * The union above can produce a longer list than either column was sized for:
 * the stroller composition plus a per-article long tail reached 313 characters
 * on 8 pages. Every consumer just joins with ", " and writes it out, so the
 * limit has to be applied HERE — normalizing at one call site would leave the
 * other renderer publishing the overlong tag, which is the two-renderer drift
 * this module exists to prevent.
 *
 * Order is preserved, so the most specific terms are the ones that survive.
 */
function articleKeywordSet(list: readonly string[]): string[] {
  return fitKeywordsToLimit(uniqueKeywords(list), SEO_TDK_LIMITS.keywordText);
}

/** The article's own CMS keyword list for one language, if it has one. */
function articleOwnKeywords(slug: string, lang: KeywordLang): readonly string[] {
  if (!slug) return [];
  const entry = GUIDE_SLUG_KEYWORDS[slug];
  return entry?.[lang] || [];
}

/**
 * Bridge the generated taxonomy vocabulary to CATEGORY_TDK_MAP's CMS ids.
 *
 * The two lists are not the same list and that is the trap the older
 * check-guide-keywords comment records: `guideArticleCategories.generated.ts`
 * is keyed by the CMS *taxonomy* value (balance / bicycle / scooter /
 * electric_car / stroller) while CATEGORY_TDK_MAP is keyed by CMS *category id*
 * (balance_bike / kids_bikes / kids_scooters / electric_vehicles / stroller).
 * Looking one up with the other silently finds nothing, which reads exactly
 * like "this page has no default" — so the mapping is explicit and total, and
 * an unmapped value is a build-time omission rather than a silent miss.
 */
const TAXONOMY_TO_TDK_KEY: Record<string, string> = {
  balance: "balance_bike",
  bicycle: "kids_bikes",
  scooter: "kids_scooters",
  electric_car: "electric_vehicles",
  stroller: "stroller",
};

function categoryFamilyKeywords(category: string | undefined, lang: KeywordLang): readonly string[] {
  if (!category) return [];
  const tdkKey = TAXONOMY_TO_TDK_KEY[category];
  if (!tdkKey) return [];
  const list = CATEGORY_TDK_MAP[tdkKey]?.[lang]?.keywords || [];
  // Some zh lists in CATEGORY_TDK_MAP still carry "BalanceBikeToddler" as a
  // keyword — a brand token inside a Chinese keyword list, and the launch brand
  // at that. check:zh-english does not look at meta keywords, so nothing caught
  // it there; but appending those lists to articles would SPREAD it to pages
  // that were clean, so the family default drops it here.
  //
  // A brand is not a keyword: the title's brand suffix already carries it, and
  // a keyword tag is read as "what this page is about", not "who published it".
  const LEGACY_BRAND_TOKEN = "balancebiketoddler";
  return list.filter((kw) => String(kw).trim().toLowerCase() !== LEGACY_BRAND_TOKEN);
}

/** Order-preserving dedupe, case-insensitive. */
function uniqueKeywords(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const key = String(item || "").trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(String(item).trim());
  }
  return out;
}

/**
 * Keyword set for the guides CATEGORY axis: /guides/<category>/ and
 * /guides/<category>/<topic>/.
 *
 * These two shapes shipped on 2026-11-24 with no resolver branch, and because
 * they are structurally identical to the pre-existing article shapes they did
 * not fall through to the unknown-route fallback — they resolved as ARTICLES:
 *
 *   /guides/stroller/budget/   matched ^/guides/([^/]+)/([^/]+)/?$  with
 *                              topicSegment="stroller", slug="budget"
 *   /guides/stroller/          matched ^/guides/([^/]+)/?$           with
 *                              topic="stroller"
 *
 * Neither segment is a topic id, so both took the `GUIDES_TOPIC_PAGES.beginner`
 * tail — every one of the 7 composite pages published the balance-bike beginner
 * set ("balance bike guide, first balance bike, …"), which is precisely the
 * 21/21 cross-family mismatch that started the 2026-11-23 review. Caught on the
 * live site after deploy; the build guards only assert that a keyword term
 * appears, not that it belongs to the right product family.
 *
 * The set is composed from the same label maps the pages render, so a category
 * or topic rename cannot leave the keywords behind.
 */
export function guidesCategoryAxisKeywords(
  category: string,
  lang: KeywordLang,
  topic?: string,
): string[] {
  const categoryLabel = GUIDE_CATEGORY_LABELS[category as GuideCategoryId]?.[lang];
  if (!categoryLabel) return [...GUIDES_TOPIC_PAGES.beginner.keywords[lang]];
  const lower = String(categoryLabel).toLowerCase();
  // The tail phrases are LANGUAGE-SPECIFIC, not templated. Concatenating the
  // localised product name with an English tail produced "婴儿推车 guides" and
  // "婴儿推车 buying guide" — half-English keyword tags on a Chinese page, which
  // is both useless and the kind of thing a manual review reads as machine
  // output. Chinese gets Chinese tails; there is no natural-language suffix
  // that works for both.
  const tails = lang === "zh"
    ? ["指南", "选购指南", "怎么选"]
    : ["guides", "buying guide", "how to choose"];
  const terms = new Set<string>(tails.map((tail) => `${lower} ${tail}`));
  // Chinese does not put a space between the product and the qualifier, so the
  // topic variant is joined without one.
  const join = (a: string, b: string) => (lang === "zh" ? `${a}${b}` : `${a} ${b}`);
  const topicLabel = topic ? GUIDE_TOPIC_LABELS[topic as GuideTopicId]?.[lang] : null;
  if (topicLabel) {
    // Lower-case the label: these are tile faces ("Budget Guide"), but inside a
    // keyword phrase mid-sentence they read as a title ("baby stroller Budget
    // Guide"). Chinese has no case, so this is a no-op there.
    terms.add(join(lower, String(topicLabel).toLowerCase()));
    const plain = GUIDE_TOPIC_PLAIN_LABELS[topic as GuideTopicId]?.[lang];
    if (plain) terms.add(join(lower, String(plain).toLowerCase()));
  }
  // Keep the family word first so the tag opens with the product, and drop any
  // empty term a missing label would otherwise produce ("stroller ").
  return [...terms].map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/**
 * Asset routes are keyed without a trailing slash. They are not all one shape:
 * six are directory indexes ("/balance-bike-weight/") but the recall record
 * became a file route when it moved under /guides/risk/ (2026-10-22), and a
 * lookup done with the raw path missed it — the record fell through to the
 * /guides/<topic>/<slug> branch and published the risk topic's keywords in the
 * static HTML while the hydrated SPA published its own. Keying both sides the
 * same way keeps that from depending on how a route happens to be written.
 */
const assetKey = (path: string): string => `/${String(path || "").replace(/^\/+|\/+$/g, "")}`;

/** /auth is a noindex functional route (login/register), not a content page.
 *  It still needs a non-empty keywords meta, but publishing the home fallback
 *  block there dilutes the homepage terms and trips the unknown-route check. */
const AUTH_KEYWORDS: readonly string[] = [
  "sign in",
  "member login",
  "account registration",
  "parent account",
  "login help",
];

/** The 20 editorial category hubs take their keywords verbatim from
 *  CategoryGuide.keywords. The prerender passes those through page.keywords, so
 *  this resolver must return the same set — otherwise every hub falls through
 *  to the home block and check:spakeywords reports all 20 as mismatched. */
const CATEGORY_GUIDE_KEYWORDS_BY_PATH: Record<string, readonly string[]> = Object.fromEntries(
  CATEGORY_GUIDE_LIST.map((guide) => [assetKey(guide.route), guide.keywords]),
);

const ASSET_SEO_BY_PATH: Record<string, { en: { keywords: readonly string[] }; zh: { keywords: readonly string[] } }> = {
  [assetKey(SIZING_PATH)]: sizingSeo,
  [assetKey(KIDS_SIZING_PATH)]: kidsBikeSizingSeo,
  [assetKey(AGE_PATH)]: ageSeo,
  [assetKey(KIDS_AGE_PATH)]: kidsAgeSeo,
  [assetKey(KIDS_PRICE_PATH)]: kidsPriceSeo,
  [assetKey(STABILITY_PATH)]: stabilitySeo,
  [assetKey(BUDGET_PATH)]: budgetSeo,
  [assetKey(WEIGHT_PATH)]: weightSeo,
  [assetKey(SAFETY_PATH)]: safetySeo,
  [assetKey(KIDS_SAFETY_PATH)]: kidsSafetySeo,
  [assetKey(KIDS_WEIGHT_PATH)]: kidsWeightSeo,
  [assetKey(KIDS_STABILITY_PATH)]: kidsStabilitySeo,
  [assetKey(KIDS_BUYER_FEEDBACK_PATH)]: kidsBuyerFeedbackSeo,
  [assetKey(KIDS_RECALLS_PATH)]: kidsRecallsSeo,
  [assetKey(BUYER_FEEDBACK_PATH)]: buyerFeedbackSeo,
  [assetKey(RECALL_SAFETY_PATH)]: recallSeo,
  // assetKey() strips trailing slashes; KIDS_SCOOTER_SEO_BY_PATH is keyed by the
  // exported PATH constants, which carry one. Re-key rather than spreading raw,
  // or every scooter route falls through to the home-keyword fallback.
  ...Object.fromEntries(
    Object.entries(KIDS_SCOOTER_SEO_BY_PATH).map(([p, seo]) => [assetKey(p), seo]),
  ),
  // Same trailing-slash normalisation for the ride-on cluster.
  ...Object.fromEntries(
    Object.entries(KIDS_RIDE_ON_SEO_BY_PATH).map(([p, seo]) => [assetKey(p), seo]),
  ),
  // Same trailing-slash normalisation for the kids-tricycle cluster.
  ...Object.fromEntries(
    Object.entries(KIDS_TRICYCLE_SEO_BY_PATH).map(([p, seo]) => [assetKey(p), seo]),
  ),
  // Same trailing-slash normalisation for the kids-stroller cluster.
  ...Object.fromEntries(
    Object.entries(KIDS_STROLLER_SEO_BY_PATH).map(([p, seo]) => [assetKey(p), seo]),
  ),
};

function defaultKeywords(seoKey: string, lang: KeywordLang): string[] {
  const block = DEFAULT_SEO_CONFIGS[seoKey]?.[lang] || DEFAULT_SEO_CONFIGS.home[lang];
  return block.keywords;
}

/**
 * Keywords a prerendered static page (or the hydrated SPA) should publish for a
 * route. Used by both scripts/prerender-pages.ts and scripts/check-spa-keywords.ts.
 */
export function resolveRouteKeywords(
  routePath: string,
  lang: KeywordLang,
  categoryId?: string,
): string[] {
  const raw = `/${String(routePath || "").replace(/^\/+|\/+$/g, "")}/`;
  // The /zh edition of a route resolves to the same keyword set as its
  // English counterpart — the language is a separate argument, not a different
  // page type. Without this the /zh routes fell through to the home block.
  const clean = raw.startsWith("/zh/") ? raw.slice(3) : raw;

  // /auth: a noindex functional route, not content. It still needs a non-empty
  // keywords meta, but must never publish the home fallback block.
  if (assetKey(clean) === "/auth") return [...AUTH_KEYWORDS];

  // Asset pages.
  const asset = ASSET_SEO_BY_PATH[assetKey(routePath)];
  if (asset) return [...asset[lang].keywords];

  // The 20 category guide hubs (pillar / cluster / comparison). Their static
  // HTML uses CategoryGuide.keywords verbatim (page.keywords wins in the
  // prerender); mirror that here so the SPA-side expectation and the delivered
  // meta tag cannot diverge.
  const guideHub = CATEGORY_GUIDE_KEYWORDS_BY_PATH[assetKey(clean)];
  if (guideHub) return [...guideHub];

  // Transparency pages.
  const transparencyPage = getTransparencyPageByPath(clean);
  if (transparencyPage) return transparencyPage[lang].seo?.keywords || [];

  // Category hubs: /products/<slug>/.
  const productsMatch = /^\/products\/([^/]+)\/?$/.exec(clean);
  if (productsMatch) {
    const slug = productsMatch[1];
    const catId = categoryId || SLUG_TO_CATEGORY_ID[slug];
    if (catId && CATEGORY_TDK_MAP[catId]) return CATEGORY_TDK_MAP[catId][lang].keywords;
    return defaultKeywords("products", lang);
  }

  // Review detail pages: /reviews/<type>/<id>. Return ONLY the family-neutral
  // set — do not inherit defaultKeywords("reviews"), whose stroller/dirt-bike
  // terms belong to the /reviews hub and mislabel detail pages about bikes,
  // scooters, car seats, wagons and ride-ons (found 2026-12-14).
  const reviewDetailMatch = /^\/reviews\/(single|compare|value|ranking|safety)\/[^/]+\/?$/.exec(clean);
  if (reviewDetailMatch) {
    return [...REVIEW_DETAIL_KEYWORDS[lang]];
  }

  // Guides CATEGORY axis, two shapes, resolved BEFORE the topic/article branches
  // below. Order is the whole fix: /guides/<category-slug>/ matches the topic
  // regex and /guides/<category-slug>/<topic>/ matches the article regex, so
  // checking them afterwards is unreachable. The guards inside the checks are
  // what make the earlier position safe — a segment is only claimed when it IS
  // a category route slug, so /guides/beginner (a topic) and
  // /guides/beginner/<slug> (an article) fall through untouched.
  //
  // The captured segment is a URL slug, so it goes through
  // guideCategoryIdFromRouteSlug() before reaching guidesCategoryAxisKeywords(),
  // which speaks the CMS id vocabulary. Skipping that hop would have made every
  // renamed category silently drop to the home-keyword fallback.
  const guidesCategoryMatch = /^\/guides\/([^/]+)\/?$/.exec(clean);
  const guidesCategoryMatchId = guidesCategoryMatch
    ? guideCategoryIdFromRouteSlug(guidesCategoryMatch[1])
    : null;
  if (guidesCategoryMatchId) {
    return guidesCategoryAxisKeywords(guidesCategoryMatchId, lang);
  }
  const guidesCompositeMatch = /^\/guides\/([^/]+)\/([^/]+)\/?$/.exec(clean);
  const guidesCompositeMatchId = guidesCompositeMatch
    ? guideCategoryIdFromRouteSlug(guidesCompositeMatch[1])
    : null;
  if (
    guidesCompositeMatchId &&
    guidesCompositeMatch &&
    isGuideTopicId(guidesCompositeMatch[2])
  ) {
    return guidesCategoryAxisKeywords(guidesCompositeMatchId, lang, guidesCompositeMatch[2]);
  }

  // Guides topic pages: /guides/<topic>. Without this branch every topic
  // index silently published the home keywords (the unknown-route fallback) —
  // /guides/beginner included. Values come from GUIDES_TOPIC_PAGES, the same
  // module the prerender builds the filter pages from.
  const guidesTopicMatch = /^\/guides\/([^/]+)\/?$/.exec(clean);
  if (guidesTopicMatch) {
    const topic = guidesTopicMatch[1] as GuidesTopicPageId;
    const page = GUIDES_TOPIC_PAGES[topic];
    if (page) return [...page.keywords[lang]];
  }

  // Guides article detail pages: /guides/<topic>/<slug>. Same unknown-route
  // fallback bug as the topic indexes had: every CMS article published the
  // home keyword block — retired-category words ("jogging stroller", "kids
  // electric cars") included — until this branch landed. Articles inherit
  // their topic's set; the topic segment is normalised the same way
  // GuidesSection normalises the CMS taxonomy value.
  const guidesArticleMatch = /^\/guides\/([^/]+)\/([^/]+)\/?$/.exec(clean);
  if (guidesArticleMatch) {
    return guidesArticleKeywords(guidesArticleMatch[1], lang, guidesArticleMatch[2]);
  }

  // News channel pages and article detail pages: /news/<channel>[/<slug>].
  // The same fallback bug — both shapes published the home block. Channels
  // resolve through the shared alias map so an aliased URL segment and the
  // SPA's canonical activeNewsCategory land on the same set.
  const newsChannelMatch = /^\/news\/([^/]+)(?:\/[^/]+)?\/?$/.exec(clean);
  if (newsChannelMatch) {
    return newsChannelKeywords(newsChannelMatch[1], lang);
  }

  // Review type hubs: /reviews/<type>. Mirrors what the SPA adds on hydration
  // (App.tsx): the reviews-hub set plus the type's own keywords. Without this
  // branch the prerender published the home block while hydration published
  // something else entirely.
  const reviewTypeMatch = /^\/reviews\/(single|compare|value|ranking|safety)\/?$/.exec(clean);
  if (reviewTypeMatch) {
    return Array.from(new Set([...defaultKeywords("reviews", lang), ...getReviewSeoKeywords(reviewTypeMatch[1], lang)]));
  }

  // Generic index routes. `clean` carries a trailing slash (e.g. "/reviews/"),
  // so strip it before the lookup — otherwise every generic route silently
  // falls through to the home fallback and publishes the home keywords.
  const indexMap: Record<string, string> = {
    "/": "home",
    "/products": "products",
    "/reviews": "reviews",
    "/guides": "guides",
    "/news": "news",
    "/about": "about",
  };
  const normKey = clean.replace(/\/+$/, "") || "/";
  if (indexMap[normKey]) return defaultKeywords(indexMap[normKey], lang);

  // Unknown route — fall back to home so the prerender at least emits something.
  return defaultKeywords("home", lang);
}

/** Convenience: join keywords the way the meta tag is written. */
export function keywordsToMetaContent(keywords: string[]): string {
  return keywords.join(", ");
}

export { TRANSPARENCY_PAGES };
