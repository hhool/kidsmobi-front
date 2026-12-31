/**
 * Guides category axis (/guides/<category>[/<topic>]) — single source of truth.
 *
 * The guide library has always been filterable on TWO axes, but only the topic
 * axis had a URL: /guides/<topic>/ has shipped since R46 while the category
 * filter (the wizard chips and the library's own category tiles) only ever
 * mutated React state. Clicking a chip changed the visible list but left the
 * address bar on /guides, so a refresh lost the view, a share could not
 * reproduce it, and no crawler could see the filtered document.
 *
 * This module gives the category axis real addresses:
 *
 *   /guides/<category>/             category-narrowed library
 *   /guides/<category>/<topic>/     both axes at once
 *   + the /zh prefix for the Chinese edition
 *
 * ROUTING SAFETY — the two segment vocabularies are disjoint on purpose.
 * /guides/<a>/<b> was already occupied by article detail URLs
 * (/guides/<topic>/<slug>). No topic id is also a category id, so the first
 * segment decides the route family with no ambiguity:
 *
 *   first segment in TOPIC ids    -> article detail (existing behaviour)
 *   first segment in CATEGORY ids -> category or composite channel (new)
 *
 * Keep CATEGORY_IDS exactly equal to the CMS taxonomy.productCategory values
 * the guide records actually carry. Two vocabularies coexist in this codebase
 * (guides use the short ids below, the product layer uses balance_bike /
 * kids_bikes / ...), and comparing them directly once made every chip except
 * stroller match zero guides — see PRODUCT_CATEGORY_LABELS in
 * GuidesSection.tsx. Everything in this file speaks the GUIDE vocabulary.
 *
 * Consumers:
 *   - src/App.tsx                    (route parsing, click navigation)
 *   - src/components/GuidesSection.tsx (chip + tile hrefs)
 *   - scripts/prerender-pages.ts     (static pages, sitemap)
 *   - scripts/check-guides-composite.mjs (guard)
 */

import { GUIDES_TOPIC_PAGE_IDS, type GuidesTopicPageId } from "./guidesTopicPages";

/**
 * The topic ids a URL may carry. SEVEN, not six.
 *
 * `GUIDES_TOPIC_PAGE_IDS` (six) answers a different question — "which topic
 * CHANNEL pages get built at /guides/<topic>" — and `best` is deliberately not
 * one of them: the best-of articles are a commercial cluster with no channel
 * index, so `guideChannelPageId()` returns null for it and the breadcrumbs skip
 * it. Reusing that list as the routing vocabulary was therefore wrong in a way
 * nobody saw until the category axis arrived: `best` holds 11 of the 68 live
 * guides, and /guides/stroller/best/ parsed as "category stroller + article slug
 * best" instead of "category stroller + topic best", landing on the soft-404
 * branch. The CMS taxonomy is the authority for what a topic id is; the channel
 * list is the authority for which ones have an index page.
 */
export const GUIDE_TOPIC_IDS = [
  "beginner",
  "scenario",
  "budget",
  "risk",
  "special",
  "maintenance",
  "best",
] as const;

export type GuideTopicId = (typeof GUIDE_TOPIC_IDS)[number];

/**
 * Tile labels (the button faces in the guide library).
 *
 * These are UI nouns, not sentence fragments: "Beginner Entry" reads fine on a
 * chip and wrong in prose ("guides on beginner entry"). Anything that composes
 * a sentence uses GUIDE_TOPIC_PLAIN_LABELS below instead.
 */
export const GUIDE_TOPIC_LABELS: Record<GuideTopicId, { en: string; zh: string }> = {
  beginner: { en: "Beginner Entry", zh: "新手入门" },
  scenario: { en: "Scenario Guide", zh: "场景指南" },
  budget: { en: "Budget Guide", zh: "预算指南" },
  risk: { en: "Risk ID Guide", zh: "风险甄别" },
  special: { en: "Category Special", zh: "品类专项" },
  maintenance: { en: "Maintenance", zh: "养护清单" },
  best: { en: "2026 Best Picks", zh: "年度精选" },
};

/**
 * The same seven topics as sentence-ready phrases (lowercase, no UI chrome).
 *
 * Used wherever a label is dropped into a sentence: page headings, meta
 * descriptions, intros. Kept beside the tile labels so a topic can never be
 * added to one list and forgotten in the other — TypeScript's Record ensures
 * both stay complete.
 */
export const GUIDE_TOPIC_PLAIN_LABELS: Record<GuideTopicId, { en: string; zh: string }> = {
  beginner: { en: "first-time buying", zh: "新手入门" },
  scenario: { en: "picking for a real scenario", zh: "场景化选购" },
  budget: { en: "buying on a budget", zh: "预算选购" },
  risk: { en: "safety and recall risk", zh: "安全与风险" },
  special: { en: "unusual sizes and niche needs", zh: "特殊尺寸与细分需求" },
  maintenance: { en: "care and maintenance", zh: "养护与维护" },
  best: { en: "the current best picks", zh: "当下的精选榜单" },
};

/**
 * Single-word topic nouns, for composing a heading or <title>.
 *
 * The tile labels above are already phrases ("Scenario Guide", "Risk ID
 * Guide"), so using them as a modifier produced "Baby Stroller Scenario Guide
 * Guides". A title needs the bare noun: this list supplies it, and the page
 * builders append "Guides"/"指南" exactly once.
 */
export const GUIDE_TOPIC_NOUN: Record<GuideTopicId, { en: string; zh: string }> = {
  beginner: { en: "Beginner", zh: "新手入门" },
  scenario: { en: "Scenario", zh: "场景" },
  budget: { en: "Budget", zh: "预算" },
  risk: { en: "Safety & Risk", zh: "安全与风险" },
  special: { en: "Special-Fit", zh: "专项" },
  maintenance: { en: "Maintenance", zh: "养护" },
  best: { en: "Best Picks", zh: "年度精选" },
};

/** Guide-side category ids. Mirrors CMS taxonomy.productCategory verbatim. */
export const GUIDE_CATEGORY_IDS = ["stroller", "balance", "bicycle", "scooter", "electric_car"] as const;

export type GuideCategoryId = (typeof GUIDE_CATEGORY_IDS)[number];

/**
 * The public URL segment for each category id.
 *
 * TWO VOCABULARIES, ONE ID SPACE. The ids above are the CMS's, and they stay
 * exactly as stored: `taxonomy.productCategory` is what every guide record
 * carries, and changing it would mean rewriting 96 live rows to rename
 * something a reader never sees. The URL is a different question — it is the
 * one place a stranger reads the name of the category — so it gets its own
 * words.
 *
 * The old URL segments WERE the ids (`/guides/bicycle/`, `/guides/electric_car/`)
 * which read as a database column: an underscore in an address bar, and
 * `bicycle` when the site, the page title and the product hub all say "Kids
 * Bike". These segments match the product hub slugs and the labels the wizard
 * chips already show, so a reader who clicks "Kids Bike" and a reader who types
 * a URL now see the same words.
 *
 * NOT derived mechanically from GUIDE_CATEGORY_LABELS: a label is prose
 * ("Baby Stroller", "Electric Car") and a slug is an address. `stroller` stays
 * bare because /guides/stroller/ was already the shortest correct form and
 * changing it would 301 a URL for no gain — the four renamed are the four whose
 * ids were not English the reader could recognise.
 */
export const GUIDE_CATEGORY_ROUTE_SLUGS: Record<GuideCategoryId, string> = {
  stroller: "stroller",
  balance: "balance-bike",
  bicycle: "kids-bikes",
  scooter: "kids-scooter",
  electric_car: "kids-electric-car",
};

/** URL slug -> category id, for parsing a path segment. */
const ROUTE_SLUG_TO_CATEGORY: ReadonlyMap<string, GuideCategoryId> = new Map(
  (Object.entries(GUIDE_CATEGORY_ROUTE_SLUGS) as Array<[GuideCategoryId, string]>).map(
    ([id, slug]) => [slug, id],
  ),
);

/**
 * Previous URL segments, kept only so they can be recognised and 301'd.
 *
 * These are the ids-as-slugs shapes that shipped 2026-11-24 and lived for one
 * day. They are NOT accepted as routes (a page must have exactly one address);
 * they are listed here so the redirect generators on both sides read them from
 * the same place as the current values, and so nobody has to guess later which
 * segments were ever real.
 */
export const LEGACY_GUIDE_CATEGORY_ROUTE_SLUGS: ReadonlyArray<readonly [string, string]> = [
  ["balance", "balance-bike"],
  ["bicycle", "kids-bikes"],
  ["scooter", "kids-scooter"],
  ["electric_car", "kids-electric-car"],
];

/** The URL segment for a category id. */
export function guideCategoryRouteSlug(category: GuideCategoryId): string {
  return GUIDE_CATEGORY_ROUTE_SLUGS[category];
}

/** Category id for a URL segment, or null when the segment is not a category. */
export function guideCategoryIdFromRouteSlug(value: unknown): GuideCategoryId | null {
  return ROUTE_SLUG_TO_CATEGORY.get(String(value || "").trim().toLowerCase()) || null;
}

export const GUIDE_CATEGORY_LABELS: Record<GuideCategoryId, { en: string; zh: string }> = {
  stroller: { en: "Baby Stroller", zh: "婴儿推车" },
  balance: { en: "Balance Bike", zh: "滑步平衡车" },
  bicycle: { en: "Kids Bike", zh: "儿童自行车" },
  scooter: { en: "Kids Scooter", zh: "儿童滑板车" },
  electric_car: { en: "Electric Car", zh: "儿童电动车" },
};

const CATEGORY_ID_SET: ReadonlySet<string> = new Set(GUIDE_CATEGORY_IDS);
const TOPIC_ID_SET: ReadonlySet<string> = new Set<string>(GUIDE_TOPIC_IDS);

/**
 * Minimum published articles for a composite page to be indexable.
 *
 * A composite page lists the intersection of one category and one topic, and
 * the live library is very uneven. As of the 2026-12-31 snapshot (117
 * published guides) the 35 combinations look like this: stroller 3/9/3/3/3/3/5,
 * balance 6/4/3/3/3/3/3, and bicycle / scooter / electric_car are seven 3s
 * each. 31 of the 35 combinations hold exactly three articles whose pages
 * render ~250-300 words of body copy — too thin to rank, and publishing all of
 * them as indexable URLs would add 31 thin pages to a site whose stroller
 * guides are still only ~20% indexed (GSC, 2026-11-24), spending crawl budget
 * on documents that cannot compete with the pages that do have depth.
 *
 * Below the threshold the page still EXISTS and still renders its articles —
 * the address is shareable and the back button works — but it keeps a
 * SELF-canonical and carries robots noindex,follow, so it never joins the
 * index while its article links stay followable. (An earlier shape pointed the
 * canonical at the parent topic page; Google's guidance is that noindex plus a
 * canonical to a different URL sends contradictory signals, and it also broke
 * SPA hydration — see the comment on the composite loop in
 * scripts/prerender-pages.ts.)
 *
 * Promote a combination by adding articles; the flag is derived at build time
 * from the live record counts, never hand-maintained. Raised from 3 to 4 after
 * the 2026-12-31 audit flagged the 35 indexable thin composite pages (M2);
 * at 4 only four combinations remain indexable (stroller x scenario 9,
 * balance x beginner 6, stroller x best 5, balance x scenario 4).
 */
export const COMPOSITE_INDEX_THRESHOLD = 4;

/** True when the string is one of the guide category ids. */
export function isGuideCategoryId(value: unknown): value is GuideCategoryId {
  return CATEGORY_ID_SET.has(String(value || "").trim().toLowerCase());
}

/** True when the string is one of the guides topic ids (all seven). */
export function isGuideTopicId(value: unknown): value is GuideTopicId {
  return TOPIC_ID_SET.has(String(value || "").trim().toLowerCase());
}

/**
 * @deprecated Kept for existing call sites. Prefer isGuideTopicId(), which is
 * the routing question ("can this segment be a topic?"). This one is also true
 * for `best`, so it no longer means "has a channel page" — use
 * guideChannelPageId() in the prerender for that.
 */
export function isGuidesTopicId(value: unknown): value is GuideTopicId {
  return isGuideTopicId(value);
}

export interface GuidesRouteMatch {
  /** Category segment when the route carries one, else "". */
  category: GuideCategoryId | "";
  /** Topic segment when the route carries one, else "". */
  topic: GuideTopicId | "";
  /** Article slug on a detail route, else "". */
  articleSlug: string;
}

/**
 * Classify /guides/<a>/<b>/... segments.
 *
 * Returns null when the segments are not a guides channel at all (the caller
 * keeps its own article/detail fallbacks). A first segment that is neither a
 * topic nor a category is left to the caller: it is an article id written
 * without its topic (the legacy /guides/<slug> form), which the SPA resolves
 * by lookup.
 *
 * TOPIC BEFORE CATEGORY in both positions. The two vocabularies are disjoint
 * (no string is both), so order does not decide the outcome — but `best` is a
 * topic that has NO channel page, and it must still be recognised as a topic
 * here, otherwise /guides/stroller/best/ decodes as category + article slug and
 * every best-of article loses its composite listing. Routing vocabulary and
 * channel-page vocabulary are two different questions; see GUIDE_TOPIC_IDS.
 *
 * The category segment is matched against the PUBLIC slug vocabulary
 * (GUIDE_CATEGORY_ROUTE_SLUGS), not the CMS ids. Those two vocabularies are
 * also disjoint today — no slug equals another category's id — so a request for
 * the retired id form (/guides/bicycle/) does not silently resolve here; it
 * falls through to the legacy-article branch and surfaces as a soft 404, which
 * is the honest answer for an address that has moved.
 */
export function matchGuidesChannelRoute(segments: string[]): GuidesRouteMatch | null {
  const [first = "", second = "", third = ""] = segments;

  // /guides — no axis selected.
  if (!first) return { category: "", topic: "", articleSlug: "" };

  // /guides/<topic> — topic channel (existing).
  if (isGuideTopicId(first)) {
    return { category: "", topic: first, articleSlug: second || third || "" };
  }

  // /guides/<category> — category channel.
  const firstCategory = guideCategoryIdFromRouteSlug(first);
  if (firstCategory) {
    const category = firstCategory;
    if (!second) return { category, topic: "", articleSlug: "" };
    // /guides/<category>/<topic> — composite channel.
    if (isGuideTopicId(second)) {
      return { category, topic: second, articleSlug: third || "" };
    }
    // /guides/<category>/<slug> is NOT a route family: category channels have
    // no article layer (articles live under their topic). Treat the second
    // segment as an article slug so the miss surfaces as a soft 404 instead of
    // silently rendering the category list.
    return { category, topic: "", articleSlug: second };
  }

  // /guides/<slug> — legacy article id without a topic segment.
  return { category: "", topic: "", articleSlug: first };
}

/** "/guides/<category-slug>/" for an English route. */
export function guidesCategoryPath(category: GuideCategoryId | ""): string {
  return category ? `/guides/${guideCategoryRouteSlug(category)}/` : "/guides";
}

/**
 * "/guides/<category-slug>/<topic>/" for an English route. Falls back to
 * whichever single axis is set so callers can use one builder for all three
 * shapes.
 */
export function guidesCompositePath(
  category: GuideCategoryId | "",
  topic: GuideTopicId | "",
): string {
  if (category && topic) return `/guides/${guideCategoryRouteSlug(category)}/${topic}/`;
  if (category) return `/guides/${guideCategoryRouteSlug(category)}/`;
  if (topic) return `/guides/${topic}/`;
  return "/guides";
}

/**
 * The URL a click should push for the current pair of filters.
 *
 * `topic` is only meaningful together with a category: a bare topic already
 * has its own channel page, so /guides/<topic>/ is the canonical shape there.
 */
export function guidesFilterPath(
  category: GuideCategoryId | "",
  topic: GuideTopicId | "",
): string {
  return guidesCompositePath(category, topic);
}

/** Both axes set — the only shape that is a "composite" channel. */
export function isCompositeChannel(category: string, topic: string): boolean {
  return Boolean(category && topic);
}

/**
 * Whether a topic has its own channel page at /guides/<topic>.
 *
 * Six of the seven do. `best` does not — the best-of articles are a commercial
 * cluster with no index page, and no Chinese topic page is built at all — so a
 * composite page whose topic is `best` cannot self-canonicalise to a parent
 * topic page that exists. It canonicalises to /guides instead (the library
 * index, which lists every article). Keep this the single test for "does the
 * parent exist", so the prerender's canonical choice cannot drift from the
 * channel-page build.
 */
export function hasTopicChannelPage(topic: string): boolean {
  return (GUIDES_TOPIC_PAGE_IDS as readonly string[]).includes(String(topic || "").trim());
}