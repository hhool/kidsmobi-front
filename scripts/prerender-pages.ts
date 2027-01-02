import { readFile, writeFile, mkdir, rm } from "fs/promises";
import { readFileSync, existsSync } from "fs";
import path from "path";
import type { HubRichMediaBlock } from "../src/lib/cmsD1Service";
import { guideArticles } from "../src/data/guidesData";
import { newsArticles } from "../src/data/newsData";
import { TRANSPARENCY_PAGES } from "../src/data/transparencyPages";
import { credibleReviewCount, MAX_PLAUSIBLE_REVIEW_COUNT } from "../src/lib/reviewSignal";
import { applyResponsiveImagesToHtml, responsiveImageFor, RESPONSIVE_SIZES , replaceLegacyMediaUrls } from "../src/lib/responsiveImages";
import { applyFirstPaintToHtml } from "../src/lib/firstPaint";
import { applyEntityGraphToHtml, SITE_SAME_AS, CONTACT_EMAIL } from "../src/lib/entityGraph";
import { rewriteSiteOrigin } from "./siteOriginRewrite.mjs";
import { languageModifiedStamp } from "./lib/langFreshness.mjs";
import { renderGuideCategoryIndexHtml } from "../src/lib/guideCategoryIndexHtml";
import { renderZhGuideCategoryNavHtml, zhGuideCategoryHref } from "../src/lib/zhGuideCategoryNavHtml";
import { zhCategoryFaqs } from "../src/lib/zhGuideCategoryFaq";
import { HERO_BG_IMAGES } from "../src/lib/heroImages";
import {
  amazonAffiliateUrl,
  resolveAmazonTag,
} from "../src/lib/trackingConfig";
import {
  buildDatasetSchema,
  euSinceYear,
  fillTemplate,
  formatCount,
  formatRecallDate,
  latestTrendRow,
  latestTrendYear,
  LEGACY_RECALL_SAFETY_PATH,
  RECALL_SAFETY_PATH,
  recallDataset,
  recallSeo,
  recallStrings,
  safetyGateDataset,
  topHazard,
} from "../src/data/safetyRecallRecord";
import {
  buildSizingDatasetSchema,
  formatAge,
  formatInches,
  formatPrice,
  formatSteering,
  formatWeight,
  SIZING_PATH,
  sizingDataset,
  sizingSeo,
  sizingStrings,
} from "../src/data/balanceBikeSizing";
import {
  buildKidsBikeSizingDatasetSchema,
  KIDS_SIZING_PATH,
  kidsBikeSizingDataset,
  kidsBikeSizingSeo,
  kidsBikeSizingStrings,
  kidsBikeWheelChart,
  kidsBikeUnplacedCount,
  formatStartAge,
  formatMedianWeight,
  formatPriceRange,
} from "../src/data/kidsBikeSizing";
import {
  SAFETY_PATH,
  safetySeo,
  safetyStrings,
  safetyStandards,
  safetyComparison,
  safetyVerification,
  safetyCaveats,
  safetySource,
  buildSafetyDatasetSchema,
} from "../src/data/balanceBikeSafety";
import {
  WEIGHT_PATH,
  WEIGHT_DATASET,
  buildWeightDatasetSchema,
  categoryLabels,
  frameLabel,
  headlineFacts,
  lbToKg,
  weightCategoryRows,
  weightSeo,
  weightStrings,
} from "../src/data/balanceBikeWeight";
import {
  STABILITY_PATH,
  STABILITY_DATASET,
  buildStabilityDatasetSchema,
  claimRows,
  coverageRows,
  inchLabel,
  isRetiredGuideSlug,
  RETIRED_STABILITY_GUIDE_PATHS,
  stabilitySeo,
  stabilityStrings,
} from "../src/data/balanceBikeStability";
import {
  BUYER_FEEDBACK_PATH,
  REVIEW_DATASET,
  buildBuyerFeedbackDatasetSchema,
  buyerFeedbackSeo,
  buyerFeedbackStrings,
} from "../src/data/balanceBikeBuyerFeedback";
import {
  AGE_DATASET,
  AGE_PATH,
  ageSeo,
  ageSpanLabel,
  ageStrings,
  ageVars,
  bandAt,
  bikesAt,
  buildAgeDatasetSchema,
} from "../src/data/balanceBikeAge";
import {
  KIDS_AGE_DATASET,
  KIDS_AGE_PATH,
  kidsAgeSeo,
  kidsAgeSpanLabel,
  kidsAgeStrings,
  kidsAgeVars,
  kidsBandAt,
  kidsBikesAt,
  buildKidsAgeDatasetSchema,
} from "../src/data/kidsBikeAge";
import {
  KIDS_PRICE_DATASET,
  KIDS_PRICE_PATH,
  kidsBikesInBand,
  kidsPriceAgeSpanLabel,
  kidsPriceBandAt,
  kidsPriceSeo,
  kidsPriceStrings,
  kidsPriceVars,
  buildKidsPriceDatasetSchema,
} from "../src/data/kidsBikePrice";
import {
  KIDS_SAFETY_PATH,
  kidsSafetySeo,
  kidsSafetyStrings,
  kidsSafetyStandards,
  kidsSafetyComparison,
  kidsSafetyVerification,
  kidsSafetyCaveats,
  kidsSafetySource,
  buildKidsBikeSafetyDatasetSchema,
} from "../src/data/kidsBikeSafety";
import {
  KIDS_WEIGHT_PATH,
  KIDS_WEIGHT_DATASET,
  kidsWeightSeo,
  kidsWeightStrings,
  kidsWeightCategoryRows,
  kidsWeightHeadline,
  kidsWeightFrameNote,
  buildKidsBikeWeightDatasetSchema,
} from "../src/data/kidsBikeWeight";
import {
  KIDS_STABILITY_PATH,
  KIDS_STABILITY_DATASET,
  kidsStabilitySeo,
  kidsStabilityStrings,
  kidsStabilityCoverageRows,
  kidsStabilityClaimRows,
  kidsStabilityTrainingRows,
  kidsStabilityTrainingQuote,
  kidsStabilityWheelSpread,
  buildKidsBikeStabilityDatasetSchema,
} from "../src/data/kidsBikeStability";
import {
  KIDS_BUYER_FEEDBACK_PATH,
  KIDS_REVIEW_DATASET,
  kidsBuyerFeedbackSeo,
  kidsBuyerFeedbackStrings,
  buildKidsBuyerFeedbackDatasetSchema,
} from "../src/data/kidsBuyerFeedback";
import {
  KIDS_RECALLS_PATH,
  kidsRecallsSeo,
  kidsRecallsStrings,
  kidsRecallCoverage,
  kidsRecallHazards,
  kidsRecallByYear,
  kidsRecallPeriods,
  kidsRecallSorted,
  kidsRecallTotal,
  kidsRecallFirms,
  kidsRecallBrandLookup,
  kidsRecallBalanceNotices,
  buildKidsRecallsDatasetSchema,
  buildKidsRecallsFaq,
  buildKidsRecallsFaqSchema,
} from "../src/data/kidsBikeRecalls";
import {
  KIDS_SCOOTER_ASSET_PATHS,
  KIDS_SCOOTER_SEO_BY_PATH,
} from "../src/data/kidsScooterSeo";
import { renderKidsScooterPages as renderKidsScooterPageBodies } from "./kidsScooterPages";
import {
  KIDS_RIDE_ON_ASSET_PATHS,
  KIDS_RIDE_ON_SEO_BY_PATH,
} from "../src/data/kidsRideOnSeo";
import { renderKidsRideOnPages as renderKidsRideOnPageBodies } from "./kidsRideOnPages";
import {
  KIDS_TRICYCLE_ASSET_PATHS,
  KIDS_TRICYCLE_SEO_BY_PATH,
} from "../src/data/kidsTricycleSeo";
import { renderKidsTricyclePages as renderKidsTricyclePageBodies } from "./kidsTricyclePages";
import {
  KIDS_STROLLER_ASSET_PATHS,
  KIDS_STROLLER_SEO_BY_PATH,
} from "../src/data/kidsStrollerSeo";
import { renderKidsStrollerPages as renderKidsStrollerPageBodies } from "./kidsStrollerPages";
import { renderCategoryGuidePages as renderCategoryGuidePageBodies } from "./categoryGuidePages";
import { RETIRED_CATEGORY_GUIDE_REDIRECTS } from "../src/data/categoryGuides";
import {
  MERGED_PRODUCTS,
  MERGED_PRODUCT_REVIEW_REDIRECTS,
  isMergedProductId,
  mergedProductFallbackHref,
} from "../src/data/mergedReviewPages";
import { relatedProductsBlockHtml } from "./assetRelatedProducts";
import { BUDGET_PATH, budgetSeo, budgetStrings } from "../src/data/balanceBikeBudget";
import { PRUNED_PRODUCTS } from "../src/data/prunedProducts.generated";
import { PRUNED_VARIANT_PRODUCTS } from "../src/data/prunedVariantProducts.generated";
import { getPageCopy } from "../src/config/pageCopy";
import {
  GUIDES_TOPIC_EXPLORE_LINKS,
  GUIDES_TOPIC_PAGES,
  GUIDES_TOPIC_PAGE_IDS,
  GUIDES_WIZARD_H1,
  type GuidesTopicPageId,
} from "../src/lib/guidesTopicPages";
import {
  COMPOSITE_INDEX_THRESHOLD,
  GUIDE_CATEGORY_IDS,
  GUIDE_CATEGORY_LABELS,
  GUIDE_TOPIC_LABELS,
  guideCategoryRouteSlug,
  GUIDE_TOPIC_IDS,
  GUIDE_TOPIC_NOUN,
  LEGACY_GUIDE_CATEGORY_ROUTE_SLUGS,
  hasTopicChannelPage,
  isCompositeChannel,
  type GuideCategoryId,
  type GuideTopicId,
} from "../src/lib/guidesCategoryTopic";
import {
  buildGuidesCategoryCopy,
  buildGuidesCompositeCopy,
} from "../src/lib/guidesCompositePage";
import {
  DEFAULT_REFERENCE_CLUSTER,
  resolveReferenceCluster,
  clusterCardHref,
  clusterGroupOfHref,
  clusterGroupOfPath,
  CLUSTER_HEADINGS,
  type ReferenceClusterCard,
} from "../src/lib/referenceCluster";
import { shortenCardTitle } from "../src/lib/productSeoText";
import { productDetailUrlSlug, resolveProductDetailCategorySlug } from "../src/lib/productCategoryPaths";
import { matchProductsForText } from "../src/lib/relatedProducts";
import { rankRelatedReviews, type RelatedReviewEntry } from "../src/lib/relatedReviews";
import {
  buildDocumentTitle,
  buildMetaDescription,
  capSeoText,
  capSeoTitle,
  DESCRIPTION_MAX_CHARS,
  SITE_TITLE_SUFFIX,
  TITLE_MAX_CHARS,
} from "../src/lib/documentTitle";
import { sanitizeUnsupportedClaims } from "../src/lib/unsupportedClaims";
import { resolveSectionRouteSeo } from "../src/lib/cmsSectionSeo";
import { cmsSeoTitleOverride, cmsSeoDescriptionOverride } from "../src/lib/seoTitleOverrides";
import { productPageOverride } from "../src/lib/productPageOverrides";
import { buildArticleMetaDescription } from "../src/lib/articleDescription";
import { ZH_HUB_INTRO } from "../src/lib/zhHubCopy";
import { applyBrandSuffix } from "../src/lib/documentTitle";
import type { CMSSettings } from "../src/types";
import { buildProductDetailKeywords, resolveRouteKeywords, CATEGORY_TDK_MAP } from "../src/lib/pageKeywords";
import { buildProductFaqsFromDisplayFields, faqPageSchema, FAQ_MIN_QUESTIONS, type ProductFaq } from "../src/lib/productFaq";
import { buildReviewFaqs, reviewScoreRows, reviewOverallScore as reviewFaqOverallScore, reviewSubjectName } from "../src/lib/reviewFaq";
import {
  buildItemReviewedEditorialReview,
  EDITORIAL_TEAM_NAME,
  resolveReviewReferenceProduct,
} from "../src/lib/reviewProductReference";
import { articleFaqSchema, extractArticleFaq } from "../src/lib/articleFaq";
import { resolveProductRatingValue, resolveProductReviewCount } from "../src/lib/productRating";
import { resolveProductAgeRange } from "../src/lib/productAgeRange";
import { resolveProductBrand } from "../src/lib/productBrand";
import { ABOUT_FAQS, GUIDES_FAQS, NEWS_FAQS, REVIEWS_FAQS, type PageFaq } from "../src/lib/pageFaq";
import { getHubContent, hubClusterGroup, hubReferenceCards } from "../src/lib/productHubContent";
import { hubGuideCards, HUB_GUIDE_HEADINGS } from "../src/lib/hubGuideLinks";
import { relatedZhGuides } from "../src/lib/zhGuideRelated";
import { renderRichContentHtml } from "../src/lib/richContentHtml";
import { renderNewsVisualEnrichmentHtml } from "../src/lib/newsVisualEnrichmentHtml";
import { normalizeListingBullets, isSubstantiveBullet } from "../src/lib/visibleText";
import { ownerReportedCons } from "../src/lib/ownerReportedCons";
import { containsCjk } from "../src/lib/guideTextSanitize";

const distDir = path.resolve("dist");

/**
 * Category navigation blocks for the ten /guides/<topic> and /news/<channel>
 * pages. Generated by scripts/seo/gen-category-links.mjs — that script is the
 * single source of truth (level-1 hub keywords -> already published pages),
 * this table is data only. Re-run the generator after changing hub keywords or
 * 04-build/site-build.json; never hand-edit the generated JSON. The blocks are
 * byte-identical to the read-only simulation at the site root .runs/.
 *
 * Only the delivered crawler HTML gets the block: these channel routes hydrate
 * into a different SPA view, exactly as W4's card payload change did.
 */
const CATEGORY_HUB_BLOCKS: Record<string, string> = JSON.parse(
  readFileSync(
    path.join(process.cwd(), "scripts", "seo", "categoryHubLinks.generated.json"),
    "utf8",
  ),
).blocks as Record<string, string>;

/**
 * 301-stale hrefs that can survive in the generated hub blocks.
 *
 * The generator reads the 442-page build table and cannot know which of those
 * URLs the prerender itself retires with a 301 (merged listings, renamed
 * reviews, withheld catalogue rows). The 2026-12-31 audit found 25 in-body
 * links on 16 pages landing on 301s for that reason. The rewrite map lives
 * beside the generated JSON, is applied by the generator AND here at attach
 * time, so neither a regenerated table nor a stale one can ship a link that
 * depends on a redirect hop. `null` drops the link: the target is a withheld
 * record whose only destination is a category hub, which the nav block
 * already links.
 */
const CATEGORY_HUB_LINK_REWRITES: Record<string, string | null> = (
  JSON.parse(
    readFileSync(
      path.join(process.cwd(), "scripts", "seo", "category-hub-link-rewrites.json"),
      "utf8",
    ),
  ) as { rewrites: Record<string, string | null> }
).rewrites;

function normalizeCategoryHubBlock(block: string): string {
  let out = block;
  for (const [from, to] of Object.entries(CATEGORY_HUB_LINK_REWRITES)) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (to === null) {
      out = out.replace(
        new RegExp(`<li[^>]*><a href="${escaped}"[^>]*>[\\s\\S]*?</a></li>\\n?`, "g"),
        "",
      );
    } else {
      out = out.split(`href="${from}"`).join(`href="${to}"`);
    }
  }
  return out;
}

function attachCategoryHubLinks(html: string, route: string): string {
  if (route.startsWith("/zh/")) return html;
  const block = CATEGORY_HUB_BLOCKS[route];
  if (!block) return html;
  return html.replace(/<footer\b/i, () => `${normalizeCategoryHubBlock(block)}\n      <footer`);
}

/**
 * Plan-B stage 1, limited to what the evidence supports.
 *
 * The 197 product detail pages were assessed for a 197 -> <=40 cut and did not
 * qualify: nearly every record has its own copy (summary, pros/cons, verdict,
 * review mines), the median review count is 1,227 and only 7 products sit under
 * 50 reviews. Clustering put the catalogue at 179 genuinely distinct products.
 * Cutting further would have meant deleting pages that carry real demand, with
 * no Search Console data to say which ones earn traffic.
 *
 * So this set holds ONLY same-product duplicate listings — same category, same
 * brand, >= 55% shingle overlap, corroborated by near-identical review counts
 * (e.g. two JOYSTAR records at 5,165 reviews each). Each is 301'd to the listing
 * that absorbed it, so link equity and readers both land on the surviving page.
 * See scripts/plan_stage1_prune.mjs + doc/stage1-prune-report.json.
 *
 * STAGE 2 (scripts/plan_stage2_variants.mjs + doc/stage2-variant-report.json)
 * retired 5 more: listings of one manufacturer MODEL NUMBER under different
 * colourways (MAMAZING S66 three times, Mompush Lithe V2 / Nexis Carbon twice,
 * Umatoll B402 twice). Their blurbs differ, which is why stage 1 missed them,
 * but the manufacturer's own identifier, weight and dimensions are identical.
 * They caused the last thing this site should publish: two pages needing an
 * Amazon ASIN in the <title> to be told apart. Each still 301s to its survivor.
 */
const PRUNED_PRODUCT_IDS = new Set(
  Object.entries(PRUNED_PRODUCTS.duplicateOf).map(([duplicateId]) => duplicateId.trim().toLowerCase()),
);
const PRUNED_VARIANT_IDS = new Set(
  Object.entries(PRUNED_VARIANT_PRODUCTS.duplicateOf).map(([duplicateId]) => duplicateId.trim().toLowerCase()),
);
const VARIANT_SURVIVORS = PRUNED_VARIANT_PRODUCTS.duplicateOf;
const isPrunedProduct = (id: unknown): boolean => {
  const normalized = String(id || "").trim().toLowerCase();
  return PRUNED_PRODUCT_IDS.has(normalized) || PRUNED_VARIANT_IDS.has(normalized);
};
type RoutePage = {
  route: string;
  title: string;
  description: string;
  body: string;
  image?: string;
  ogType?: "website" | "article";
  jsonLd?: Array<Record<string, unknown>>;
  /** Full <title> override; falls back to `${title} | BalanceBikeToddler`
   *  capped at 65 chars (Semrush title-too-long check). */
  fullTitle?: string;
  /** Keywords-meta override. Set by applyCmsSectionSeo() from the CMS-resolved
   *  section TDK (pages[].seo > settings.seo[alias] > defaultSeo) — the same
   *  chain fullTitle/description already follow — so the static HTML Google
   *  reads and the hydrated SPA publish the identical keyword set. Before
   *  2026-10-22 the section routes resolved keywords from defaultSeo only,
   *  which left /products/ and /reviews/ publishing different keywords after
   *  hydration than in the raw HTML. */
  keywords?: string[];
  /** hreflang alternates (en / zh / x-default) for the /zh edition scheme. */
  alternates?: Array<{ hreflang: string; href: string }>;
  /** Skip the page.title <h1> that renderStaticPage emits (used when the
   *  body has its own single <h1>, so the page keeps exactly one h1). */
  skipTitleH1?: boolean;
  /** English <h1> override when the visible heading must differ from
   *  page.title (page.title still drives <title> and the JSON-LD name).
   *  See GUIDES_WIZARD_H1 in src/lib/guidesTopicPages.ts. */
  h1En?: string;
  /** Visible <h1> for any language; wins over h1En. */
  h1?: string;
  /** Skip the lead description paragraph renderStaticPage puts under the h1.
   *  CMS articles whose body opens with the same sentence were printing it
   *  twice, once as the lead and again as the first paragraph. */
  skipLeadDescription?: boolean;
  /** The published <meta description>, when it is NOT page.description.
   *
   *  page.description is the visible lead paragraph (and the JSON-LD
   *  description). The snippet is a separate thing: the Chinese teasers are
   *  one compressed clause of 35-67 characters, and a snippet that short gets
   *  truncated into a fragment. buildArticleMetaDescription() extends those
   *  with the article's own opening sentences; every other page leaves this
   *  unset and the snippet stays page.description. */
  metaDescription?: string;
  /** Optional canonical path override (used by alias routes that must
   *  consolidate onto the canonical slug-form category URL). */
  canonicalPath?: string;
  /** The product backing a detail page — lets renderDocument compute the
   *  detail-page keywords without re-inferring the category. */
  product?: CmsProductFull;
  /** Emit a <link rel="preload" as="image"> for the LCP hero image in <head>
   *  (Lighthouse lcp-discovery: the hero was discovered only when the parser
   *  reached the <body>, delaying LCP under throttling). */
  preloadImage?: string;
  /** Origins to <link rel="preconnect"> for this page only.
   *
   *  The site-wide preconnects in index.html are copied into every page, so a
   *  per-page one cannot go there: the hero images are served by a third
   *  party and only the homepage shows them. Opening a connection to that
   *  origin on all 442 pages would spend a handshake on pages that never ask
   *  for the image. */
  preconnectOrigins?: string[];
  /** Emit <meta name="robots" content="noindex,nofollow"> and keep the page
   *  out of the sitemap. Used by the /auth route: a login/register entry point
   *  is a working SPA-booting page (so a hard link from the static homepage
   *  opens the auth tab) but must never be indexed. */
  noindex?: boolean;
  /** With noindex, emit `noindex,follow` instead of `noindex,nofollow`.
   *
   *  For a page that must not be INDEXED but whose outbound links are the
   *  point. A composite guides page below the thin-content threshold is exactly
   *  that: it lists one or two real articles and the crawl path to them runs
   *  through it, so a nofollow would orphan the very pages the page exists to
   *  serve. /auth keeps nofollow — its links go nowhere new. */
  noindexFollow?: boolean;
};

type AppAssets = {
  headTags: string;
};

function escapeHtml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const STORE_MEDIA_ORIGIN = "https://store.balancebiketoddler.com";

/**
 * Real profiles the site claims in Organization.sameAs. Kept in ONE place:
 * the same array used to be copy-pasted into six renderers, so a handle
 * correction had to be repeated six times and the X handle drifted (bbtreviews
 * in the SPA vs BalanceBikeToddler in the prerender). Confirmed by the owner
 * 2026-11-03: the X account is https://x.com/bbtreviews. Only add URLs that
 * resolve to a profile — a platform root is worse than no sameAs at all.
 * Guard: npm run check:jsonld.
 *
 * The array itself now lives in src/lib/entityGraph.ts so the SPA and this
 * renderer cannot hold different sets, and `applyEntityGraphToHtml` rewrites
 * every Organization node to that one set on the way out. Anything added here
 * still flows into the templates; the pass is what makes it uniform.
 */
const ENTITY_SAME_AS: string[] = SITE_SAME_AS;

/**
 * Characters that are illegal in a URL path but reach us verbatim in a few CMS
 * media records (e.g. one product stores an already-absolute imageUrl whose
 * directory name still contains literal spaces). Emitting them raw produces an
 * invalid `src` that 404s at the media host — Semrush reports it as a broken
 * external link. Existing %XX escapes are left untouched.
 */
const UNSAFE_URL_CHARS = /[\s<>"{}|\\^`[\]]/g;

function encodeUnsafeUrlChars(raw: string): string {
  return String(raw || "").replace(UNSAFE_URL_CHARS, (ch) => encodeURIComponent(ch));
}

/**
 * Encodes one path segment, preserving any %XX escape it already carries.
 *
 * Plain encodeURIComponent() turns an already-escaped segment into a double
 * escape: "Mompush%20Lithe" becomes "Mompush%2520Lithe", which points at a key
 * that does not exist. The CMS stores most media keys raw (spaces and all) but
 * some records were written back already-encoded, so both shapes reach here.
 * Callers pass these URLs through more than one resolver on the way to the
 * page (card -> page.image -> og:image), so idempotence is required, not
 * merely nice: re-running the resolver must not keep re-escaping.
 */
function encodeUrlSegment(segment: string): string {
  return String(segment || "")
    .split(/(%[0-9a-f]{2})/gi)
    .map((chunk) => (/^%[0-9a-f]{2}$/i.test(chunk) ? chunk : encodeURIComponent(chunk)))
    .join("");
}

/**
 * Drops the bucket-name segment from an ALREADY-ABSOLUTE store media URL.
 *
 * `scrape_store/` in a CMS record is a marker for "this key lives in the media
 * bucket", and the relative-path branch below strips it before rebuilding the
 * URL. The absolute branch used to pass such a URL through untouched, which is
 * the whole bug: 11 guides carry
 *   https://store.balancebiketoddler.com/scrape_store/kids_bikes/.../primary.jpg
 * every one of which 404s, because the bucket serves `kids_bikes/...` and has
 * no `scrape_store/` prefix. The early return only encoded the literal spaces
 * in the directory name, so the URL was "valid" and quietly dead.
 *
 * Deliberately narrow: it rewrites only our own media host. An external URL
 * that happens to contain the string is none of our business, and rewriting it
 * would be the same class of mistake in the other direction.
 */
function dropStoreBucketPrefix(absoluteUrl: string): string {
  const match = /^(https?:\/\/[^/]+)\/scrape_store\/(.+)$/i.exec(absoluteUrl);
  if (!match) return absoluteUrl;
  const [, origin, rest] = match;
  if (!/^https?:\/\/(?:store\.)?balancebiketoddler\.com$/i.test(origin)) return absoluteUrl;
  return `${origin}/${rest}`;
}

/**
 * Resolves CMS media paths ("scrape_store/..." or bare category paths) to
 * absolute URLs on the store media host. Already-absolute URLs pass through
 * (after sanitising any illegal characters and dropping a stray bucket name).
 */
function toAbsoluteMediaUrl(raw: unknown): string {
  const text = String(raw || "").trim().replace(/\\/g, "/");
  if (!text) return "";
  if (/^https?:\/\//i.test(text)) return encodeUnsafeUrlChars(dropStoreBucketPrefix(text));
  const marker = "scrape_store/";
  const markerIndex = text.indexOf(marker);
  const mediaPath = markerIndex >= 0
    ? text.slice(markerIndex + marker.length)
    : text.replace(/^\.\.\/+/, "").replace(/^\/+/, "");
  if (!mediaPath) return "";
  const encodedPath = mediaPath
    .split("/")
    .filter(Boolean)
    .map(encodeUrlSegment)
    .join("/");
  return encodedPath ? `${STORE_MEDIA_ORIGIN}/${encodedPath}` : "";
}

/**
 * Resolves a CMS image reference to an absolute URL, respecting which origin
 * actually holds the file.
 *
 * Two kinds of image live in the CMS:
 *   - bare bucket keys ("news/x-800x800.webp") served from the media store;
 *   - root-relative paths ("/images/news/x-800x800.webp") shipped in this
 *     site's own public/ tree and served by Cloudflare Pages.
 *
 * Running the second kind through toAbsoluteMediaUrl silently rewrote it onto
 * the store origin, where the file does not exist — a broken og:image and a
 * blank card rather than a loud failure. Root-relative now stays on
 * PUBLIC_SITE_BASE, which is also the origin the page itself is served from.
 */
/**
 * The measured intrinsic size of every article cover.
 *
 * G4 row 20 asks for explicit width/height on every image, and row 25 asks
 * for a layout that does not shift. The article hero carries the ORIGINAL
 * artwork (a 1500x1384 photo on one guide, an 800x450 editorial illustration
 * on another), so a guessed ratio reserves the wrong box and the page shifts
 * when the image lands.
 *
 * The sizes were measured once by scripts/fetch-image-dimensions.mjs and are
 * stored in the repo, so the build stays offline and reproducible.
 */
const IMAGE_DIMENSIONS: Record<string, [number, number]> = JSON.parse(
  readFileSync(path.join(process.cwd(), "scripts", "image-dimensions.json"), "utf8"),
);

/** The measured size of an article cover, or undefined when it is not known. */
function imageDimensions(rawUrl: unknown): [number, number] | undefined {
  const key = String(rawUrl || "").trim();
  const found = IMAGE_DIMENSIONS[key];
  return found && found[0] > 0 && found[1] > 0 ? found : undefined;
}

function toPublicImageUrl(raw: unknown): string {
  const text = String(raw || "").trim().replace(/\\/g, "/");
  if (!text) return "";
  // Same bucket-name trap as toAbsoluteMediaUrl: an absolute store URL that
  // still carries `scrape_store/` 404s. Guides resolve their covers here, so
  // both branches need the fix — patching only one leaves the other path dead.
  if (/^https?:\/\//i.test(text)) return encodeUnsafeUrlChars(dropStoreBucketPrefix(text));
  if (text.startsWith("/")) return `${PUBLIC_SITE_BASE}${encodeUnsafeUrlChars(text)}`;
  return toAbsoluteMediaUrl(text);
}

function renderSources(items: Array<{ label: string; href: string; note: string }>): string {
  return `
    <ul>
      ${items.map((item) => `<li><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a> — ${escapeHtml(item.note)}</li>`).join("")}
    </ul>
  `;
}

function renderBulletedCards(items: Array<{ title: string; text: string; meta?: string }>): string {
  return `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px;">
      ${items.map((item) => `
        <section style="border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px;">
          <h3 style="margin: 0 0 8px; font-size: 1rem;">${escapeHtml(item.title)}</h3>
          <p style="margin: 0 0 10px; color: #334155;">${escapeHtml(item.text)}</p>
          ${item.meta ? `<p style="margin: 0; font-size: 0.86rem; color: #64748b;">${escapeHtml(item.meta)}</p>` : ""}
        </section>
      `).join("")}
    </div>
  `;
}

/**
 * One FAQ pair as a visible section.
 *
 * The pairs come from src/lib/pageFaq.ts, the same module that builds the
 * FAQPage schema for these pages — so a question in the schema is a question
 * on the page. The G4 hard list (row 17) asks exactly that, and three
 * questions used to exist only inside the JSON-LD.
 *
 * The heading is the question itself, which is the style these pages already
 * use: every section on /about, /news and /reviews opens with the question
 * it answers.
 */
function renderFaqSection(faq: PageFaq, centered = false): string {
  // `centered` is used by the appended Q&A on /reviews (its evidence standards
  // block is centred) and on /news. The reader-facing renderer takes the same
  // flag (src/components/SectionFaq.tsx) so the crawler HTML and the hydrated
  // page are not telling different stories about the same block.
  const align = centered ? " text-align: center;" : "";
  return `
    <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;${align}">
      <h2 style="margin: 0 0 12px; font-size: 1.5rem;">${escapeHtml(faq.q)}</h2>
      <p style="margin: 0 0 14px;"><strong>Short answer:</strong> ${escapeHtml(faq.a)}</p>
    </section>
  `;
}


/**
 * Site origin for prerendered pages.
 *
 * The default here MUST be the site the build deploys to. It used to fall back
 * to the pre-migration origin, which meant a plain `npm run build` produced a
 * complete, correct-looking dist/ whose 546 canonicals, 1092 JSON-LD @ids and
 * sitemap all named the domain the new site no longer serves — and nothing
 * failed, because every rewrite in this file starts from that origin. The
 * migrated origin is now the default; a legacy build can still ask for the old
 * one explicitly (SITE_ORIGIN=... SITE_BRAND=...), which is the only time that
 * pair is correct.
 */
const PUBLIC_SITE_BASE = process.env.SITE_ORIGIN || "https://kidstravellab.com";

/** Display brand name. Override via SITE_BRAND for a rebrand deployment. */
const SITE_BRAND = process.env.SITE_BRAND || "KidsTravelLab";
const DEFAULT_BRAND = "BalanceBikeToddler";

/**
 * Single write-time rewrite of site identity (origin + brand) across every
 * prerendered page.
 *
 * The static templates carry 100+ independently hardcoded references to the
 * default origin (canonical, og:url, JSON-LD url/@id/ListItem) and the default
 * brand (title suffix, descriptions, keywords, JSON-LD name). Rewriting at the
 * single HTML write point — rather than editing every call site — guarantees
 * they cannot drift apart. Two precise literal rules:
 *
 *   1. `https://balancebiketoddler.com` -> target origin. The media subdomain
 *      `https://store.balancebiketoddler.com` does NOT start with this literal,
 *      so it is never touched.
 *   2. `BalanceBikeToddler` -> target brand (TITLE case only). Lowercase
 *      `balancebiketoddler` appears in domains/emails and is NOT a brand token;
 *      it is deliberately left alone (origin rule #1 handles its URL form).
 *
 * Both are no-ops for the default deployment, so the canonical site stays
 * byte-identical to the historical output.
 */
function applySiteOriginToHtml(html: string): string {
  const DEFAULT_ORIGIN = "https://balancebiketoddler.com";
  const target = PUBLIC_SITE_BASE.replace(/\/$/, "");
  let out = html;
  // One implementation, shared with the static-home assembler. The encoded
  // spellings of an origin are a real shipping shape — a share intent puts the
  // page URL in a query string — and a rule that lives in two write points
  // drifts. The first version of this function only replaced the literal form,
  // which let the old domain ride along inside every encoded share link.
  if (target !== DEFAULT_ORIGIN) out = rewriteSiteOrigin(out, DEFAULT_ORIGIN, target);
  if (SITE_BRAND !== DEFAULT_BRAND) out = out.split(DEFAULT_BRAND).join(SITE_BRAND);
  // P2 media migration: rewrite every remaining old-host media URL (og:image,
  // twitter:image, JSON-LD image, data-fallback, sitemap image:loc) to its
  // first-party derivative before the page or sitemap is written.
  out = replaceLegacyMediaUrls(out, target);
  return out;
}

/**
 * The visible breadcrumb, rendered from the page's own BreadcrumbList.
 *
 * A page that declares a BreadcrumbList but shows no trail tells a reader two
 * different stories about where they are: the schema says "Home > Budget
 * balance bike", the page says nothing. Search engines read the same two
 * stories. 245 of the site's 441 pages were in that state.
 *
 * The trail is rendered from the schema rather than written out again, so the
 * two cannot drift: the schema is the list, and the visible trail is a
 * rendering of it. The last segment is the page you are on, so it is text
 * with aria-current="page" — a link back to the page you are already on
 * points nowhere.
 *
 * Returns "" for a page with no BreadcrumbList, or for one that already
 * renders its own trail (the product, article and review renderers each
 * write theirs, and those now name the same segments as their schema).
 */
function renderVisibleBreadcrumb(page: RoutePage): string {
  if (page.body.includes('aria-label="Breadcrumb"')) {
    return "";
  }
  const nodes = page.jsonLd ?? [];
  const list = nodes.find(
    (node) => node["@type"] === "BreadcrumbList" && Array.isArray(node.itemListElement),
  );
  if (!list) {
    return "";
  }
  const items = (list.itemListElement as Array<Record<string, unknown>>)
    .filter((item) => typeof item.name === "string" && item.name)
    .map((item) => ({
      name: String(item.name),
      href: typeof item.item === "string" ? String(item.item) : "",
    }));
  if (items.length < 2) {
    return "";
  }
  const siteBase = PUBLIC_SITE_BASE.replace(/\/$/, "");
  const crumbs = items.map((item) => ({
    name: item.name,
    href: item.href.startsWith(siteBase) ? item.href.slice(siteBase.length) || "/" : item.href,
  }));
  return breadcrumbTrail(crumbs);
}

type Crumb = { name: string; href?: string };

/**
 * One definition of how a breadcrumb looks.
 *
 * Four renderers write a trail - product pages, article pages, review pages,
 * and the pages whose trail is rendered from their own schema. A reader who
 * moves from a guide to a product page should not have to learn the trail
 * twice, so the look is defined once here rather than copied four times.
 *
 * Three details are not decoration:
 *
 * - the separator sits inside an `aria-hidden` span, because a screen reader
 *   that announces "greater-than" between two names is reading punctuation
 *   as content;
 * - the last segment is text, not a link: it is the page you are on, and a
 *   trail whose last step points back at its own page says "you can go
 *   somewhere" when there is nowhere to go. `aria-current="page"` says "you
 *   are here" to a reader who cannot see the trail;
 * - the links carry the site's own accent and no underline, so the trail
 *   reads as a trail rather than as three hyperlinks in a row.
 */
function breadcrumbTrail(crumbs: Crumb[]): string {
  if (crumbs.length < 2) {
    return "";
  }
  const segments = crumbs.map((crumb, index) => {
    const last = index === crumbs.length - 1;
    // The separator belongs between two segments, never in front of the first.
    const separator = index > 0 ? ` <span aria-hidden="true">›</span> ` : "";
    const label = escapeHtml(crumb.name);
    if (last || !crumb.href) {
      return `${separator}<span aria-current="page" style="color: #c2410c;">${label}</span>`;
    }
    return `${separator}<a href="${escapeHtml(crumb.href)}" style="color: #c2410c; text-decoration: underline; text-underline-offset: 2px;">${label}</a>`;
  });
  return `<nav aria-label="Breadcrumb" style="margin: 0 0 18px; font-size: 0.86rem; color: #64748b;">${segments.join("")}</nav>`;
}

function renderStaticPage(page: RoutePage): string {
  return `
    <article style="box-sizing: border-box; max-width: 980px; margin: 0 auto; padding: 40px 20px; color: #0f172a; font-family: Arial, sans-serif; line-height: 1.7;">
      <header style="padding-bottom: 24px; border-bottom: 1px solid #e2e8f0; margin-bottom: 24px;">
        <p style="margin: 0 0 10px; font-size: 0.72rem; letter-spacing: 0.2em; text-transform: uppercase; color: #c2410c; font-weight: 900;">BalanceBikeToddler</p>
        ${page.skipTitleH1 ? "" : `<h1 style="margin: 0 0 12px; font-size: clamp(2rem, 4vw, 3.15rem); line-height: 1.12;">${escapeHtml(page.h1 || page.h1En || page.title)}</h1>`}
        ${page.skipLeadDescription ? "" : `<p style="margin: 0 0 14px; font-size: 1.08rem; color: #334155; max-width: 52rem;">${escapeHtml(page.description)}</p>`}
      </header>
      ${renderVisibleBreadcrumb(page)}
      ${page.body}
      ${renderSiteFooter(page.route)}
    </article>
  `;
}

/**
 * Site-wide footer injected into every prerendered page.
 *
 * Before this, /transparency/disclaimer, /transparency/privacy-policy and
 * /transparency/terms had zero inbound internal links — they were listed in
 * the sitemap but unreachable from any crawlable page (Semrush "orphan
 * pages"). Repeating the footer on every route gives each trust page a
 * site-wide inbound link and keeps the main sections one hop from every URL.
 * The hydrated SPA replaces #root with its own footer, so this never renders
 * twice for users.
 */
const FOOTER_SECTION_LINKS: Array<{ href: string; label: string }> = [
  { href: "/products", label: "Products" },
  { href: "/guides", label: "Guides" },
  { href: "/reviews", label: "Reviews" },
  { href: "/news", label: "News" },
  { href: "/about", label: "About" },
  { href: RECALL_SAFETY_PATH, label: "Recall record" },
  { href: SIZING_PATH, label: "Size chart" },
  { href: SAFETY_PATH, label: "Safety standards" },
  { href: WEIGHT_PATH, label: "Weight & build" },
  { href: STABILITY_PATH, label: "Stability & track width" },
  { href: AGE_PATH, label: "Balance bike by age" },
  { href: BUYER_FEEDBACK_PATH, label: "What buyers say" },
  { href: BUDGET_PATH, label: "Budget & value" },
];
const FOOTER_TRUST_LINKS: Array<{ href: string; label: string }> = [
  { href: "/transparency/testing-methodology/", label: "Testing Methodology" },
  { href: "/transparency/certification-lab-notes/", label: "Certification & Standards Notes" },
  { href: "/transparency/disclaimer/", label: "Editorial Disclaimer" },
  { href: "/transparency/editorial-team/", label: "Editorial Team & Credentials" },
  { href: "/transparency/privacy-policy/", label: "Privacy Policy" },
  { href: "/transparency/terms/", label: "Terms of Use" },
  { href: "/transparency/search-data/", label: "Search Data" },
  { href: "/transparency/review-count-integrity/", label: "Review Count Integrity" },
];

/**
 * Chinese labels for the site-wide footer, keyed by the English link's href.
 * The hrefs mostly point at English-only pages (transparency, the balance-bike
 * reference cluster, /products, /reviews) — those keep their English targets
 * and only the label is translated, exactly like the SPA footer does. The two
 * hubs that DO have a Chinese edition get the /zh href.
 */
const ZH_FOOTER_LABELS: Record<string, string> = {
  "/products": "产品中心",
  "/guides": "选购指南",
  "/reviews": "评测中心",
  "/news": "新闻资讯",
  "/about": "关于我们",
  [RECALL_SAFETY_PATH]: "召回记录",
  [SIZING_PATH]: "尺寸对照",
  [SAFETY_PATH]: "安全标准",
  [WEIGHT_PATH]: "重量与结构",
  [STABILITY_PATH]: "稳定性与轮距",
  [AGE_PATH]: "按年龄选车",
  [BUYER_FEEDBACK_PATH]: "买家怎么说",
  [BUDGET_PATH]: "预算与价值",
  "/transparency/testing-methodology/": "方法论",
  "/transparency/certification-lab-notes/": "认证与标准说明",
  "/transparency/disclaimer/": "编辑免责声明",
  "/transparency/editorial-team/": "编辑团队与资质",
  "/transparency/privacy-policy/": "隐私政策",
  "/transparency/terms/": "使用条款",
  "/transparency/search-data/": "检索数据说明",
  "/transparency/review-count-integrity/": "评论数量诚信",
};

function renderSiteFooter(route: string): string {
  const zh = route.startsWith("/zh/");
  const link = (item: { href: string; label: string }) =>
    `<a href="${escapeHtml(item.href)}" style="margin-right:14px;color:#c2410c;text-decoration:none;">${escapeHtml(item.label)}</a>`;
  // A Chinese page must not advertise English section names — but the English
  // footer on a /zh route did exactly that until this was language-aware.
  const sectionLinks = zh
    ? FOOTER_SECTION_LINKS.map((item) => ({
        href: item.href === "/guides" ? "/zh/guides" : item.href === "/news" ? "/zh/news" : item.href,
        label: ZH_FOOTER_LABELS[item.href] || item.label,
      }))
    : FOOTER_SECTION_LINKS;
  const trustLinks = zh
    ? FOOTER_TRUST_LINKS.map((item) => ({ ...item, label: ZH_FOOTER_LABELS[item.href] || item.label }))
    : FOOTER_TRUST_LINKS;
  // The 2026-10-19 article batch used to occupy a second footer row here.
  // Removed together with the SPA's "Guides & News" column on 2026-11-08 so
  // crawler HTML and the hydrated footer agree. The article pages and their
  // sitemap entries are untouched; /guides groups all 68 by product family.
  const copyright = zh
    ? "© 2026 BalanceBikeToddler · 儿童骑行与安全选购研究站 · 版权所有"
    : "© BalanceBikeToddler — evidence-based analysis of kids ride-on and safety gear.";
  return `
      <footer style="margin-top:34px;padding:20px 0 8px;border-top:1px solid #e2e8f0;font-family:Arial,sans-serif;font-size:0.88rem;line-height:2;">
        <p style="margin:0 0 4px;">${sectionLinks.map(link).join("")}</p>
        <p style="margin:0;">${trustLinks.map(link).join("")}</p>
        <p style="margin:10px 0 0;color:#64748b;">${copyright}</p>
        <p class="byline" style="margin:6px 0 0;color:#64748b;">${zh ? "内容由" : "Content by"} <a href="/transparency/editorial-team/" style="color:#c2410c;text-decoration:none;">${zh ? "BalanceBikeToddler 编辑团队" : "BalanceBikeToddler Editorial Team"}</a></p>
      </footer>
  `;
}

/**
 * Contextual links inside a category's reference cluster.
 *
 * Until now the six reference pages were reachable only from the site-wide
 * footer, which meant no page passed contextual anchor weight into the set —
 * and Search Console shows 94.7% of this domain's impressions come from
 * balance-bike queries, so those pages are the ones worth connecting. The
 * footer link stays; these are the in-content links that give the cluster
 * shape, with anchor text matching what each page actually contains.
 *
 * Every cluster added since (kids bikes, scooters, ride-ons, tricycles,
 * strollers) renders the same block, scoped to its own cluster — see
 * clusterGroupOfPath in src/lib/referenceCluster.ts.
 */
// The published list is configuration: the CMS arranges settings.referenceCluster
// and this resolves it through the same module the hydrated component uses, so
// the two render paths can never disagree. Assigned once settings land, before
// any page is built; until then the built-in defaults are what ships.
let referenceCluster: ReferenceClusterCard[] = DEFAULT_REFERENCE_CLUSTER;

const sameClusterPath = (a: string, b: string): boolean => {
  const norm = (value: string) => value.replace(/\/+$/, "") || "/";
  return norm(a) === norm(b);
};

/**
 * The reference-cluster block, resolved through the same module the hydrated
 * component uses. A host renders only its own cluster's cards: the list is
 * configuration, the cluster a page belongs to is its path.
 */
function clusterNavHtml(currentPath: string, heading?: string, lang: "en" | "zh" = "en"): string {
  const group = clusterGroupOfPath(currentPath);
  const items = referenceCluster
    .filter((card) => clusterGroupOfHref(card.href) === group)
    .filter((card) => !sameClusterPath(card.href, currentPath));
  if (!items.length) return "";
  const zh = lang === "zh";
  const title = heading ?? (zh ? CLUSTER_HEADINGS[group].zh : CLUSTER_HEADINGS[group].en);
  return `
      <section style="margin: 22px 0 0; border-top: 1px solid #e2e8f0; padding-top: 18px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">${escapeHtml(title)}</h2>
        <ul style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;">
          ${items
            .map(
              (card) =>
                `<li style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px 16px;"><a href="${escapeHtml(clusterCardHref(card.href, lang))}" style="color:#c2410c;font-weight:700;text-decoration:none;">${escapeHtml(zh ? card.labelZh : card.labelEn)}</a><span style="display:block;margin-top:4px;font-size:0.85rem;color:#64748b;">${escapeHtml(zh ? card.blurbZh : card.blurbEn)}</span></li>`,
            )
            .join("")}
        </ul>
      </section>
  `;
}

/**
 * Buying-guide block for a category hub (e.g. /products/strollers/).
 *
 * Separate from hubGuidesHtml() on purpose: that block is the reference-pages
 * cluster (the /kids-stroller-* asset pages), and folding editorial guides
 * into it would blur two different kinds of destination. This one links the
 * deep buying guides that belong to the hub's own product family.
 *
 * The list is data-driven from the CMS guide records' taxonomy.productCategory
 * (snapshotted into src/data/guideClusterData.generated.ts). Before this, the
 * hub's guide links came from DEFAULT_REFERENCE_CLUSTER, whose five guide
 * entries all carry balance-bike URLs; clusterGroupOfHref() groups cards by
 * href prefix and every guide URL starts with "/guides/", so all five landed
 * in the balance-bike bucket and six of the seven hubs rendered zero guide
 * links. 63 of the 68 published guides were unreachable from any product hub.
 *
 * Mirrors the hydrated SPA render (src/App.tsx) so the static and hydrated
 * link sets stay identical. Returns "" for hubs with no guide family
 * (safety-seats) and for unknown slugs.
 */
function hubBuyingGuidesHtml(slug: string): string {
  const cards = hubGuideCards(slug);
  if (!cards.length) return "";
  const title = HUB_GUIDE_HEADINGS[slug]?.en ?? "Buying guides";
  return `
      <section style="margin: 26px 0 0; border-top: 1px solid #e2e8f0; padding-top: 18px;">
        <h2 style="margin: 0 0 6px; font-size: 1.2rem;">${escapeHtml(title)}</h2>
        <p style="margin: 0 0 10px; font-size: 0.88rem; color: #64748b;">${escapeHtml(
          `Read the buying guides for this category before you pick a model.`,
        )}</p>
        <ul style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;">
          ${cards
            .map(
              (card) =>
                `<li style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 16px;"><a href="${escapeHtml(card.href)}" style="color:#c2410c;font-weight:700;text-decoration:none;">${escapeHtml(card.titleEn)}</a>${
                  card.descriptionEn
                    ? `<span style="display:block;margin-top:4px;font-size:0.85rem;color:#64748b;">${escapeHtml(card.descriptionEn)}</span>`
                    : ""
                }</li>`,
            )
            .join("")}
        </ul>
      </section>`;
}

/**
 * Reference-pages block for a category hub (e.g. /products/strollers/).
 * Surfaces that cluster's asset pages so a shopper browsing the hub can
 * reach the deep pages — the new-cluster hubs had no inbound link to their
 * asset pages at all. Mirrors the hydrated SPA render (App.tsx) so the static
 * and hydrated link sets stay identical. Returns "" for hubs with no cluster
 * (safety-seats) and for unknown slugs.
 */
function hubGuidesHtml(slug: string): string {
  const group = hubClusterGroup(slug);
  if (!group) return "";
  const items = hubReferenceCards(slug);
  if (!items.length) return "";
  const title = CLUSTER_HEADINGS[group].en;
  return `
      <section style="margin: 22px 0 0; border-top: 1px solid #e2e8f0; padding-top: 18px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">${escapeHtml(title)}</h2>
        <ul style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;">
          ${items
            .map(
              (card) =>
                `<li style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px 16px;"><a href="${escapeHtml(card.href)}" style="color:#c2410c;font-weight:700;text-decoration:none;">${escapeHtml(card.labelEn)}</a><span style="display:block;margin-top:4px;font-size:0.85rem;color:#64748b;">${escapeHtml(card.blurbEn)}</span></li>`,
            )
            .join("")}
        </ul>
      </section>`;
}

/**
 * The <title> a page would ship with, replicating renderDocument() exactly.
 * Needed because collision handling has to compare what would be PUBLISHED,
 * not the untruncated source string.
 */
function documentTitleOf(page: RoutePage): string {
  return buildDocumentTitle(page.title, page.fullTitle);
}

/**
 * De-duplicate CMS review titles against product detail titles.
 *
 * Two URLs answering one query with one <title> (this shipped for both
 * "Evenflo Pivot NXT Travel System Review" and "Gotrax KS1 Kids Kick Scooter
 * Review") is the cannibalisation pattern Google settles by ranking neither.
 * The product page owns "<model> Review" — it carries the specs and the links —
 * so the CMS review article takes a qualifier describing what it holds.
 */
function resolveDuplicateTitles(productPages: RoutePage[], reviewPages: RoutePage[]): number {
  const published = new Set(productPages.map((page) => documentTitleOf(page).toLowerCase()));
  let fixed = 0;
  for (const page of reviewPages) {
    const current = documentTitleOf(page);
    if (!published.has(current.toLowerCase())) continue;
    const base = current.endsWith(SITE_TITLE_SUFFIX)
      ? current.slice(0, -SITE_TITLE_SUFFIX.length)
      : current;
    const stem = base.replace(/\s+(?:reviews?)\s*$/i, "").trim();
    const qualifier = ": Verdict";
    const full = `${stem}${qualifier}${SITE_TITLE_SUFFIX}`;
    const candidate =
      full.length <= TITLE_MAX_CHARS
        ? full
        : `${capSeoTitle(stem, TITLE_MAX_CHARS - SITE_TITLE_SUFFIX.length - qualifier.length)}${qualifier}${SITE_TITLE_SUFFIX}`;
    if (published.has(candidate.toLowerCase())) continue;
    page.fullTitle = candidate;
    published.add(candidate.toLowerCase());
    fixed += 1;
  }
  return fixed;
}

function renderDocument(page: RoutePage, appAssets: AppAssets): string {
  // The homepage route is "" — emit the trailing slash so the canonical matches
  // the sitemap entry exactly. Origin must come from PUBLIC_SITE_BASE (SITE_ORIGIN
  // env) so every prerendered page follows the deployed domain — never hardcode it.
  const routePath = page.canonicalPath || (page.route === "" ? "/" : page.route);
  const canonical = `${PUBLIC_SITE_BASE.replace(/\/$/, "")}${routePath}`;
  // SEO title cap (Semrush): full override wins, else `${title} | brand`
  // truncated to ≤65 chars at a word boundary, brand suffix always kept.
  const titleTag = buildDocumentTitle(page.title, page.fullTitle);
  // The same claim scrub that runs over the body must run here first: the whole
  // document is scrubbed again after rendering, and a rewrite that lengthens the
  // text ("lab database" -> "specification database") otherwise pushes an
  // already-capped snippet back over the limit.
  const descTag = page.metaDescription ?? buildMetaDescription(page.description, sanitizeUnsupportedClaims);
  // Keywords meta. The prerender and the hydrated SPA must publish the same set
  // (src/lib/pageKeywords.ts is the single source), so a crawler reading the
  // static HTML and a parent's browser tab agree. Google ignores this tag, but
  // Bing/Yandex use it and it keeps the two render paths consistent.
  // Section routes carry a CMS-resolved override (page.keywords, set by
  // applyCmsSectionSeo) so the static HTML matches the hydrated SPA exactly;
  // every other route resolves through the shared DEFAULT-based module.
  // A /zh route resolves the Chinese set — the SPA publishes the Chinese
  // keywords for the same URL, and the probe compares the two.
  const pageLang = page.route.startsWith("/zh/") ? "zh" : "en";
  const keywordArr = page.keywords
    ?? (page.product
      ? buildProductDetailKeywords(page.product, "en", String((page.product as CmsProductFull).categoryId || ""))
      : resolveRouteKeywords(page.route, pageLang));
  const keywordTag = keywordArr.join(", ");
  // Shared list — see ENTITY_SAME_AS (single source for the handle).
  const entitySameAs = ENTITY_SAME_AS;
  const aboutJsonLd = page.route === "/about"
    ? `    <script type="application/ld+json">${JSON.stringify([
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "BalanceBikeToddler",
          url: "https://balancebiketoddler.com/",
          logo: "https://balancebiketoddler.com/favicon-512x512.png",
          sameAs: entitySameAs,
        },
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "BalanceBikeToddler",
          url: "https://balancebiketoddler.com/",
          description: page.description,
          inLanguage: "en",
          publisher: {
            "@type": "Organization",
            name: "BalanceBikeToddler",
            url: "https://balancebiketoddler.com/",
            logo: "https://balancebiketoddler.com/favicon-512x512.png",
            sameAs: entitySameAs,
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            { "@type": "ListItem", position: 2, name: "About", item: "https://balancebiketoddler.com/about" },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: `${page.title} | BalanceBikeToddler`,
          url: canonical,
          description: page.description,
          inLanguage: "en",
          author: {
            "@type": "Organization",
            name: "BalanceBikeToddler Editorial Team",
          },
          datePublished: "2026-08-15",
          dateModified: "2026-08-15",
          publisher: {
            "@type": "Organization",
            name: "BalanceBikeToddler",
            url: "https://balancebiketoddler.com/",
            sameAs: entitySameAs,
          },
        },
        // The FAQPage node is built from the same pairs the page renders
        // visibly (src/lib/pageFaq.ts), so a question in the schema is a
        // question on the page. It used to be a second, hand-written list —
        // and three of its questions appeared nowhere in the rendered text.
        faqPageSchema(ABOUT_FAQS),
      ])}</script>
`
    : "";
  // Default share image: the site icon (rendered as a 1200x630 PNG at
  // /images/og-site-icon.png). Pages without a dedicated cover fall back
  // to it so every prerendered page emits an og:image. The fallback is a
  // static Pages asset, so it must resolve against the site base — NOT
  // toAbsoluteMediaUrl (which points relative paths at the R2 media host).
  const ogImage = page.image
    ? toAbsoluteMediaUrl(page.image)
    : `${PUBLIC_SITE_BASE}/images/og-site-icon.png`;
  const ogType = page.ogType === "article" ? "article" : "website";
  // Hero preload. A page that names a cover gets its above-the-fold picture
  // discovered in the initial HTML instead of after hydration. When the cover
  // has a first-party derivative in the generated map, the preload points at
  // that derivative and carries the same srcset/sizes the <img> will use, so
  // the browser starts the exact file it ends up painting (and picks the
  // 400w candidate on small screens). A cover that only maps to the shared
  // placeholder, or has no derivative at all, keeps the plain tag — preloading
  // a dead URL would spend bandwidth on an image that is never displayed.
  const preloadRecord = page.preloadImage ? responsiveImageFor(page.preloadImage) : null;
  const preloadTag = page.preloadImage
    ? preloadRecord && preloadRecord.fallback && !preloadRecord.src.includes("placeholder")
      ? `    <link rel="preload" as="image" href="${escapeHtml(preloadRecord.src)}" imagesrcset="${escapeHtml(preloadRecord.srcset)}" imagesizes="${RESPONSIVE_SIZES}" fetchpriority="high" />\n`
      : `    <link rel="preload" as="image" href="${escapeHtml(page.preloadImage)}" fetchpriority="high" />\n`
    : "";
  return `<!doctype html>
<html lang="${pageLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(titleTag)}</title>
    <meta name="description" content="${escapeHtml(descTag)}" />
    <meta name="keywords" content="${escapeHtml(keywordTag)}" />
    <meta name="robots" content="${page.noindex ? (page.noindexFollow ? "noindex,follow" : "noindex,nofollow") : "index,follow,max-image-preview:large"}" />
    <meta property="og:site_name" content="BalanceBikeToddler" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(titleTag)}" />
    <meta property="og:description" content="${escapeHtml(descTag)}" />
${ogImage ? `    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:alt" content="${escapeHtml(page.title)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@bbtreviews" />
    <meta name="twitter:title" content="${escapeHtml(titleTag)}" />
    <meta name="twitter:description" content="${escapeHtml(descTag)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
` : "    <meta name=\"twitter:card\" content=\"summary\" />\n"}    <link rel="canonical" href="${escapeHtml(canonical)}" />
${(page.alternates || []).map((alt) => `    <link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" />\n`).join("")}
${(page.preconnectOrigins || []).map((origin) => `    <link rel="preconnect" href="${escapeHtml(origin)}" />\n`).join("")}${preloadTag}    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="144x144" href="/favicon-144x144.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta name="theme-color" content="#F45B2A" />
    <style>
      /* CSS cascade-layer hygiene (Lighthouse a11y 2026-10-17): an UNLAYERED
         anchor-color rule beats every @layer rule, so it painted ALL anchors
         #ea580c and defeated every text-* utility class on anchor elements.
         Declare Tailwind's layer order up front (this style parses before the
         CSS bundle), then put the anchor color in the utilities layer: it now
         wins over preflight's anchor reset (base layer) but loses to any
         text-* class. body stays unlayered to keep the exact current backdrop
         over the index.css gradient. */
      @layer theme, base, components, utilities;
      /* Critical CSS. The bundle is no longer render-blocking (see
         extractAppAssets), so everything the page needs before that bundle
         arrives has to be inlined here. The prerendered markup carries only
         four Tailwind utility classes on <body> (bg-slate-50, text-slate-950,
         antialiased, font-sans) and styles everything else inline, so this
         stays deliberately small.
         The font stacks are the part a reader actually sees: without them the
         prerendered text paints in the browser's default font until the
         bundle lands, and the line-height it changes with them moves the
         page under the reader's feet. The stacks and the two colours mirror
         the @theme block and the @layer base rules in src/index.css;
         scripts/check-critical-css.mjs fails the build when the two drift. */
      :root {
        --font-sans: "Outfit", "Noto Sans SC", ui-sans-serif, system-ui, sans-serif;
        --font-display: "Outfit", "Noto Sans SC", ui-sans-serif, system-ui, sans-serif;
        --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
        --color-km-ink: #101828;
        --color-slate-50: oklch(98.4% .003 247.858);
        --color-slate-950: oklch(12.9% .042 264.695);
      }
      html {
        font-family: var(--font-sans);
        text-rendering: optimizeLegibility;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      body {
        margin: 0;
        background: #f8fafc;
        font-family: var(--font-sans);
        letter-spacing: 0;
        line-height: 1.5;
        color: var(--color-km-ink);
        min-height: 100vh;
      }
      h1, h2, h3, h4, h5, h6 { font-family: var(--font-display); }
      .font-sans { font-family: var(--font-sans); }
      .bg-slate-50 { background-color: var(--color-slate-50); }
      .text-slate-950 { color: var(--color-slate-950); }
      .antialiased {
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }
      /* The grid backdrop. It paints behind the content and moves nothing, but
         without it the page changes colour the moment the bundle arrives. */
      body::before {
        content: "";
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px),
          linear-gradient(90deg, rgba(148, 163, 184, 0.08) 1px, transparent 1px);
        background-size: 48px 48px;
        -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.75), transparent 80%);
        mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.75), transparent 80%);
      }
      @layer utilities {
        a { color: #ea580c; }
      }
      #app-boot-cover {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        align-items: center;
        justify-content: center;
        background: #f8fafc;
        color: #0f172a;
        font-family: Arial, sans-serif;
      }
      .app-js-loading #app-boot-cover { display: flex; }
      #app-boot-spinner {
        width: 34px;
        height: 34px;
        border: 3px solid #fed7aa;
        border-top-color: #f97316;
        border-radius: 999px;
        animation: app-boot-spin 0.8s linear infinite;
      }
      @keyframes app-boot-spin { to { transform: rotate(360deg); } }
      /* Article card thumbnails. Every article list uses the same compact
         geometry as the SPA cards: a 1:1 side frame next to the text
         (104px on phones, up to 124px on wide screens). The covers are the
         ORIGINAL artwork now (store media URLs / the 800x450 editorial
         photos) and only ~12 of the 65 sources are square, so the frame
         letterboxes whatever it is given; object-fit: contain guarantees a
         1:1 frame never crops the artwork (an off-square cover is letterboxed
         instead of being cut).
         Mirrors src/components/NewsSection.tsx and src/components/GuidesSection.tsx. */
      .article-card-thumb { flex: 0 0 clamp(96px, 22vw, 124px); }
      .article-card-thumb img { width: 100%; height: auto; aspect-ratio: 1 / 1; }
      /* Article detail hero. The cover is the original artwork in its own
         aspect ratio, framed like the product detail page's viewport: a
         fixed-height white card, centred in the article column, with the
         picture object-contain-ed inside it (never cropped). Height lives in
         this rule, not in the element's inline style, so the media query can
         raise it on wide screens - an inline height would beat the query.
         Mirrors the SPA hero's h-[300px] sm:h-[400px]. */
      .article-hero { height: 300px; }
      @media (min-width: 640px) { .article-hero { height: 400px; } }
    </style>
    <script>
      document.documentElement.classList.add("app-js-loading");
      window.setTimeout(function () {
        document.documentElement.classList.remove("app-js-loading");
      }, 8000);
    </script>
${aboutJsonLd || (page.jsonLd ? `    <script type="application/ld+json">${JSON.stringify(page.jsonLd)}</script>` : "")}
${appAssets.headTags}
  </head>
  <body class="bg-slate-50 text-slate-950 antialiased font-sans">
    <div id="root">
      <div id="app-boot-cover" aria-hidden="true">
        <div style="display:flex;flex-direction:column;align-items:center;gap:16px;">
          <div id="app-boot-spinner"></div>
          <strong style="font-size:14px;letter-spacing:0.02em;">BalanceBikeToddler</strong>
        </div>
      </div>
      ${renderStaticPage(page)}
    </div>
  </body>
</html>`;
}

/**
 * The head resources every prerendered page publishes.
 *
 * Two rules shape this function.
 *
 * 1. Nothing in the head may block the first paint. The Tailwind bundle used
 *    to ship as a plain <link rel="stylesheet">, which is exactly what the
 *    teardown audit counts as a render blocker ("441 page(s) block first
 *    paint") and what Lighthouse's "eliminate render-blocking" reports. It is
 *    now preloaded and swapped in when it arrives, so the page paints on the
 *    inlined critical CSS alone. There is deliberately no <noscript>
 *    fallback: the HTML parser still sees a stylesheet inside <noscript>, so
 *    it would be counted as a blocker all over again.
 *
 * 2. The font stylesheet and the two preconnects are read from the SOURCE
 *    index.html, not from the built one. The source file is the single truth
 *    for them, and a build step is free to rewrite what Vite emits - so the
 *    prerender must not depend on Vite having copied the tags verbatim. The
 *    bundle no longer @imports them either; see the comment at the top of
 *    src/index.css.
 */
function extractAppAssets(indexHtml: string, sourceIndexHtml: string): AppAssets {
  const builtLinks = linksInHead(indexHtml);
  const sourceLinks = linksInHead(sourceIndexHtml);

  const moduleScript = indexHtml.match(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/);
  if (!moduleScript) {
    throw new Error("Unable to locate the built application module script in dist/index.html");
  }

  const preconnects = sourceLinks.filter((tag) => relOf(tag) === "preconnect");
  // The font stylesheet preload, found by what it IS rather than by the host
  // it happens to sit on. It used to be matched on "fonts.googleapis.com",
  // which stopped being true when the stylesheet was mirrored onto this
  // origin - and a filter that names a host is a filter that goes stale the
  // day the fonts move again. In the source document this is the only
  // stylesheet preload: the application's own stylesheet is added by Vite at
  // build time and comes from `builtLinks`.
  const fontPreloads = sourceLinks.filter(
    (tag) =>
      relOf(tag) === "preload" &&
      (tag.match(/as="([^"]*)"/) || ["", ""])[1].toLowerCase() === "style" &&
      hrefOf(tag).toLowerCase().endsWith(".css"),
  );
  const modulePreloads = builtLinks.filter((tag) => relOf(tag) === "modulepreload");
  const stylesheet = builtLinks.find((tag) => relOf(tag) === "stylesheet");

  if (!stylesheet) {
    throw new Error("Unable to locate the built stylesheet in dist/index.html");
  }
  if (fontPreloads.length === 0) {
    throw new Error("Unable to locate the font stylesheet preload in index.html");
  }

  // rel="preload" as="style" plus the onload swap is the non-blocking form.
  // The href and crossorigin are kept exactly as Vite emitted them, so the
  // preload and the stylesheet that replaces it share one request.
  const deferredStylesheet = stylesheet
    .replace('<link rel="stylesheet"', '<link rel="preload" as="style"')
    .replace(/\s*\/?>$/, ` onload="this.rel='stylesheet'" />`);

  return {
    headTags: [
      ...preconnects,
      ...fontPreloads,
      deferredStylesheet,
      moduleScript[0].replace(/\s+/g, " "),
      ...modulePreloads,
    ]
      .map((tag) => `    ${tag}`)
      .join("\n"),
  };
}

/**
 * Every <link> in the head of an HTML document, whitespace-normalised.
 *
 * HTML comments are stripped first. A comment that quotes a tag (the fonts
 * comment in index.html quotes one) is text, not a tag, but a plain regex
 * cannot tell the difference - and the wrong pick here is silent: the
 * prerender would rewrite the quoted tag instead of the real stylesheet, and
 * the real stylesheet would stay a render blocker.
 */
function linksInHead(html: string): string[] {
  const headEnd = html.indexOf("</head>");
  const head = (headEnd === -1 ? html : html.slice(0, headEnd)).replace(
    /<!--[\s\S]*?-->/g,
    "",
  );
  return Array.from(head.matchAll(/<link\b[^>]*>/g)).map((match) =>
    match[0].replace(/\s+/g, " "),
  );
}

function relOf(tag: string): string {
  return (tag.match(/rel="([^"]*)"/) || ["", ""])[1].toLowerCase();
}

function hrefOf(tag: string): string {
  return (tag.match(/href="([^"]*)"/) || ["", ""])[1];
}

/* ------------------------------------------------------------------ *
 * CMS-driven guide content
 *
 * The static list pages used to be built purely from src/data/*.ts, so a
 * guide published in the CMS never reached the crawled HTML (and neither
 * did any link to its detail page). We now pull the published guides from
 * the same Worker endpoint the app uses at build time. If the fetch fails
 * the build keeps working and silently falls back to the bundled data.
 * ------------------------------------------------------------------ */

const CMS_BASE_URL = (
  process.env.PRERENDER_CMS_BASE ||
  process.env.CMS_API_BASE_URL ||
  "https://store.balancebiketoddler.com"
).replace(/\/+$/, "");

type CmsGuide = {
  id: string;
  slug?: string;
  status?: string;
  category?: string;
  imageUrl?: string;
  pinned?: boolean;
  featured?: boolean;
  updatedAt?: string;
  publishedAt?: string;
  taxonomy?: {
    topicCategory?: string;
    productCategory?: string;
    pinOrder?: number;
  };
  en?: { title?: string; summary?: string; content?: string };
  zh?: { title?: string; summary?: string; content?: string };
  seo?: { en?: { title?: string; description?: string }; zh?: { title?: string; description?: string } };
};

type CmsNews = {
  id: string;
  slug?: string;
  status?: string;
  category?: string;
  subtype?: string;
  imageUrl?: string;
  updatedAt?: string;
  publishedAt?: string;
  en?: { title?: string; summary?: string; content?: string };
  zh?: { title?: string; summary?: string; content?: string };
  seo?: { en?: { title?: string; description?: string }; zh?: { title?: string; description?: string } };
};

type CmsEvaluation = {
  id: string;
  type?: string;
  status?: string;
  slug?: string;
  title?: string;
  imageUrl?: string;
  productId?: string;
  productIds?: string[];
  updatedAt?: string;
  publishedAt?: string;
  scores?: { safety?: number; comfort?: number; portability?: number; features?: number; valueForMoney?: number };
  en?: { title?: string; verdict?: string; pros?: string[]; cons?: string[] };
  zh?: { title?: string; verdict?: string; pros?: string[]; cons?: string[] };
};

type CmsProductLite = {
  id: string;
  name?: string;
  brand?: string;
  category?: string;
  imageUrl?: string;
  // CMS payloads carry price as a number in current rows, but the API has
  // served it as a numeric string in older records and the formatting helper
  // (productPriceValue) accepts both. Typing it number-only made that helper's
  // `price === ""` guard TS2367 (2026-12-21 7ea495d added the field, CI
  // typecheck has been red since); the union is the honest shape.
  price?: number | string;
  overallScore?: number;
  /** Marketplace rating + count, passed through from the full CMS record so a
   *  review's itemReviewed Product publishes the same aggregateRating as the
   *  product's own page (gated by credibleReviewCount). */
  rating?: { value?: number } | number | null;
  reviewCount?: unknown;
  /** Carried through from the full record so brand/age resolvers, which read
   *  the listing's own attributes, can run on a reference reached via
   *  productMap (e.g. a review's itemReviewed). CMS payloads pass these through
   *  unchanged, so no extra fetch is involved. */
  Product_Specifications?: Record<string, Record<string, unknown>>;
  Category_Attributes?: Record<string, unknown>;
  Product_Display_Fields?: Record<string, unknown>;
  en?: { name?: string; brandText?: string; description?: string };
  zh?: { name?: string; brandText?: string };
};

function cmsSlugify(input: unknown): string {
  const base = String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "item";
}

/** Mirrors the Worker's routeSegment(): keep URL-safe values verbatim. */
function cmsRouteSegment(input: unknown): string {
  const raw = String(input || "").trim();
  if (!raw) return "";
  if (/^[A-Za-z0-9._~-]+$/.test(raw)) return raw;
  return cmsSlugify(raw);
}

/**
 * News channel slugs that get their own page. The SPA can filter on any value
 * in the record's category field, but the prerender only emits pages for these
 * four - and none in Chinese. A channel crumb must therefore be linked only
 * when the page exists, or it is a 404 one click from the article.
 */
const NEWS_CHANNEL_PAGE_SLUGS = ["brand_news", "industry", "new_product", "science"];

function guideTopicCategory(guide: CmsGuide): string {
  const topic = String(guide.taxonomy?.topicCategory || guide.category || "").trim();
  return topic || "beginner";
}

/**
 * The guide's product category, in the GUIDE vocabulary (stroller / balance /
 * bicycle / scooter / electric_car) — the same string the category axis of the
 * URL uses. Three vocabularies coexist in this codebase (see the note in
 * src/lib/guidesCategoryTopic.ts); this is the only one the composite pages
 * speak, so anything comparing a guide to a URL segment must come through here.
 */
function guideProductCategory(guide: CmsGuide): string {
  return String(guide.taxonomy?.productCategory || "").trim().toLowerCase();
}

/**
 * Topic id of the channel page that actually EXISTS for a raw CMS topic value,
 * or null when none was built. normalizeGuidesTopicId() falls back to
 * "beginner" so keyword lookups never go empty, but a breadcrumb must not point
 * at a page nobody rendered: "best" guides have no channel page, and no Chinese
 * topic page is built at all.
 */
function guideChannelPageId(rawTopic: string): GuidesTopicPageId | null {
  const value = String(rawTopic || "").trim().toLowerCase();
  const aliased =
    value === "category_spec" || value === "category_special" ? "special" : value;
  return (GUIDES_TOPIC_PAGE_IDS as string[]).includes(aliased)
    ? (aliased as GuidesTopicPageId)
    : null;
}

function guideRoutePath(guide: CmsGuide): string | null {
  const slug = String(guide.slug || "").trim() || cmsSlugify(guide.en?.title || guide.zh?.title || guide.id);
  const topic = guideTopicCategory(guide);
  if (!slug) return null;
  return `/guides/${topic}/${slug}`;
}

/** Mirrors the Worker's deriveContentPath() for the news collection. */
function newsRoutePath(item: CmsNews): string | null {
  const channel = cmsRouteSegment(item.category || item.subtype) || "industry";
  const slug =
    cmsRouteSegment(item.slug) ||
    cmsRouteSegment(item.id) ||
    cmsSlugify(item.en?.title || item.zh?.title || item.id);
  if (!slug) return null;
  return `/news/${channel}/${slug}`;
}

const NEWS_CATEGORY_LABELS: Record<string, string> = {
  industry: "Industry Trends",
  new_product: "New Products",
  brand_news: "Brand News",
  science: "Science & Safety",
};

/**
 * Mirrors the Worker's capSlug() and the frontend's capSlugText()
 * (src/lib/evaluationSlug.ts): en.title -> zh.title -> record slug -> title,
 * word-boundary capped at 60 chars. All three must stay in lockstep so the
 * sitemap, the prerendered raw HTML and the hydrated SPA resolve the same URL.
 */
function cmsCapSlug(input: unknown, maxChars = 60): string {
  const base = cmsSlugify(input);
  if (!base || base === "item") return "";
  if (base.length <= maxChars) return base;
  const cut = base.slice(0, maxChars);
  const lastDash = cut.lastIndexOf("-");
  return lastDash > 20 ? cut.slice(0, lastDash) : cut;
}

/** Machine-generated identifier slugs that must never become a canonical URL. */
function isMachineIdSlug(input: string): boolean {
  return /^(ev[_-]?\d+|eval-|item)$/.test(input);
}

function evaluationRoutePath(item: CmsEvaluation): string | null {
  const reviewType = cmsSlugify(item.type || "single") || "single";
  const slug =
    cmsCapSlug(item.en?.title) ||
    cmsCapSlug(item.zh?.title) ||
    cmsCapSlug(item.slug) ||
    cmsCapSlug(item.title);
  if (!slug || isMachineIdSlug(slug)) return null;
  return `/reviews/${reviewType}/${slug}`;
}

function newsCategoryLabel(item: CmsNews): string {
  const key = String(item.category || "").trim();
  return NEWS_CATEGORY_LABELS[key] || key.replace(/_/g, " ") || "Industry Trends";
}

function pickText(...values: Array<string | undefined>): string {
  for (const value of values) {
    const text = String(value || "").trim();
    if (text) return text;
  }
  return "";
}

/**
 * Chinese labels for the /zh edition of the article pages (2026-10-24).
 * The /zh URLs exist so the Chinese guide and news content can be indexed at
 * all: until then the language was client state, and a crawler only ever saw
 * the English page.
 */
const ZH_ARTICLE_LABELS = {
  guidesHub: "选购指南",
  newsHub: "新闻资讯",
  shortAnswer: "简短答案",
  relatedReviews: "相关评测",
  relatedGuides: "相关中文指南",
  productsMentioned: "本篇提到的商品",
  productBlurb: "实验室评分、完整参数与安全检查清单。",
  published: "发布于",
  by: "作者",
  continueGuides: "继续浏览",
  continueNews: "继续浏览全部新闻",
  clusterNav: "相关选购专题",
  topicLabels: {
    beginner: "新手入门",
    scenario: "骑行场景",
    budget: "预算选购",
    risk: "安全与风险",
    maintenance: "维护保养",
    special: "额外支持",
    best: "精选榜单",
  } as Record<string, string>,
  channelLabels: {
    industry: "行业趋势",
    new_product: "新品发布",
    science: "科学与安全",
    brand_news: "品牌动态",
  } as Record<string, string>,
};

/**
 * Chinese edition of the two article hubs (/zh/guides, /zh/news).
 *
 * The Chinese guide and news bodies already exist in the CMS (zh.title,
 * zh.summary, zh.content). Until now they were unreachable: the language was
 * client state, so a crawler only ever saw the English page. These hubs give
 * the Chinese corpus an indexable front door, and the detail pages below them
 * are the actual long-tail assets.
 */
function renderZhHub(
  kind: "guides" | "news",
  items: Array<{ title: string; summary: string; meta: string; path: string; image: string; mod?: string }>,
): RoutePage {
  const isGuides = kind === "guides";
  const enRoute = isGuides ? "/guides" : "/news";
  const route = zhRoutePath(enRoute);
  const h1 = isGuides ? GUIDES_WIZARD_H1.zh : (getPageCopy("zh").news.heroTitle || "童车行业最新资讯");
  const intro = isGuides
    ? ZH_HUB_INTRO.guides
    : ZH_HUB_INTRO.news;
  const countLabel = isGuides ? `共 ${items.length} 篇中文指南。` : `共 ${items.length} 篇中文资讯。`;
  const cards = items
    .map(
      (item) => `
        <section class="article-card" style="padding: 14px 0; border-top: 1px solid #f1f5f9; display: flex; gap: 16px; align-items: flex-start;">
          ${item.image ? `<a class="article-card-thumb" href="${escapeHtml(item.path)}" style="display: block;">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" width="800" height="800" loading="lazy" decoding="async" style="width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain; border-radius: 10px; display: block;" />
          </a>` : ""}
          <div style="flex: 1 1 auto; min-width: 0;">
            <h2 style="margin: 0 0 8px; font-size: 1.05rem;"><a href="${escapeHtml(item.path)}">${escapeHtml(item.title)}</a></h2>
            <p style="margin: 0 0 8px; color: #334155;">${escapeHtml(item.summary)}</p>
            <p style="margin: 0; font-size: 0.88rem; color: #64748b;">${escapeHtml(item.meta)}</p>
          </div>
        </section>`,
    )
    .join("");

  // The hub date follows the cards it lists: datePublished from the oldest
  // publication the cards print, dateModified from the newest last write they
  // carry (`item.mod`). Taking items[0] and items[last] made both depend on
  // card order instead: on 2026-11-06 /zh/guides said 2026-10-24 while one of
  // its own cards had been rewritten on 2026-10-27.
  const hubCardDates = items
    .flatMap((item) => String(item.meta || "").match(/\d{4}-\d{2}-\d{2}/g) || [])
    .sort();
  const hubModDates = items
    .map(
      (item) =>
        (String(item.mod || "").match(/\d{4}-\d{2}-\d{2}/) || [])[0] ||
        (String(item.meta || "").match(/\d{4}-\d{2}-\d{2}/g) || []).slice(-1)[0],
    )
    .filter((stamp): stamp is string => Boolean(stamp))
    .sort();
  const hubDates = hubCardDates.length
    ? {
        published: hubCardDates[0],
        modified: hubModDates.length ? hubModDates[hubModDates.length - 1] : hubCardDates[hubCardDates.length - 1],
      }
    : { published: FALLBACK_PAGE_DATE, modified: FALLBACK_PAGE_DATE };

  return {
    route,
    title: isGuides ? "中文选购指南" : "中文资讯",
    description: intro.slice(0, 155),
    h1,
    skipLeadDescription: true,
    alternates: languageAlternates(enRoute),
    body: `
      <section style="padding: 22px 0;">
        <p style="margin: 0 0 14px; font-size: 1.05rem; color: #334155;">${escapeHtml(intro)}</p>
        <p style="margin: 0 0 14px; font-size: 0.88rem; color: #475569; font-weight: 600;">${escapeHtml(countLabel)} 英文版见 <a href="${escapeHtml(enRoute)}">${isGuides ? "英文指南库" : "英文资讯"}</a>。</p>
      </section>
      ${isGuides ? renderZhGuideCategoryNavHtml() : ""}
      <section style="padding: 6px 0 18px; border-top: 1px solid #e2e8f0;">
        ${cards}
      </section>
    `,
    jsonLd: [
      hubBreadcrumbSchema(
        `${PUBLIC_SITE_BASE}${route}`,
        isGuides ? ZH_ARTICLE_LABELS.guidesHub : ZH_ARTICLE_LABELS.newsHub,
        "首页",
      ),
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: h1,
        url: `${PUBLIC_SITE_BASE}${route}`,
        description: intro.slice(0, 155),
        inLanguage: "zh-CN",
        author: { "@type": "Organization", name: "BalanceBikeToddler Editorial Team" },
        datePublished: hubDates.published,
        dateModified: hubDates.modified,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: items.length,
          itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.title,
            url: `${PUBLIC_SITE_BASE}${item.path}`,
          })),
        },
      },
    ],
  };
}

/**
 * BreadcrumbList for a section hub (Home > section).
 *
 * The homepage used to declare hreflang alternates for its three currency
 * views (?currency=USD|GBP|EUR). Those URLs serve the same HTML whose
 * canonical points back at "/", so Google was being pointed at targets that
 * canonicalize elsewhere - the hreflang anti-pattern it ignores - for pages
 * that are not distinct editions of anything (only the displayed currency
 * changes, client side). The homepage has no language edition either, so it
 * now declares no alternates at all; alternates exist exactly where a real
 * translated edition exists (the guides/news families, see
 * languageAlternates).
 */
function hubBreadcrumbSchema(
  canonical: string,
  sectionLabel: string,
  homeLabel = "Home",
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: homeLabel, item: `${PUBLIC_SITE_BASE}/` },
      { "@type": "ListItem", position: 2, name: sectionLabel, item: canonical },
    ],
  };
}

/** /zh/<path> — the Chinese edition of an English route. */
function zhRoutePath(enPath: string): string {
  if (!enPath || !enPath.startsWith("/")) return enPath;
  if (enPath === "/") return "/zh";
  return `/zh${enPath}`;
}

/**
 * hreflang alternates for a route that has a Chinese edition: both editions
 * are self-canonical and point at each other, with x-default on the English
 * URL (the language a cold visitor gets).
 */
function languageAlternates(enPath: string): Array<{ hreflang: string; href: string }> {
  const en = `${PUBLIC_SITE_BASE}${enPath}`;
  const zh = `${PUBLIC_SITE_BASE}${zhRoutePath(enPath)}`;
  return [
    { hreflang: "en", href: en },
    { hreflang: "zh", href: zh },
    { hreflang: "x-default", href: en },
  ];
}

/** Ultimate fallback for listing-page dates when no dated content exists. */
const FALLBACK_PAGE_DATE = "2026-08-15";

function isoDay(value: unknown): string {
  const text = String(value || "").trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
}

/**
 * Derive a listing page's datePublished / dateModified from the items it lists:
 * published = earliest item date, modified = latest item modification. Listing
 * pages used to hardcode 2026-08-15, which went stale the moment newer content
 * shipped (a /news hub full of October stories still claimed an August publish
 * date in both the byline and the JSON-LD).
 */
function deriveListingDates(rows: Array<{ pub: string; mod: string }>): { published: string; modified: string } {
  const clean = rows
    .map((r) => ({ pub: isoDay(r.pub), mod: isoDay(r.mod) }))
    .filter((r) => r.pub || r.mod)
    .map((r) => ({ pub: r.pub || r.mod, mod: r.mod || r.pub }));
  if (!clean.length) return { published: FALLBACK_PAGE_DATE, modified: FALLBACK_PAGE_DATE };
  return {
    published: clean.map((r) => r.pub).sort()[0],
    modified: clean.map((r) => r.mod).sort()[clean.length - 1],
  };
}

// CMS snapshots: every successful fetch overwrites a local snapshot, and the
// snapshot is committed to the repo (2026-10-23).
//
// Why committed: the D1 free tier's 5M daily row-read limit runs out
// regularly, and when it does every /api/cms/* read returns HTTP 500. A
// Cloudflare Pages build that depends purely on the live CMS then aborts
// ("products CMS fetch returned 0 records") and NOTHING is deployed — which
// is how the 2026-10-23 ride-on deploy failed while the local build succeeded
// (the local build had a snapshot on disk).
//
// Freshness: the snapshot carries the UTC timestamp of its last successful
// fetch in a sibling .meta.json. A snapshot older than SNAPSHOT_MAX_AGE_HOURS
// is not trusted — the build still uses it rather than deploying nothing, but
// it says so loudly, and a missing/stale snapshot plus a dead CMS still aborts
// the build rather than shipping an SPA-only dist.
const CMS_SNAPSHOT_DIR = path.resolve("scripts", "cms-snapshots");
const SNAPSHOT_MAX_AGE_HOURS = 72;

type CmsSnapshotMeta = { fetchedAt?: string };

async function readCmsSnapshotMeta(collection: string): Promise<CmsSnapshotMeta | null> {
  try {
    const raw = await readFile(path.join(CMS_SNAPSHOT_DIR, `${collection}.meta.json`), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as CmsSnapshotMeta;
  } catch {
    // no meta
  }
  return null;
}

/** Age of a snapshot in hours, or null when it cannot be determined. */
async function cmsSnapshotAgeHours(collection: string): Promise<number | null> {
  const meta = await readCmsSnapshotMeta(collection);
  const fetchedAt = meta?.fetchedAt;
  if (!fetchedAt) return null;
  const ts = Date.parse(fetchedAt);
  if (Number.isNaN(ts)) return null;
  return (Date.now() - ts) / 3_600_000;
}

async function writeCmsSnapshotMeta(collection: string): Promise<void> {
  try {
    await mkdir(CMS_SNAPSHOT_DIR, { recursive: true });
    await writeFile(
      path.join(CMS_SNAPSHOT_DIR, `${collection}.meta.json`),
      JSON.stringify({ fetchedAt: new Date().toISOString() }, null, 2),
    );
  } catch (error) {
    console.warn(`[prerender] failed to write ${collection} snapshot meta: ${(error as Error).message}`);
  }
}

async function readCmsSnapshot<T>(collection: string): Promise<T[] | null> {
  try {
    const raw = await readFile(path.join(CMS_SNAPSHOT_DIR, `${collection}.json`), "utf8");
    const rows: unknown = JSON.parse(raw);
    if (Array.isArray(rows)) {
      return rows.filter((row): row is T => Boolean(row) && typeof row === "object");
    }
  } catch {
    // no snapshot
  }
  return null;
}

async function writeCmsSnapshot(collection: string, records: unknown[]): Promise<void> {
  try {
    await mkdir(CMS_SNAPSHOT_DIR, { recursive: true });
    await writeFile(path.join(CMS_SNAPSHOT_DIR, `${collection}.json`), JSON.stringify(records));
    await writeCmsSnapshotMeta(collection);
  } catch (error) {
    console.warn(`[prerender] failed to write ${collection} snapshot: ${(error as Error).message}`);
  }
}

async function fetchHubMediaMap(): Promise<Record<string, HubRichMediaBlock[]>> {
  const url = `${CMS_BASE_URL}/api/cms/hub_media`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const response = await fetch(url, { headers: { Accept: "application/json" }, signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = (await response.json()) as { data?: Record<string, unknown[]> };
      const map = payload?.data || {};
      console.log(`[prerender] hub rich-media map: ${Object.keys(map).length} hub(s) with media (attempt ${attempt})`);
      return map as Record<string, HubRichMediaBlock[]>;
    } catch (error) {
      if (attempt < 4) {
        console.warn(`[prerender] hub_media fetch attempt ${attempt} failed (${(error as Error).message}); retrying...`);
        await new Promise((resolve) => setTimeout(resolve, Math.min(2000 * attempt, 8000)));
        continue;
      }
      console.warn(`[prerender] hub_media fetch failed; building without baked rich media.`);
      return {};
    }
  }
  return {};
}

async function fetchPublishedCollection<T>(collection: string): Promise<T[]> {
  const url = `${CMS_BASE_URL}/api/cms/${collection}?onlyPublished=1`;
  // Transient CMS/CDN fetch failures previously caused silent schema
  // degradation (e.g. reviewRating dropped for every page whose product join
  // ran against an empty map). With 4 collections fetched per build, a ~30%
  // per-collection failure rate made "at least one degraded" the norm —
  // retry hard (8 attempts, capped backoff) before degrading.
  const attempts = 8;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload: unknown = await response.json();
      const rows = Array.isArray(payload)
        ? payload
        : Array.isArray((payload as { data?: unknown })?.data)
          ? ((payload as { data: unknown[] }).data as unknown[])
          : [];
      const records = rows.filter((row): row is T => Boolean(row) && typeof row === "object");
      console.log(`[prerender] ${records.length} published ${collection} record(s) from ${url}${attempt > 1 ? ` (attempt ${attempt})` : ""}`);
      await writeCmsSnapshot(collection, records);
      return records;
    } catch (error) {
      if (attempt < attempts) {
        console.warn(`[prerender] ${collection} fetch attempt ${attempt} failed (${(error as Error).message}); retrying...`);
        await new Promise((resolve) => setTimeout(resolve, Math.min(2000 * attempt, 8000)));
        continue;
      }
      // Fall back to the committed snapshot. This is the DEFAULT, not an
      // opt-in: the Cloudflare Pages build has no way to set an env var, and
      // the D1 free tier runs out of row reads often enough that an opt-in
      // fallback meant the deploy simply never happened.
      const snapshot = await readCmsSnapshot<T>(collection);
      if (snapshot && snapshot.length > 0) {
        const ageHours = await cmsSnapshotAgeHours(collection);
        const ageText = ageHours === null ? "unknown age" : `${ageHours.toFixed(1)}h old`;
        const stale = ageHours !== null && ageHours > SNAPSHOT_MAX_AGE_HOURS;
        console.warn(
          `[prerender] could not reach ${url} after ${attempts} attempts (${(error as Error).message}); ` +
            `USING SNAPSHOT with ${snapshot.length} ${collection} record(s) (${ageText}` +
            `${stale ? `, OLDER than the ${SNAPSHOT_MAX_AGE_HOURS}h limit` : ""}).`,
        );
        return snapshot;
      }
      console.warn(
        `[prerender] could not reach ${url} after ${attempts} attempts (${(error as Error).message}); falling back to bundled data.`,
      );
      return [];
    }
  }
  return [];
}

async function fetchPublishedGuides(): Promise<CmsGuide[]> {
  return fetchPublishedCollection<CmsGuide>("guides");
}

async function fetchPublishedNews(): Promise<CmsNews[]> {
  return fetchPublishedCollection<CmsNews>("news");
}

async function fetchPublishedEvaluations(): Promise<CmsEvaluation[]> {
  return fetchPublishedCollection<CmsEvaluation>("evaluations");
}

async function fetchPublishedProducts(): Promise<CmsProductLite[]> {
  return fetchPublishedCollection<CmsProductLite>("products");
}

/* ------------------------------------------------------------------ *
 * CMS settings (section-page SEO)
 *
 * The structural pages (home/products/reviews/guides/news/about) resolve
 * their <title>/<meta description> from CMS settings.seo at RUNTIME (SPA),
 * so the prerender must read the same source at build time or the static
 * HTML and the hydrated page publish different TDK — the exact bug audited
 * on 2026-10-15/16. Fetch live settings here (same retry policy as the
 * collections); on outage fall back to the local snapshot when
 * PRERENDER_ALLOW_STALE=1. `npm run data:settings` refreshes the snapshot
 * manually. Both sides then go through resolveSectionRouteSeo() from
 * src/lib/cmsSectionSeo.ts, so there is exactly one resolution chain.
 * ------------------------------------------------------------------ */

type CmsSettingsPayload = CMSSettings & { updatedAt?: string };

/** Unwraps the API envelope ({data:[settings]}) the CMS returns. */
function unwrapCmsSettings(payload: unknown): CmsSettingsPayload | null {
  const candidate =
    payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)
      ? (payload as { data: unknown[] }).data[0]
      : (payload as { data?: unknown } | null)?.data ?? payload;
  if (!candidate || typeof candidate !== "object") return null;
  return candidate as CmsSettingsPayload;
}

async function readCmsSettingsSnapshot(): Promise<CmsSettingsPayload | null> {
  try {
    const raw = await readFile(path.join(CMS_SNAPSHOT_DIR, "settings.json"), "utf8");
    return unwrapCmsSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function writeCmsSettingsSnapshot(payload: unknown): Promise<void> {
  try {
    await mkdir(CMS_SNAPSHOT_DIR, { recursive: true });
    await writeFile(path.join(CMS_SNAPSHOT_DIR, "settings.json"), JSON.stringify(payload));
    await writeCmsSnapshotMeta("settings");
  } catch (error) {
    console.warn(`[prerender] failed to write settings snapshot: ${(error as Error).message}`);
  }
}

async function fetchCmsSettings(): Promise<CmsSettingsPayload | null> {
  // Cache-busted on purpose: the Worker's mutation-triggered edge purge does
  // not cover the settings collection, so a plain GET can serve a copy that
  // predates the last CMS edit for a full TTL — which is exactly how a freshly
  // published reference-cluster list can fail to reach a build. A build must
  // see live data, so it deliberately misses the cache here.
  const url = `${CMS_BASE_URL}/api/cms/settings?cb=${Date.now()}`;
  const attempts = 8;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload: unknown = await response.json();
      const settings = unwrapCmsSettings(payload);
      if (!settings) throw new Error("settings payload empty");
      await writeCmsSettingsSnapshot(payload);
      const seoKeys = Object.keys(settings.seo || {});
      console.log(
        `[prerender] CMS settings from ${url}${attempt > 1 ? ` (attempt ${attempt})` : ""} — ` +
          `section seo: ${seoKeys.join(", ") || "(none)"} | updatedAt: ${settings.updatedAt || "?"}`,
      );
      return settings;
    } catch (error) {
      if (attempt < attempts) {
        console.warn(`[prerender] settings fetch attempt ${attempt} failed (${(error as Error).message}); retrying...`);
        await new Promise((resolve) => setTimeout(resolve, Math.min(2000 * attempt, 8000)));
        continue;
      }
      // Same default-fallback rule as the collections: use the committed
      // settings snapshot rather than dropping the section pages' CMS TDK.
      const snapshot = await readCmsSettingsSnapshot();
      if (snapshot) {
        console.warn(
          `[prerender] could not reach ${url} after ${attempts} attempts (${(error as Error).message}); ` +
            `USING SNAPSHOT settings (updatedAt: ${snapshot.updatedAt || "?"}).`,
        );
        return snapshot;
      }
      console.warn(
        `[prerender] could not reach ${url} after ${attempts} attempts (${(error as Error).message}); ` +
          `section pages keep their bundled TDK (static HTML may drift from the hydrated SPA until the next successful build).`,
      );
      return null;
    }
  }
  return null;
}

/**
 * Overrides the six structural pages' fullTitle/description/keywords with the
 * values the hydrated SPA will publish (CMS settings.seo > defaultSeo). Body
 * copy, H1s and links are untouched — only the <title>/<meta description>/
 * <meta keywords>/og tags and the home WebSite JSON-LD description follow the
 * CMS. Keywords joined the title/description chain on 2026-10-22 (A2): the
 * section routes used to keep the defaultSeo keyword set in the static HTML
 * while hydration published the CMS set, so the two renderers disagreed on
 * /products/ and /reviews/.
 */
const CMS_SECTION_ROUTES: Array<{ route: string; seoKey: string }> = [
  { route: "", seoKey: "home" },
  { route: "/products", seoKey: "products" },
  { route: "/reviews", seoKey: "reviews" },
  { route: "/guides", seoKey: "guides" },
  { route: "/news", seoKey: "news" },
  { route: "/about", seoKey: "about" },
];

function applyCmsSectionSeo(pages: RoutePage[], settings: CmsSettingsPayload | null): number {
  if (!settings) return 0;
  let applied = 0;
  for (const section of CMS_SECTION_ROUTES) {
    const resolved = resolveSectionRouteSeo(settings, section.seoKey, "en");
    const page = pages.find((candidate) => candidate.route === section.route);
    if (!page) {
      console.warn(`[prerender] CMS section seo: no prerendered page for route "${section.route || "/"}" — skipped.`);
      continue;
    }
    page.fullTitle = resolved.title;
    page.description = resolved.description;
    // Keywords follow the same chain (see the RoutePage.keywords doc): an empty
    // resolved set means the CMS entry carries no keywords, so fall back to the
    // DEFAULT-based resolver rather than emitting an empty meta tag.
    page.keywords = resolved.keywords.length > 0
      ? resolved.keywords
      : resolveRouteKeywords(section.route || "/", "en");
    // The home/WebSite JSON-LD description is hardcoded in renderHomePage;
    // keep it in lockstep with the published meta description.
    if (Array.isArray(page.jsonLd)) {
      for (const schema of page.jsonLd) {
        if (schema && typeof schema === "object") {
          const type = (schema as { "@type"?: string })["@type"];
          if (type === "WebSite") {
            (schema as { description?: string }).description = resolved.description;
          }
          // /guides ships a CollectionPage whose name used to be hardcoded
          // ("What does the guide library cover? | BalanceBikeToddler") and
          // drifted from the published <title> — the 2026-10-21 stroller-title
          // fix made that gap visible. The only CollectionPage emitter in this
          // file is renderGuidesPage, so scoping by @type is enough.
          if (type === "CollectionPage") {
            (schema as { name?: string }).name = resolved.title;
          }
        }
      }
    }
    applied += 1;
    console.log(`[prerender] CMS section seo: ${section.route || "/"} -> "${resolved.title}"`);
  }

  // Chinese hubs (/zh/guides, /zh/news) resolve their own TDK from the same
  // CMS chain with lang="zh" — the same values the hydrated SPA publishes for
  // the /zh route, so the two render paths cannot drift.
  for (const zhSection of [
    { route: "/zh/guides", seoKey: "guides" },
    { route: "/zh/news", seoKey: "news" },
  ]) {
    const resolvedZh = resolveSectionRouteSeo(settings, zhSection.seoKey, "zh");
    const zhPage = pages.find((candidate) => candidate.route === zhSection.route);
    if (!zhPage) continue;
    zhPage.fullTitle = resolvedZh.title;
    zhPage.description = resolvedZh.description;
    zhPage.keywords = resolvedZh.keywords.length > 0
      ? resolvedZh.keywords
      : resolveRouteKeywords(zhSection.route, "zh");
    applied += 1;
    console.log(`[prerender] CMS section seo (zh): ${zhSection.route} -> "${resolvedZh.title}"`);
  }
  return applied;
}

/**
 * Pillar->cluster matcher: score published evaluations by how many of their
 * editorial title tokens appear in the guide body. Mirrors the runtime block
 * in GuidesSection so prerendered HTML and the hydrated app agree.
 */
function relatedEvaluationsForGuide(
  guideText: string,
  evaluations: CmsEvaluation[],
  limit = 4,
  lang: "en" | "zh" = "en",
): Array<{ title: string; path: string }> {
  // Ranking + title language live in the shared lib so the hydrated SPA
  // (GuidesSection.tsx) ranks the same records the same way.
  const entries: RelatedReviewEntry[] = evaluations
    .filter((e) => !e.status || e.status === "published")
    .flatMap((e) => {
      const enTitle = String(e.en?.title || e.title || "").trim();
      const zhTitle = String(e.zh?.title || "").trim();
      const type = cmsSlugify(e.type || "single") || "single";
      const slug =
        cmsCapSlug(e.en?.title) || cmsCapSlug(e.zh?.title) || cmsCapSlug(e.slug) || cmsCapSlug(e.title);
      if ((!enTitle && !zhTitle) || !slug || isMachineIdSlug(slug)) return [];
      return [{ enTitle, zhTitle, path: `/reviews/${type}/${slug}` }];
    });
  return rankRelatedReviews(guideText, entries, lang, limit);
}

/**
 * Contextual product-links block shared by guide / news / evaluation detail
 * pages. Matching is token-based against real CMS product fields via the
 * shared relatedProducts lib (same matcher the SPA hydrates with). Renders
 * nothing when no product genuinely matches — never pads with filler.
 */
function relatedProductsHtml(
  text: string,
  products: CmsProductLite[],
  heading: string,
  limit = 3,
  zh = false,
): string {
  if (!products.length) return "";
  // Filter out products with obvious category mismatches (e.g., electric_vehicles-* with categoryId "kids_bikes")
  const consistentProducts = products.filter((p) => hasConsistentProductCategory(p));
  const productsById = new Map(consistentProducts.map((product) => [String(product.id || ""), product]));
  const matched = matchProductsForText(
    text,
    consistentProducts.map((product) => ({
      id: String(product.id || ""),
      name: product.name,
      brand: product.brand,
      category: product.category,
      summary: (product as Record<string, unknown> & { en?: { description?: string } })?.en?.description,
    })),
    limit,
  );
  if (!matched.length) return "";
  const items = matched
    .map((p) => {
      const full = (productsById.get(p.id) || {}) as Record<string, unknown> & {
        id?: string;
        category?: string;
        categoryId?: string;
        name?: string;
        title?: string;
        description?: string;
        zh?: { name?: string };
      };
      const href = `/products/${resolveProductDetailCategorySlug(full)}/${p.id}`;
      // CMS carries a curated zh.name for every product — prefer it on zh
      // pages (same pick as the SPA's translateProduct path), otherwise the
      // block leaks the raw English marketplace title.
      const displayName = String((zh ? full.zh?.name : "") || p.name || p.id).trim();
      const name = escapeHtml(displayName);
      const brand = String(p.brand || "").trim();
      const label = escapeHtml(brand && !displayName.toLowerCase().startsWith(brand.toLowerCase()) ? `${brand} ${displayName}`.trim() : displayName);
      return `<li style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 16px;"><a href="${escapeHtml(href)}" style="color: #c2410c; font-weight: 700; text-decoration: none;">${label}</a><span style="display: block; margin-top: 4px; font-size: 0.85rem; color: #64748b;">${zh ? ZH_ARTICLE_LABELS.productBlurb : `Lab score, full specs &amp; safety checklist for the ${name}.`}</span></li>`;
    })
    .join("");
  return `<section style="padding: 18px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 10px; font-size: 0.95rem; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; color: #94a3b8;">${escapeHtml(heading)}</h2>
        <ul style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px;">${items}</ul>
      </section>`;
}

function renderGuideDetailPage(
  guide: CmsGuide,
  evaluations: CmsEvaluation[] = [],
  products: CmsProductLite[] = [],
  lang: "en" | "zh" = "en",
): RoutePage | null {
  const enRoute = guideRoutePath(guide);
  if (!enRoute) return null;
  const zh = lang === "zh";
  const route = zh ? zhRoutePath(enRoute) : enRoute;

  const title = zh
    ? pickText(guide.zh?.title, guide.en?.title, guide.id)
    : pickText(guide.en?.title, guide.zh?.title, guide.id);
  const summary = zh
    ? pickText(
        guide.zh?.summary,
        guide.seo?.zh?.description,
        guide.en?.summary,
        guide.seo?.en?.description,
        "BalanceBikeToddler 选购指南。",
      )
    : pickText(
        guide.en?.summary,
        guide.seo?.en?.description,
        guide.zh?.summary,
        guide.seo?.zh?.description,
        "BalanceBikeToddler buying guide for families.",
      );
  const content = zh
    ? pickText(guide.zh?.content, guide.en?.content)
    : pickText(guide.en?.content, guide.zh?.content);
  // Guides without an authored summary fall back to the description chain,
  // which for these records lands on the article's own opening paragraph —
  // printing the same paragraph three times on one page. Drop the "Short
  // answer" copy when it merely repeats what the body already leads with.
  const openingParagraph = String(content || "").split(/\n\s*\n/)[0].trim();
  const introRepeatsBody =
    Boolean(summary) &&
    Boolean(openingParagraph) &&
    (openingParagraph.includes(summary) || summary.includes(openingParagraph));
  const summaryIntroHtml = introRepeatsBody
    ? ""
    : `<p style="margin: 0 0 14px; font-size: 1.05rem; color: #334155;"><strong>${zh ? ZH_ARTICLE_LABELS.shortAnswer : "Short answer"}:</strong> ${escapeHtml(summary)}</p>`;
  const relatedReviews = relatedEvaluationsForGuide(
    `${title} ${summary} ${content}`,
    evaluations,
    4,
    zh ? "zh" : "en",
  );
  const relatedProducts = relatedProductsHtml(
    `${title} ${summary} ${content}`,
    products,
    zh ? ZH_ARTICLE_LABELS.productsMentioned : "Products Mentioned in This Guide",
    3,
    zh,
  );
  const relatedReviewsHtml = relatedReviews.length
    ? `<section style="padding: 18px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 10px; font-size: 0.95rem; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; color: #94a3b8;">${zh ? ZH_ARTICLE_LABELS.relatedReviews : "Related Reviews"}</h2>
        <ul style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px;">
          ${relatedReviews
            .map(
              (review) =>
                `<li style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 16px;"><a href="${escapeHtml(review.path)}" style="color: #c2410c; font-weight: 700; text-decoration: none;">${escapeHtml(review.title)}</a></li>`,
            )
            .join("")}
        </ul>
      </section>`
    : "";
  const topic = guideTopicCategory(guide);
  const topicLabel = zh
    ? ZH_ARTICLE_LABELS.topicLabels[topic] || topic
    : topic.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
  // guideTopicCategory() returns the RAW CMS taxonomy, and two of its values
  // have no channel page: "best" (those guides are the commercial cluster, not
  // one of the six topic pages) and every /zh/guides/<topic> URL, because no
  // Chinese topic page is built at all. Linking them anyway put a 404 one click
  // from every article - 114 instances in the 2026-11-03 build. The crumb now
  // collapses to hub > title when the channel page is missing.
  // Guard: node scripts/check-internal-links.mjs.
  const channelId = zh ? null : guideChannelPageId(topic);
  const channelHref = channelId ? `/guides/${channelId}` : null;
  const published = pickText(guide.publishedAt, guide.updatedAt).slice(0, 10) || "2026-08-15";
  // dateModified is the CMS last write, not the publication date. `published`
  // above prefers publishedAt, so using it for dateModified understated every
  // page the CMS had edited after publication: 114 of them on 2026-11-06
  // (audit item 19, median 4 days, max 12). The Review builder below has
  // always read updatedAt first; this is the same rule, not a new one.
  //
  // Per-language since 2026-12-15: the stamp of the body this page actually
  // renders, falling back to the record-level updatedAt for records written
  // before the stamps existed. Reading the record-level value directly is what
  // made every en-only batch advance the Chinese page's dateModified too.
  const modified = pickText(languageModifiedStamp(guide, zh), guide.publishedAt).slice(0, 10) || published;
  const url = `${PUBLIC_SITE_BASE}${route}`;
  const rawImage = pickText(guide.imageUrl);
  const image = toPublicImageUrl(rawImage);
  const imageSize = imageDimensions(rawImage);

  // The article's own FAQ section, parsed out of the body that is about to be
  // rendered. Parsing rather than re-authoring is the point: a Q&A pair cannot
  // exist in the schema and be missing from the page, because both come from
  // the same string. Below FAQ_MIN_QUESTIONS the node is a liability, not a
  // signal, so it is simply not published.
  const faqPairs = extractArticleFaq(content);

  const schemas: Array<Record<string, unknown>> = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: `${PUBLIC_SITE_BASE}/`,
      logo: `${PUBLIC_SITE_BASE}/favicon-512x512.png`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: zh ? ZH_ARTICLE_LABELS.guidesHub : "Guides", item: `${PUBLIC_SITE_BASE}${zh ? "/zh/guides" : "/guides"}` },
        ...(channelHref
          ? [{ "@type": "ListItem", position: 2, name: topicLabel, item: `${PUBLIC_SITE_BASE}${channelHref}` }]
          : []),
        { "@type": "ListItem", position: channelHref ? 3 : 2, name: title, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description: summary,
      url,
      mainEntityOfPage: url,
      inLanguage: zh ? "zh-CN" : "en",
      datePublished: published,
      dateModified: modified,
      articleSection: topicLabel,
      ...(image ? { image: [image] } : {}),
      author: { "@type": "Organization", name: "BalanceBikeToddler Editorial Team" },
      publisher: {
        "@type": "Organization",
        name: "BalanceBikeToddler",
        url: `${PUBLIC_SITE_BASE}/`,
        logo: `${PUBLIC_SITE_BASE}/favicon-512x512.png`,
      },
    },
    ...(faqPairs.length >= FAQ_MIN_QUESTIONS ? [articleFaqSchema(faqPairs)] : []),
  ];

  return {
    route,
    title,
    // A repo-owned <title> override, when one exists for this CMS record.
    // The visible <h1> stays the CMS title; only the tab/search title moves.
    fullTitle: cmsSeoTitleOverride(guide.id, lang),
    description: summary,
    metaDescription: buildArticleMetaDescription({
      summary,
      content,
      lang: zh ? "zh" : "en",
      kind: "guide",
    }),
    skipLeadDescription: introRepeatsBody,
    image: image || undefined,
    // Discover the cover in the initial HTML: it is the above-the-fold LCP
    // element of the article, and the hero currently waits for the parser to
    // reach the <img> after the (large) inline head.
    preloadImage: image || undefined,
    ogType: "article",
    alternates: languageAlternates(enRoute),
    body: `
      ${breadcrumbTrail([
        { name: zh ? ZH_ARTICLE_LABELS.guidesHub : "Guides", href: zh ? "/zh/guides" : "/guides" },
        ...(channelHref ? [{ name: topicLabel, href: channelHref }] : []),
        { name: title },
      ])}
      <section style="padding: 4px 0 18px;">
        <p style="margin: 0 0 10px; font-size: 0.86rem; color: #475569; font-weight: 600;">
          ${zh ? ZH_ARTICLE_LABELS.by : "By"} ${zh ? "BalanceBikeToddler 专家组" : "BalanceBikeToddler Editorial Team"} · <time datetime="${escapeHtml(published)}">${zh ? ZH_ARTICLE_LABELS.published : "Published"} ${escapeHtml(published)}</time>
        </p>
        ${summaryIntroHtml}
      </section>
      ${image ? `<div style="padding: 0 0 18px;"><div class="article-hero" style="margin-left: auto; margin-right: auto; width: 100%; max-width: 560px; background: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px 0 rgb(15 23 42 / 0.05); overflow: hidden; display: flex; align-items: center; justify-content: center; padding: 16px;"><img src="${escapeHtml(image)}" alt="${escapeHtml(title)}"${imageSize ? ` width="${imageSize[0]}" height="${imageSize[1]}"` : ""} loading="eager" fetchpriority="high" decoding="async" style="max-width: 100%; max-height: 100%; height: auto; object-fit: contain; display: block;" /></div></div>` : ""}
      <section style="padding: 6px 0; border-top: 1px solid #e2e8f0;">
        ${renderRichContentHtml(content) || `<p style="margin: 0;">${escapeHtml(summary)}</p>`}
      </section>
      ${relatedReviewsHtml}
      ${relatedProducts}
      ${zh ? (() => {
        // Chinese siblings, from the same generated index the hydrated SPA
        // reads. A ring resolver gives every Chinese guide four Chinese
        // inbound links instead of leaving the tail of each topic orphaned.
        const siblings = relatedZhGuides(route);
        if (!siblings.length) return "";
        return `
      <section style="padding: 22px 0 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">${escapeHtml(ZH_ARTICLE_LABELS.relatedGuides)}</h2>
        <ul style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;">
          ${siblings
            .map(
              (item) =>
                `<li style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px 16px;"><a href="${escapeHtml(item.href)}" style="color:#c2410c;font-weight:700;text-decoration:none;">${escapeHtml(item.title)}</a></li>`,
            )
            .join("")}
        </ul>
      </section>`;
      })() : ""}
      ${/balance[\s_-]*bike|walking bike|平衡车/i.test(`${title} ${summary} ${content}`) ? clusterNavHtml("", zh ? ZH_ARTICLE_LABELS.clusterNav : undefined, zh ? "zh" : "en") : ""}
      <section style="padding: 22px 0 0; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0; font-size: 0.9rem; color: #475569;">${zh ? `${ZH_ARTICLE_LABELS.continueGuides}<a href="/zh/guides">完整指南库</a>。` : `Continue browsing the <a href="/guides">full guide library</a>.`}</p>
      </section>
    `,
    jsonLd: schemas,
  };
}

function renderNewsDetailPage(
  item: CmsNews,
  products: CmsProductLite[] = [],
  lang: "en" | "zh" = "en",
): RoutePage | null {
  const enRoute = newsRoutePath(item);
  if (!enRoute) return null;
  const zh = lang === "zh";
  const route = zh ? zhRoutePath(enRoute) : enRoute;

  const title = zh
    ? pickText(item.zh?.title, item.en?.title, item.id)
    : pickText(item.en?.title, item.zh?.title, item.id);
  const summary = zh
    ? pickText(
        item.zh?.summary,
        item.seo?.zh?.description,
        item.en?.summary,
        item.seo?.en?.description,
        "BalanceBikeToddler 童车行业最新资讯。",
      )
    : pickText(
        item.en?.summary,
        item.seo?.en?.description,
        item.zh?.summary,
        item.seo?.zh?.description,
        "Latest kids mobility news from BalanceBikeToddler.",
      );
  const content = zh
    ? pickText(item.zh?.content, item.en?.content)
    : pickText(item.en?.content, item.zh?.content);
  const channel = enRoute.split("/")[2] || "industry";
  const channelLabel = zh
    ? ZH_ARTICLE_LABELS.channelLabels[String(item.category || "")] || newsCategoryLabel(item)
    : newsCategoryLabel(item);
  // Same rule as the guides crumb: link the channel only when a page was built.
  // Chinese news has a hub (/zh/news) and detail pages but no channel pages.
  const channelHref =
    !zh && NEWS_CHANNEL_PAGE_SLUGS.includes(channel) ? `/news/${channel}` : null;
  const published = pickText(item.publishedAt, item.updatedAt).slice(0, 10) || "2026-08-15";
  // Same rule as the guide Article above: dateModified is the CMS last write,
  // per-language since 2026-12-15.
  const modified = pickText(languageModifiedStamp(item, zh), item.publishedAt).slice(0, 10) || published;
  const url = `${PUBLIC_SITE_BASE}${route}`;
  const rawImage = pickText(item.imageUrl);
  const image = toPublicImageUrl(rawImage);
  const imageSize = imageDimensions(rawImage);

  const schemas: Array<Record<string, unknown>> = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: `${PUBLIC_SITE_BASE}/`,
      logo: `${PUBLIC_SITE_BASE}/favicon-512x512.png`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: zh ? ZH_ARTICLE_LABELS.newsHub : "News", item: `${PUBLIC_SITE_BASE}${zh ? "/zh/news" : "/news"}` },
        ...(channelHref
          ? [{ "@type": "ListItem", position: 2, name: channelLabel, item: `${PUBLIC_SITE_BASE}${channelHref}` }]
          : []),
        { "@type": "ListItem", position: channelHref ? 3 : 2, name: title, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: title,
      description: summary,
      url,
      mainEntityOfPage: url,
      inLanguage: zh ? "zh-CN" : "en",
      datePublished: published,
      dateModified: modified,
      articleSection: channelLabel,
      ...(image ? { image: [image] } : {}),
      author: { "@type": "Organization", name: "BalanceBikeToddler Editorial Team" },
      publisher: {
        "@type": "Organization",
        name: "BalanceBikeToddler",
        url: `${PUBLIC_SITE_BASE}/`,
        logo: `${PUBLIC_SITE_BASE}/favicon-512x512.png`,
      },
    },
  ];

  // Same duplicate-intro guard as the guide template: the lead paragraph under
  // the h1 repeats the body when the CMS article has no authored summary.
  const newsOpeningParagraph = String(content || "").split(/\n\s*\n/)[0].trim();
  const newsIntroRepeatsBody =
    Boolean(summary) &&
    Boolean(newsOpeningParagraph) &&
    (newsOpeningParagraph.includes(summary) || summary.includes(newsOpeningParagraph));

  return {
    route,
    title,
    // Repo-owned <title> override for CMS records whose stored title is a
    // poor tab/search title (e.g. a Chinese record whose title is the whole
    // lede paragraph). The visible <h1> stays the CMS title.
    fullTitle: cmsSeoTitleOverride(item.id, zh ? "zh" : "en"),
    description: summary,
    metaDescription:
      cmsSeoDescriptionOverride(item.id, zh ? "zh" : "en") ||
      buildArticleMetaDescription({
        summary,
        content,
        lang: zh ? "zh" : "en",
        kind: "news",
      }),
    skipLeadDescription: newsIntroRepeatsBody,
    image: image || undefined,
    preloadImage: image || undefined,
    ogType: "article",
    alternates: languageAlternates(enRoute),
    body: `
      ${breadcrumbTrail([
        { name: zh ? ZH_ARTICLE_LABELS.newsHub : "News", href: zh ? "/zh/news" : "/news" },
        ...(channelHref ? [{ name: channelLabel, href: channelHref }] : []),
        { name: title },
      ])}
      ${image ? `<figure class="article-hero" style="margin: 0 0 18px; margin-left: auto; margin-right: auto; width: 100%; max-width: 560px; background: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px 0 rgb(15 23 42 / 0.05); overflow: hidden; display: flex; align-items: center; justify-content: center; padding: 16px;">
        <img src="${escapeHtml(image)}" alt="${escapeHtml(title)}"${imageSize ? ` width="${imageSize[0]}" height="${imageSize[1]}"` : ""} loading="eager" fetchpriority="high" decoding="async" style="max-width: 100%; max-height: 100%; height: auto; object-fit: contain; display: block;" />
      </figure>` : ""}
      <section style="padding: 4px 0 18px;">
        <p style="margin: 0 0 10px; font-size: 0.86rem; color: #475569; font-weight: 600;">
          ${zh ? ZH_ARTICLE_LABELS.by : "By"} ${zh ? "BalanceBikeToddler 专家组" : "BalanceBikeToddler Editorial Team"} · <time datetime="${escapeHtml(published)}">${zh ? ZH_ARTICLE_LABELS.published : "Published"} ${escapeHtml(published)}</time>
        </p>
        <p style="margin: 0 0 14px; font-size: 1.05rem; color: #334155;"><strong>${zh ? ZH_ARTICLE_LABELS.shortAnswer : "Short answer"}:</strong> ${escapeHtml(summary)}</p>
      </section>
      <section style="padding: 6px 0; border-top: 1px solid #e2e8f0;">
        ${renderRichContentHtml(content) || `<p style="margin: 0;">${escapeHtml(summary)}</p>`}
      </section>
      ${renderNewsVisualEnrichmentHtml(item.slug || item.id, zh ? "zh" : "en")}
      ${relatedProductsHtml(`${title} ${summary} ${content}`, products, zh ? ZH_ARTICLE_LABELS.productsMentioned : "Related Products", 3, zh)}
      <section style="padding: 22px 0 0; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0; font-size: 0.9rem; color: #475569;">${zh ? `继续阅读最新<a href="/zh/news">新闻</a>，或浏览<a href="/zh/guides">指南库</a>。` : `Continue reading the <a href="/news">latest news</a> or browse the <a href="/guides">guide library</a>.`}</p>
      </section>
    `,
    jsonLd: schemas,
  };
}

/**
 * Resolves a CMS product for an evaluation reference. Mirrors the runtime
 * matcher in EvaluationsSection: exact id match first, then ASIN tail match
 * (e.g. evaluation productId "stroller-b07jr8ty2q" matches product id
 * "stroller-b07jr8ty2q" or a tail ASIN collision), and follows the shared
 * review-reference resolver (prune survivors + explicit aliases) so the
 * review's linked product, FAQ facts and itemReviewed agree.
 */
function resolvePrerenderProduct(
  rawId: string | undefined,
  productMap: Map<string, CmsProductLite>,
): CmsProductLite | null {
  if (!productMap.size) return null;
  return resolveReviewReferenceProduct(rawId, productMap.values());
}

function renderEvaluationDetailPage(
  item: CmsEvaluation,
  productMap: Map<string, CmsProductLite> = new Map(),
): RoutePage | null {
  if (String(item.status || "").trim() && item.status !== "published") return null;
  const route = evaluationRoutePath(item);
  if (!route) return null;

  const isCompare = String(item.type || "").trim().toLowerCase() === "compare";
  const langModel = (item.en?.title ? item.en : item.zh) || item.en || item.zh || {};
  const title = pickText(item.en?.title, item.zh?.title, item.id);
  const verdict = pickText(item.en?.verdict, item.zh?.verdict);
  const pros = (langModel as { pros?: string[] }).pros || [];
  const cons = (langModel as { cons?: string[] }).cons || [];
  const url = `${PUBLIC_SITE_BASE}${route}`;
  const image = toPublicImageUrl(pickText(item.imageUrl));
  const published = pickText(item.publishedAt, item.updatedAt).slice(0, 10) || "2026-08-15";
  const reviewTypeLabel = isCompare ? "Comparison Reviews" : "Single Reviews";

  const prosHtml = pros.length
    ? `<ul>${pros.map((pro) => `<li>${escapeHtml(String(pro))}</li>`).join("")}</ul>`
    : "";
  const consHtml = cons.length
    ? `<ul>${cons.map((con) => `<li>${escapeHtml(String(con))}</li>`).join("")}</ul>`
    : "";

  const testedProducts = (
    isCompare
      ? (item.productIds || []).map((rawId) => resolvePrerenderProduct(String(rawId), productMap))
      : [resolvePrerenderProduct(item.productId, productMap)]
  ).filter((p): p is CmsProductLite => Boolean(p));
  // Comparisons with no resolvable productIds keep the token-match fallback so
  // the page still links the products it compares. Single reviews do NOT: a
  // token match on "WEIZE helmet" / "Graco TurboBooster" surfaced a different
  // product (a BMX bike / an Extend2Fit seat) as "Tested Product" and fed its
  // age range into the FAQ. When the catalogue has no record, the honest
  // output is no product link and no product-derived FAQ fact.
  const fallbackProducts = isCompare && !testedProducts.length
    ? matchProductsForText(
        `${title} ${verdict}`,
        productMap.size
          ? Array.from(productMap.values()).map((product) => ({
              id: String(product.id || ""),
              name: product.name,
              brand: product.brand,
              category: product.category,
            }))
          : [],
        3,
      )
    : [];
  const linkedProducts = testedProducts.length ? testedProducts : fallbackProducts;
  // The reviewed product record feeds the review FAQ (age / price / rated
  // load), the overall score shown beside the dimension scores, and the
  // itemReviewed Product node. Resolved from the review's own reference ONLY:
  // never from the token-match fallback, so a wrong match cannot leak facts.
  const reviewSubjectProduct = isCompare
    ? null
    : resolvePrerenderProduct(item.productId, productMap);
  // Scores table and FAQ belong to single-product reviews only: a comparison
  // page's score field describes several products, and a "is X worth buying"
  // question would name only the first of them.
  const reviewScores = isCompare ? [] : reviewScoreRows(item.scores);
  const reviewOverall = isCompare ? null : reviewFaqOverallScore(reviewScores, reviewSubjectProduct);
  const reviewFaqs = isCompare
    ? []
    : buildReviewFaqs({
        evaluation: item,
        product: reviewSubjectProduct,
      });

  const schemas: Array<Record<string, unknown>> = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: `${PUBLIC_SITE_BASE}/`,
      logo: `${PUBLIC_SITE_BASE}/favicon-512x512.png`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Reviews", item: `${PUBLIC_SITE_BASE}/reviews` },
        { "@type": "ListItem", position: 2, name: reviewTypeLabel, item: `${PUBLIC_SITE_BASE}/reviews/${isCompare ? "compare" : "single"}` },
        { "@type": "ListItem", position: 3, name: title, item: url },
      ],
    },
    isCompare
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: title,
          numberOfItems: item.productIds?.length || 0,
          mainEntityOfPage: url,
          url,
        }
      : {
          "@context": "https://schema.org",
          "@type": "Review",
          name: title,
          reviewBody: verdict || title,
          inLanguage: "en",
          datePublished: published,
          dateModified: pickText(item.updatedAt, item.publishedAt).slice(0, 10) || published,
          ...(image ? { image: [image] } : {}),
          author: { "@type": "Organization", name: EDITORIAL_TEAM_NAME },
          mainEntityOfPage: url,
          url,
          itemReviewed: (() => {
            const product = reviewSubjectProduct;
            // Image: the catalogue record's own image travels through the same
            // responsive rewrite every page image gets. When the evaluation
            // references no resolvable catalogue row (5 reviews: the two
            // car-seat/UTV reviews, Mompush Lithe V2, WEIZE helmet, Evenflo
            // Pivot NXT — audit H5), the Review's own hero image is the honest
            // fallback: it is the image the page visibly shows, and the Product
            // node otherwise ships without one at all.
            const productImageRaw =
              (product ? toAbsoluteMediaUrl(pickText(product.imageUrl)) : "") ||
              image ||
              "";
            // First-party derivative: same rule as the product page's
            // schemaImage — the catalogue imageUrl still lives on the legacy
            // store host, and the static build already ships an 800px WebP of
            // it under /images/derived/. Pointing itemReviewed at that
            // derivative drops the schema's dependency on the old brand domain
            // (audit H5/M12). Dead inventory URLs map to a placeholder
            // derivative and keep the original instead of advertising one.
            const productImageRecord = responsiveImageFor(productImageRaw);
            const productImage =
              productImageRecord && productImageRecord.fallback && !productImageRecord.src.includes("placeholder")
                ? `${PUBLIC_SITE_BASE}${productImageRecord.src}`
                : productImageRaw;
            // Same shared brand resolver as the product page, so a review's
            // structured data names the brand the product page names. Reading
            // `product.brand` directly shipped "Radio" here while the product
            // page correctly said "Radio Flyer".
            const brandName = product
              ? resolveProductBrand(
                  product as Parameters<typeof resolveProductBrand>[0],
                  pickText(product.en?.brandText, product.brand),
                )
              : "";
            // The product the review is about, named the same way the visible
            // FAQ and score label name it (reviewSubjectName: override names,
            // product name, else title). Without a catalogue record the old
            // fallback used the raw page title, which kept the trailing
            // "Review" ("WEIZE Kids Bikes Helmet Review").
            const reviewedName =
              String(product?.name || "").trim() ||
              reviewSubjectName(
                item as unknown as Parameters<typeof reviewSubjectName>[0],
                null,
              ) ||
              title;
            // Marketplace rating: only when the resolved record carries a
            // rating AND a review count that survives the plausibility gate —
            // the identical rule the product page uses (productRatingValue +
            // credibleReviewCount). A review page whose itemReviewed is the
            // product it tests should show the same star data as that
            // product's page; where the count is missing or implausible (audit
            // H3 13 rows, 36 no-score rows) we emit nothing rather than a
            // fabricated ratingCount.
            const ratingValue = product ? resolveProductRatingValue(product) : null;
            const ratingCount = product
              ? credibleReviewCount(resolveProductReviewCount(product))
              : null;
            const aggregateRating = ratingValue && ratingCount
              ? {
                  "@type": "AggregateRating",
                  ratingValue: Number(ratingValue.toFixed(2)),
                  bestRating: 5,
                  worstRating: 1,
                  ratingCount,
                }
              : null;
            // Google's Product snippet rule: a Product node must carry at least
            // one of offers / review / aggregateRating, and offers are forbidden
            // site-wide. When the catalogue record has no usable marketplace
            // rating (TurboBooster: no record; WEIZE helmet: the only helmet row
            // is a different product), the Product carries a nested editorial
            // review instead — the same verdict, 10-point overall score and
            // editorial-desk author the page visibly shows and the outer Review
            // repeats. No rating is invented.
            const itemReviewedReview =
              aggregateRating
                ? null
                : buildItemReviewedEditorialReview({
                    reviewBody: verdict || title,
                    ratingValue: reviewOverall,
                    url,
                    datePublished: published,
                  });
            return {
              "@type": "Product",
              name: reviewedName,
              ...(brandName ? { brand: { "@type": "Brand", name: brandName } } : {}),
              ...(productImage ? { image: [productImage] } : {}),
              ...(aggregateRating ? { aggregateRating } : {}),
              ...(itemReviewedReview ? { review: itemReviewedReview } : {}),
              // A merged product's detail URL 301s to this review. Pointing
              // itemReviewed at it would publish a self-referential 301 in
              // structured data, so keep the canonical review URL here.
              url: product && !isMergedProductId(String(product.id))
                ? `${PUBLIC_SITE_BASE}/products/${resolveProductDetailCategorySlug(product as Record<string, unknown>)}/${product.id}`
                : url,
            };
          })(),
          // Rating: the product's stored overall score when there is one, else
          // the mean of the review's own published dimension scores (the same
          // `reviewOverall` the visible "Overall" row prints). Reading only the
          // stored score dropped reviewRating on 5 review pages that visibly
          // publish 8.4 / 7.5 / 8.8 / 8.1 / 8.2 — audit H5.
          reviewRating: (() => {
            const score = reviewOverall;
            return typeof score === "number" && score > 0
              ? {
                  "@type": "Rating",
                  ratingValue: Math.round(score * 10) / 10,
                  bestRating: 10,
                  worstRating: 1,
                }
              : undefined;
          })(),
        },
  ];
  if (reviewFaqs.length >= FAQ_MIN_QUESTIONS) {
    schemas.push(faqPageSchema(reviewFaqs));
  }

  const reviewScoresHtml = reviewScores.length
    ? `<section style="padding: 18px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">Review scores</h2>
        <table style="width: 100%; max-width: 420px; border-collapse: collapse; font-size: 0.95rem; color: #334155;">
          <tbody>
            ${reviewScores
              .map(
                (row) =>
                  `<tr><th scope="row" style="text-align: left; padding: 6px 0; font-weight: 600;">${escapeHtml(row.label)}</th><td style="text-align: right; padding: 6px 0; font-weight: 800; color: #0f172a;">${escapeHtml(String(row.score))} / 10</td></tr>`,
              )
              .join("")}
            ${
              reviewOverall !== null
                ? `<tr><th scope="row" style="text-align: left; padding: 8px 0 0; border-top: 1px solid #e2e8f0; font-weight: 900; color: #0f172a;">Overall</th><td style="text-align: right; padding: 8px 0 0; border-top: 1px solid #e2e8f0; font-weight: 900; color: #0f172a;">${escapeHtml(String(reviewOverall))} / 10</td></tr>`
                : ""
            }
          </tbody>
        </table>
      </section>`
    : "";
  const reviewFaqHtml = reviewFaqs.length >= FAQ_MIN_QUESTIONS
    ? `<section style="padding: 18px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">Frequently asked questions</h2>
        ${reviewFaqs
          .map(
            (faq) =>
              `<h3 style="margin: 14px 0 4px; font-size: 1.02rem; color: #0f172a;">${escapeHtml(faq.q)}</h3><p style="margin: 0; color: #334155;">${escapeHtml(faq.a)}</p>`,
          )
          .join("")}
      </section>`
    : "";
  const testedProductsHtml = linkedProducts.length
    ? `<section style="padding: 18px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 10px; font-size: 0.95rem; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; color: #94a3b8;">${isCompare ? "Products in This Comparison" : "Tested Product"}</h2>
        <ul style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px;">
          ${linkedProducts
            .map((p) => {
              const name = String(p.name || p.id).trim();
              const brand = String(p.brand || "").trim();
              const label =
                brand && !name.toLowerCase().startsWith(brand.toLowerCase())
                  ? `${brand} ${name}`
                  : name;
              // The retired product URL 301s back to THIS review, so linking
              // to it here would be a self-redirect. Send merged products to
              // the category hub instead; the review itself is already open.
              const merged = isMergedProductId(String(p.id));
              const href = (merged && mergedProductFallbackHref(String(p.id))) ||
                `/products/${resolveProductDetailCategorySlug(p as Record<string, unknown>)}/${p.id}`;
              return `<li style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 16px;"><a href="${escapeHtml(href)}" style="color: #c2410c; font-weight: 700; text-decoration: none;">${escapeHtml(label)}</a><span style="display: block; margin-top: 4px; font-size: 0.85rem; color: #64748b;">${merged ? "Consolidated into this review — browse the category for alternatives." : "Full lab review, live pricing &amp; safety score."}</span></li>`;
            })
            .join("")}
        </ul>
      </section>`
    : "";

  return {
    route,
    title,
    // A repo-owned <title> override, when one exists for this CMS record.
    // The visible <h1> stays the CMS title; only the tab/search title moves.
    fullTitle: cmsSeoTitleOverride(item.id, "en"),
    description: verdict || title,
    image: image || undefined,
    ogType: "article",
    body: `
      ${breadcrumbTrail([
        { name: "Reviews", href: "/reviews" },
        { name: reviewTypeLabel, href: `/reviews/${isCompare ? "compare" : "single"}` },
        { name: title },
      ])}
      <section style="padding: 4px 0 18px;">
        <p style="margin: 0 0 10px; font-size: 0.86rem; color: #475569; font-weight: 600;">
          By <strong>BalanceBikeToddler Editorial Team</strong> · <time datetime="${escapeHtml(published)}">Published ${escapeHtml(published)}</time>
        </p>
        ${verdict ? `<p style="margin: 0 0 14px; font-size: 1.05rem; color: #334155;"><strong>Verdict:</strong> ${escapeHtml(verdict)}</p>` : ""}
      </section>
      ${prosHtml ? `<section style="padding: 6px 0; border-top: 1px solid #e2e8f0;"><h2 style="font-size: 1.2rem; margin: 0 0 8px;">Pros</h2>${prosHtml}</section>` : ""}
      ${consHtml ? `<section style="padding: 14px 0; border-top: 1px solid #e2e8f0;"><h2 style="font-size: 1.2rem; margin: 0 0 8px;">Cons</h2>${consHtml}</section>` : ""}
      ${reviewScoresHtml}
      ${testedProductsHtml}
      ${reviewFaqHtml}
      ${/balance[\s_-]*bike|walking bike/i.test(`${title} ${verdict} ${[...pros, ...cons].join(" ")}`) ? clusterNavHtml("") : ""}
      <section style="padding: 22px 0 0; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0; font-size: 0.9rem; color: #475569;">Browse all <a href="/reviews">review reports</a> or the <a href="/guides">guide library</a>.</p>
      </section>
    `,
    jsonLd: schemas,
  };
}

function renderGuidesPage(cmsGuides: CmsGuide[] = []): RoutePage {
  const articles = guideArticles.slice(0, 5);
  const canonical = "https://balancebiketoddler.com/guides";
  const listedGuides: Array<{ title: string; summary: string; meta: string; url: string; cover: string }> = cmsGuides.length
    ? cmsGuides.flatMap((guide) => {
        const route = guideRoutePath(guide);
        if (!route) return [];
        const topic = guideTopicCategory(guide);
        return [{
          title: pickText(guide.en?.title, guide.zh?.title, guide.id),
          summary: pickText(guide.en?.summary, guide.seo?.en?.description, "BalanceBikeToddler buying guide."),
          meta: `${topic.replace(/_/g, " ")} · ${isoDay(guide.publishedAt) || isoDay(guide.updatedAt) || FALLBACK_PAGE_DATE}`,
          url: `${PUBLIC_SITE_BASE}${route}`,
          cover: toPublicImageUrl(pickText(guide.imageUrl)),
        }];
      })
    : articles.map((article) => ({
        title: article.title,
        summary: article.summary,
        meta: `${article.categoryLabel} · ${article.readTime} · ${article.publishDate}`,
        url: `${PUBLIC_SITE_BASE}/guides/${article.category}/${article.id}`,
        cover: "",
      }));
  const usingCmsGuides = cmsGuides.length > 0;
  const guidesPageDates = deriveListingDates(
    usingCmsGuides
      ? cmsGuides.map((guide) => ({
          pub: isoDay(guide.publishedAt) || isoDay(guide.updatedAt),
          mod: isoDay(languageModifiedStamp(guide, false)) || isoDay(guide.publishedAt),
        }))
      : articles.map((article) => ({ pub: article.publishDate, mod: article.publishDate })),
  );
  // Shared list — see ENTITY_SAME_AS (single source for the handle).
  const entitySameAs = ENTITY_SAME_AS;
  const guidesSchemas = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      logo: "https://balancebiketoddler.com/favicon-512x512.png",
      sameAs: entitySameAs,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      description: "Step-by-step buying guidance for families choosing safer ride-on products.",
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        name: "BalanceBikeToddler",
        url: "https://balancebiketoddler.com/",
        logo: "https://balancebiketoddler.com/favicon-512x512.png",
        sameAs: entitySameAs,
      },
    },
    hubBreadcrumbSchema(canonical, "Guides"),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "What does the guide library cover? | BalanceBikeToddler",
      url: canonical,
      description: "Step-by-step buying guidance for families choosing safer ride-on products.",
      inLanguage: "en",
      author: {
        "@type": "Organization",
        name: "BalanceBikeToddler Editorial Team",
      },
      datePublished: guidesPageDates.published,
      dateModified: guidesPageDates.modified,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: listedGuides.length,
        itemListElement: listedGuides.map((guide, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: guide.title,
          url: guide.url,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: GUIDES_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ];
  return {
    route: "/guides",
    title: "What does the guide library cover?",
    // The visible <h1> mirrors what the SPA renders once it mounts; the SPA is
    // what readers and Google's renderer see, so the static page follows it.
    h1En: GUIDES_WIZARD_H1.en,
    description: "Step-by-step buying guidance for families choosing safer ride-on products.",
    // The Chinese edition of this hub exists (/zh/guides) and points back at
    // this URL, so this page has to point at it too. hreflang that only runs
    // one way is ignored: Google wants the two editions to name each other.
    alternates: languageAlternates("/guides"),
    body: `
      <section style="padding: 22px 0; border-bottom: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What these guides help you decide</h2>
        <p style="margin: 0 0 14px;">Our guides turn confusing gear choices into clear steps. Learn how to choose a baby stroller by matching seat recline, fold size, and suspension to your routine, then read our balance bike for 1 year old starter guide before a first ride.</p>
        <p style="margin: 0 0 14px;">The balance bike size chart and inseam calculator help you pick the right frame for a child's height, and our balance bike for 1 year old guide explains why a lightweight model matters at this age. If you are unsure how to choose a baby stroller for travel, the travel guide breaks down cabin fit and all-day comfort.</p>
        <p style="margin: 0 0 14px;">Keep the balance bike size chart handy when you compare models, and return to how to choose a baby stroller whenever your child outgrows a stage.</p>
      </section>
      ${renderGuideCategoryIndexHtml()}
      <section style="padding: 22px 0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">${escapeHtml(GUIDES_FAQS[0].q)}</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> ${escapeHtml(GUIDES_FAQS[0].a)}</p>
        <p style="margin: 0 0 14px;">The point is to turn a vague category search into a sequence of decisions that can be checked and compared.</p>
        <p style="margin: 0 0 14px;">Each guide ends with a source check and a clear next step, so readers can move from a quick answer to a confident buying decision without guessing.</p>
        <p style="margin: 0 0 14px; font-size: 0.88rem; color: #475569; font-weight: 600;">By <strong>BalanceBikeToddler Editorial Team</strong> · <time datetime="${guidesPageDates.published}">Published ${guidesPageDates.published}</time> · <time datetime="${guidesPageDates.modified}">Updated ${guidesPageDates.modified}</time></p>
        ${renderSources([
          { label: "CPSC Children's Products Guidance", href: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products", note: "baseline children's product safety context" },
          { label: "FTC Endorsement Guides", href: "https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking", note: "disclosure context for recommendations" },
        ])}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Which guide topics are most useful?</h2>
        ${listedGuides.map((guide) => `
          <section class="article-card" style="padding: 14px 0; border-top: 1px solid #f1f5f9; display: flex; gap: 16px; align-items: flex-start;">
            ${guide.cover ? `<a class="article-card-thumb" href="${escapeHtml(new URL(guide.url).pathname)}" style="display: block;">
              <img src="${escapeHtml(guide.cover)}" alt="${escapeHtml(guide.title)}" width="800" height="800" loading="lazy" decoding="async" style="width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain; background: #ffffff; border-radius: 10px; display: block;" />
            </a>` : ""}
            <div style="flex: 1 1 auto; min-width: 0;">
              <h3 style="margin: 0 0 8px; font-size: 1.05rem;"><a href="${escapeHtml(new URL(guide.url).pathname)}">${escapeHtml(guide.title)}</a></h3>
              <p style="margin: 0 0 8px; color: #334155;">${escapeHtml(guide.summary)}</p>
              <p style="margin: 0; font-size: 0.88rem; color: #64748b;">${escapeHtml(guide.meta)}</p>
            </div>
          </section>
        `).join("")}
        ${usingCmsGuides ? `<p style="margin: 14px 0 0; font-size: 0.9rem; color: #475569;">${listedGuides.length} published guide${listedGuides.length === 1 ? "" : "s"} in the library. Browse by topic: ${GUIDES_TOPIC_PAGE_IDS.map((topic) => `<a href="/guides/${topic}">${escapeHtml(GUIDES_TOPIC_PAGES[topic].h1)}</a>`).join(" · ")}.</p>` : ""}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">${escapeHtml(GUIDES_FAQS[1].q)}</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> ${escapeHtml(GUIDES_FAQS[1].a)}</p>
        <p style="margin: 0 0 14px;">That structure is better for humans and easier for crawlers to segment into useful chunks.</p>
        <figure style="margin: 0; padding: 14px 16px; border-left: 4px solid #f97316; background: #fff7ed;">
          <blockquote cite="https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products" style="margin: 0;">
            <p style="margin: 0;">“A useful guide tells the reader why the answer is true, not just what the answer is.”</p>
          </blockquote>
          <figcaption style="margin-top: 8px; font-size: 0.85rem; color: #475569; font-weight: 600;">— CPSC Children&apos;s Products Guidance</figcaption>
        </figure>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Sources and citations</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li><a href="https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products">CPSC Children&apos;s Products Guidance</a> — baseline children&apos;s product safety context</li>
          <li><a href="https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking">FTC Endorsement Guides</a> — disclosure context for recommendations</li>
          <li><a href="https://www.iso.org/standard/78085.html">ISO 8098</a> — children&apos;s bicycle safety standard reference</li>
        </ul>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Why the guide page is easier to cite</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li>The page has a visible byline and dates.</li>
          <li>The quote is attributed to a named source.</li>
          <li>The page ships Organization, WebSite, CollectionPage, and FAQPage JSON-LD in HTML.</li>
        </ul>
      </section>
    `,
    jsonLd: guidesSchemas,
  };
}

function renderNewsPage(cmsNews: CmsNews[] = []): RoutePage {
  const articles = newsArticles.slice(0, 5);
  const usingCmsNews = cmsNews.length > 0;
  const listedNews: Array<{ title: string; summary: string; meta: string; url: string; cover: string }> = usingCmsNews
    ? cmsNews.flatMap((item) => {
        const route = newsRoutePath(item);
        if (!route) return [];
        return [{
          title: pickText(item.en?.title, item.zh?.title, item.id),
          summary: pickText(
            item.en?.summary,
            item.seo?.en?.description,
            "Latest kids mobility news from BalanceBikeToddler.",
          ),
          meta: `${newsCategoryLabel(item)} · ${isoDay(item.publishedAt) || isoDay(item.updatedAt) || FALLBACK_PAGE_DATE}`,
          url: `${PUBLIC_SITE_BASE}${route}`,
          cover: toPublicImageUrl(pickText(item.imageUrl)),
        }];
      })
    : articles.map((article) => ({
        title: article.title,
        summary: article.summary,
        meta: `${article.categoryLabel} · ${article.readTime} · ${article.publishDate}`,
        url: `${PUBLIC_SITE_BASE}/news/${article.category}/${article.id}`,
        cover: "",
      }));
  const canonical = "https://balancebiketoddler.com/news";
  const newsPageDates = deriveListingDates(
    usingCmsNews
      ? cmsNews.map((item) => ({
          pub: isoDay(item.publishedAt) || isoDay(item.updatedAt),
          mod: isoDay(languageModifiedStamp(item, false)) || isoDay(item.publishedAt),
        }))
      : articles.map((article) => ({ pub: article.publishDate, mod: article.publishDate })),
  );
  // Shared list — see ENTITY_SAME_AS (single source for the handle).
  const entitySameAs = ENTITY_SAME_AS;
  const newsSchemas = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      logo: "https://balancebiketoddler.com/favicon-512x512.png",
      sameAs: entitySameAs,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      description: "Latest kids mobility news, product launches, and regulatory context with clear sources.",
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        name: "BalanceBikeToddler",
        url: "https://balancebiketoddler.com/",
        logo: "https://balancebiketoddler.com/favicon-512x512.png",
        sameAs: entitySameAs,
      },
    },
    hubBreadcrumbSchema(canonical, "News"),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "What is changing in the market? | BalanceBikeToddler",
      url: canonical,
      description: "Latest kids mobility news, product launches, and regulatory context with clear sources.",
      inLanguage: "en",
      author: {
        "@type": "Organization",
        name: "BalanceBikeToddler Editorial Team",
      },
      datePublished: newsPageDates.published,
      dateModified: newsPageDates.modified,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: listedNews.length,
        itemListElement: listedNews.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.title,
          url: item.url,
        })),
      },
    },
    // Built from the same pairs the page renders visibly (src/lib/pageFaq.ts).
    faqPageSchema(NEWS_FAQS),
  ];
  return {
    route: "/news",
    title: usingCmsNews ? "Kids Bike & Stroller News and Industry Updates" : "What is changing in the market?",
    description: "Latest kids mobility news, product launches, and regulatory context with clear sources.",
    // The Chinese edition of this hub exists (/zh/news) and points back at
    // this URL, so this page has to point at it too. hreflang that only runs
    // one way is ignored: Google wants the two editions to name each other.
    alternates: languageAlternates("/news"),
    body: `
      <section style="padding: 22px 0; border-bottom: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What the news desk tracks</h2>
        <p style="margin: 0 0 14px;">Our news desk tracks kids mobility standards, recalls, and new releases. We cover the kids electric bike market as brands add speed limits and parent controls, and we report on the electric dirt bike for kids when safety standards or recalls change.</p>
        <p style="margin: 0 0 14px;">The foldable electric scooter category gets the same treatment: new models, fold mechanisms, and brake updates. When a kids electric bike recall hits, we explain what parents should check and which models are affected.</p>
        <p style="margin: 0 0 14px;">The electric dirt bike for kids space moves fast, so we summarize spec changes in plain language. If you ride a foldable electric scooter to school, our updates flag the models worth waiting for and the ones to skip.</p>
      </section>
      <section style="padding: 22px 0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">${escapeHtml(NEWS_FAQS[0].q)}</h2>
        ${/* The answer is the module's own string, not a second hand-written
             copy of it. The copy here used to read "the news page tracks …"
             while the FAQPage node built from src/lib/pageFaq.ts said "The page
             tracks …", so the schema described a sentence the page never
             printed. check-faq-visibility compares the two surfaces. */ ""}
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> ${escapeHtml(NEWS_FAQS[0].a)}</p>
        <p style="margin: 0 0 14px;">It is written to answer the immediate question first and then show the underlying context.</p>
        <p style="margin: 0 0 14px;">Each item is tied to a date, a category, and a buyer takeaway, which makes the page easier to skim, quote, and compare across updates.</p>
        <p style="margin: 0 0 14px; font-size: 0.88rem; color: #475569; font-weight: 600;">By <strong>BalanceBikeToddler Editorial Team</strong> · <time datetime="${newsPageDates.published}">Published ${newsPageDates.published}</time> · <time datetime="${newsPageDates.modified}">Updated ${newsPageDates.modified}</time></p>
        ${renderSources([
          { label: "EU Toy Safety", href: "https://single-market-economy.ec.europa.eu/sectors/toys/toy-safety_en", note: "regulatory context for toy-adjacent products" },
          { label: "ASTM F963", href: "https://www.astm.org/f0963-23.html", note: "toy safety standard reference" },
        ])}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">${escapeHtml(NEWS_FAQS[1].q)}</h2>
        ${/* Same rule: the paragraph is the module's answer. The schema carried
             this question from the start while the section below it listed
             cards only — a question with no visible answer in the same block. */ ""}
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> ${escapeHtml(NEWS_FAQS[1].a)}</p>
        ${listedNews.map((item) => `
          <section class="article-card" style="padding: 14px 0; border-top: 1px solid #f1f5f9; display: flex; gap: 16px; align-items: flex-start;">
            ${item.cover ? `<a class="article-card-thumb" href="${escapeHtml(new URL(item.url).pathname)}" style="display: block;">
              <img src="${escapeHtml(item.cover)}" alt="${escapeHtml(item.title)}" width="800" height="800" loading="lazy" decoding="async" style="width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain; border-radius: 10px; display: block;" />
            </a>` : ""}
            <div style="flex: 1 1 auto; min-width: 0;">
              <h3 style="margin: 0 0 8px; font-size: 1.05rem;"><a href="${escapeHtml(new URL(item.url).pathname)}">${escapeHtml(item.title)}</a></h3>
              <p style="margin: 0 0 8px; color: #334155;">${escapeHtml(item.summary)}</p>
              <p style="margin: 0; font-size: 0.88rem; color: #64748b;">${escapeHtml(item.meta)}</p>
            </div>
          </section>
        `).join("")}
        ${usingCmsNews ? `<p style="margin: 14px 0 0; font-size: 0.9rem; color: #475569;">${listedNews.length} published news ${listedNews.length === 1 ? "story" : "stories"}. Browse by channel: <a href="/news/brand_news">Brand news</a> · <a href="/news/industry">Industry trends</a> · <a href="/news/new_product">New products</a> · <a href="/news/science">Science &amp; safety</a>.</p>` : ""}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Which questions do these stories answer?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> they answer whether the product is new, whether the safety profile changed, and whether a trend is likely to matter for a family purchase in the next few months.</p>
        <p style="margin: 0 0 14px;">That makes the page easier to quote because each card stays tied to a date, a category, and a concise summary.</p>
        <figure style="margin: 0; padding: 14px 16px; border-left: 4px solid #f97316; background: #fff7ed;">
          <blockquote cite="https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking" style="margin: 0;">
            <p style="margin: 0;">“News is most useful when the claim, the trend, and the evidence are all visible in one place.”</p>
          </blockquote>
          <figcaption style="margin-top: 8px; font-size: 0.85rem; color: #475569; font-weight: 600;">— FTC Endorsement Guides</figcaption>
        </figure>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Sources and citations</h2>
        ${renderSources([
          { label: "FTC Endorsement Guides", href: "https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking", note: "disclosure context for branded coverage" },
          { label: "CPSC Children's Products Guidance", href: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products", note: "children's product safety baseline" },
          { label: "EU Toy Safety", href: "https://single-market-economy.ec.europa.eu/sectors/toys/toy-safety_en", note: "regulatory context for toy-adjacent products" },
        ])}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Why cite the news page this way?</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li>Each card has a named source or a dated context line.</li>
          <li>The quote is attributed so it can be traced to a source label.</li>
          <li>The page carries collection and FAQ schema in the server HTML.</li>
        </ul>
      </section>
      ${renderFaqSection(NEWS_FAQS[2], true)}
    `,
    // injected as server-visible JSON-LD for crawler access
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    // @ts-ignore
    jsonLd: newsSchemas,
  };
}

function renderProductsPage(cmsProductsFull: CmsProductFull[] = []): RoutePage {
  const summary = getPageCopy("en").products;
  const canonical = "https://balancebiketoddler.com/products";
  // Catalog pages carry no publish date of their own; follow the catalog's own
  // modification dates instead of a hardcoded constant.
  const productsPageDates = deriveListingDates(
    cmsProductsFull.map((product) => ({
      pub: isoDay(product.updatedAt),
      mod: isoDay(product.updatedAt),
    })),
  );
  const countFor = (slug: string) =>
    cmsProductsFull.filter((product) => productDetailSlugDir(product) === slug).length;
  // Primary categories render full cards; the rest sit in a labelled subordinate
  // block below the fold-equivalent divider. Same links, different prominence.
  const hubCards = renderCategoryHubSections(
    PRODUCT_CATEGORY_PAGES,
    countFor,
    (meta, count, primary) => `
    <section style="border:1px solid #e2e8f0;border-radius:16px;padding:16px;background:#fff;">
      <h3 style="margin:0 0 8px;font-size:${primary ? "1.05rem" : "0.95rem"};"><a href="/products/${meta.slug}/" style="color:#c2410c;text-decoration:none;">${escapeHtml(meta.label)}</a> <span style="font-size:0.8rem;color:#64748b;font-weight:400;">(${count} tested)</span></h3>
      <p style="margin:0;font-size:0.9rem;color:#475569;line-height:1.55;">${escapeHtml(meta.description)}</p>
    </section>`,
  );
  const compareReviewLinks: Array<{ href: string; label: string; note: string }> = [
    { href: "/reviews/compare/jogging-stroller-parent-compare", label: "Best Jogging Strollers: 4 Models Compared", note: "Jeep Classic vs Cross-Country vs Baby Trend Expedition vs BOB Alterrain Pro" },
    { href: "/reviews/compare/balance-bike-top-picks-compare", label: "Top Balance Bikes Compared", note: "four evidence-based balance bikes side by side" },
    { href: "/reviews/compare/toddler-bike-parent-picks-compare", label: "Toddler Bikes: Parent Picks Compared", note: "pedal bikes with training-wheel paths compared" },
    { href: "/reviews/compare/kids-scooter-parent-picks-compare", label: "Kids Scooters: Parent Picks Compared", note: "four kick scooters from first ride to school-run" },
    { href: "/reviews/compare/electric-cars-parent-compare", label: "Kids Electric Cars Compared", note: "12V entry picks vs a 24V all-terrain two-seater" },
    { href: "/reviews/compare/car-safety-seats-parent-compare", label: "Convertible Car Seats Compared", note: "Graco Extend2Fit vs SlimFit3 LX vs Evenflo Revolve360" },
    { href: "/reviews/compare/kids-tricycles-parent-compare", label: "Kids Tricycles Compared", note: "push-handle starters to the Radio Flyer Red Rider" },
  ];
  const compareLinksHtml = compareReviewLinks
    .map(
      (item) =>
        `<li style="margin-bottom:6px;"><a href="${item.href}" style="color:#c2410c;font-weight:700;text-decoration:none;">${escapeHtml(item.label)}</a> — ${escapeHtml(item.note)}</li>`,
    )
    .join("");
  // Shared list — see ENTITY_SAME_AS (single source for the handle).
  const entitySameAs = ENTITY_SAME_AS;
  const productsSchemas = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      logo: "https://balancebiketoddler.com/favicon-512x512.png",
      sameAs: entitySameAs,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      description: summary.heroSubtitle,
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        name: "BalanceBikeToddler",
        url: "https://balancebiketoddler.com/",
        logo: "https://balancebiketoddler.com/favicon-512x512.png",
        sameAs: entitySameAs,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${summary.heroTitle} | BalanceBikeToddler`,
      url: canonical,
      description: summary.heroSubtitle,
      inLanguage: "en",
      author: {
        "@type": "Organization",
        name: "BalanceBikeToddler Editorial Team",
      },
      datePublished: productsPageDates.published,
      dateModified: productsPageDates.modified,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: PRODUCT_CATEGORY_PAGES.length,
        // Same tiering as the visible cards: primary categories are listed
        // first so the structured data agrees with what the page renders.
        itemListElement: [...PRODUCT_CATEGORY_PAGES]
          .sort((a, b) => Number(isPrimaryCategorySlug(b.slug)) - Number(isPrimaryCategorySlug(a.slug)))
          .map((meta, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: meta.label,
            url: `https://balancebiketoddler.com/products/${meta.slug}/`,
          })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What should you compare first?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Start with size fit, braking behavior, frame weight, and whether the product matches the child's daily routine.",
          },
        },
        {
          "@type": "Question",
          name: "Which product signals matter most?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "The strongest signals are score, certification context, and whether the product solves a clear family use case.",
          },
        },
        {
          "@type": "Question",
          name: "Why does this page matter?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "It gives readers a quick comparison map before they open a product detail page or review.",
          },
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
        { "@type": "ListItem", position: 2, name: "Products", item: "https://balancebiketoddler.com/products" },
      ],
    },
  ];
  return {
    route: "/products",
    title: summary.heroTitle,
    description: summary.heroSubtitle,
    body: `
      <section style="padding: 22px 0; border-bottom: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What this product hub covers</h2>
        <p style="margin: 0 0 14px;">We built this hub around the gear parents ask about most: the toddler bike, the balance bike toddler starter, the twin stroller, and the kids electric scooter. Every toddler bike we list is scored on frame weight, braking, and real-use stability, with age-fit notes on each detail page.</p>
        <p style="margin: 0 0 14px;">A balance bike toddler model is a smart first ride because it teaches balance before pedals, and our side-by-side comparisons pick the best options. If you need a twin stroller for daily school runs, the comparisons cover fold size, seat recline, and maneuverability.</p>
        <p style="margin: 0 0 14px;">The kids electric scooter entries state speed, brake type, and certification context so you can choose safely. Start with the category that matches your child's age and routine, then open any toddler bike, twin stroller, or kids electric scooter page for the full verdict.</p>
      </section>
      <section style="padding: 22px 0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Browse every evidence-based category</h2>
        <p style="margin: 0 0 14px;">Each category hub lists every product we cover in that group, with scores, published specs, and age-fit notes on each detail page.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;">${hubCards}</div>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Lab-verified comparison reviews</h2>
        <p style="margin: 0 0 10px;">When several products solve the same family use case, we compare them side by side and publish a head-to-head verdict:</p>
        <ul style="margin: 0; padding-left: 1.2rem; color: #334155;">${compareLinksHtml}</ul>
        <p style="margin: 10px 0 0;"><a href="/reviews" style="color: #c2410c; font-weight: 700; text-decoration: none;">Browse all review reports →</a></p>
      </section>
      <section style="padding: 22px 0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What should you compare first?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> start with size fit, braking behavior, frame weight, and whether the product matches the child's daily routine.</p>
        <p style="margin: 0 0 14px;">The product hub is meant to shorten the route from a broad category search to a specific, defensible choice.</p>
        <p style="margin: 0 0 14px;">Byline: <strong>BalanceBikeToddler Editorial Team</strong> · <time datetime="${productsPageDates.published}">Published ${productsPageDates.published}</time> · <time datetime="${productsPageDates.modified}">Updated ${productsPageDates.modified}</time></p>
        ${renderSources([
          { label: "CPSC Children's Products Guidance", href: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products", note: "baseline children's product safety reference" },
          { label: "ISO 8098", href: "https://www.iso.org/standard/78085.html", note: "children's bicycle safety standard reference" },
          { label: "ASTM F963", href: "https://www.astm.org/f0963-23.html", note: "toy safety standard reference" },
        ])}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Which product signals matter most?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> the strongest signals are score, certification context, and whether the product solves a clear family use case.</p>
        ${renderBulletedCards([
          { title: summary.seoPills.balanceBikeToddler, text: summary.productCard.scoreTitle },
          { title: summary.seoPills.twinStroller, text: summary.filterFacets.certificationLabel },
          { title: summary.seoPills.toddlerBike, text: summary.productCard.capacityTitle },
          { title: summary.seoPills.kidsScooter, text: summary.compareLimitTip },
        ])}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">How do the filters help parents?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> the filters help parents narrow from a broad catalog to age, price, brand, frame, tire, brake, and certification choices.</p>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li>Age and price reduce the list to realistic options.</li>
          <li>Brand, frame, tire, and brake filters surface practical differences.</li>
          <li>Certification and wheel details help verify mechanical fit.</li>
        </ul>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Why does this page matter?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> it gives readers a quick comparison map before they open a product detail page or review.</p>
        <p style="margin: 0 0 14px;">A category hub is easier to cite when it explains what to compare first and where the judgment comes from.</p>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li>${summary.history.title} — ${summary.history.subtitle}</li>
          <li>${summary.compareLimitTip}</li>
          <li>${summary.resetFilters}</li>
        </ul>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Sources and citations</h2>
        <figure style="margin: 0 0 16px; padding: 14px 16px; border-left: 4px solid #f97316; background: #fff7ed;">
          <blockquote cite="https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products" style="margin: 0;">
            <p style="margin: 0;">“A product listing is a claim; the product in use is the test.”</p>
          </blockquote>
          <figcaption style="margin-top: 8px; font-size: 0.85rem; color: #475569; font-weight: 600;">— CPSC Children's Products Guidance</figcaption>
        </figure>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li><a href="https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products">CPSC Children's Products Guidance</a> — baseline children's product safety reference</li>
          <li><a href="https://www.iso.org/standard/78085.html">ISO 8098</a> — children's bicycle safety standard reference</li>
          <li><a href="https://www.astm.org/f0963-23.html">ASTM F963</a> — toy safety standard reference</li>
        </ul>
      </section>
    `,
    jsonLd: productsSchemas,
  };
}

function renderReviewsPage(
  cmsEvaluations: CmsEvaluation[] = [],
  productMap: Map<string, CmsProductLite> = new Map(),
): RoutePage {
  // Crawlability fix (R41): the reviews index previously rendered a hardcoded
  // mock slice WITHOUT any <a> links, leaving all 26 CMS evaluation detail
  // pages without an index-page entry point. Render every published evaluation
  // as an anchor card so the static /reviews page links the full review layer.
  const reviews = cmsEvaluations
    .map((item) => ({ item, route: evaluationRoutePath(item) }))
    .filter((entry): entry is { item: CmsEvaluation; route: string } => Boolean(entry.route));
  const summary = getPageCopy("en").reviews;
  const canonical = "https://balancebiketoddler.com/reviews";
  const reviewsPageDates = deriveListingDates(
    reviews.length
      ? reviews.map((entry) => ({
          pub: isoDay(entry.item.publishedAt) || isoDay(entry.item.updatedAt),
          mod: isoDay(entry.item.updatedAt) || isoDay(entry.item.publishedAt),
        }))
      : [],
  );
  // Shared list — see ENTITY_SAME_AS (single source for the handle).
  const entitySameAs = ENTITY_SAME_AS;
  const reviewsSchemas = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      logo: "https://balancebiketoddler.com/favicon-512x512.png",
      sameAs: entitySameAs,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      description: "Independent review snapshots with scores, verdicts, and source-backed context.",
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        name: "BalanceBikeToddler",
        url: "https://balancebiketoddler.com/",
        logo: "https://balancebiketoddler.com/favicon-512x512.png",
        sameAs: entitySameAs,
      },
    },
    hubBreadcrumbSchema(canonical, "Reviews"),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "How do reviews stay defensible? | BalanceBikeToddler",
      url: canonical,
      description: "Independent review snapshots with scores, verdicts, and source-backed context.",
      inLanguage: "en",
      author: {
        "@type": "Organization",
        name: "BalanceBikeToddler Editorial Team",
      },
      datePublished: reviewsPageDates.published,
      dateModified: reviewsPageDates.modified,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: reviews.length,
        itemListElement: reviews.map((review, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: pickText(review.item.en?.title, review.item.zh?.title, review.item.id),
          url: `${PUBLIC_SITE_BASE}${review.route}`,
        })),
      },
    },
    // Built from the same pairs the page renders visibly (src/lib/pageFaq.ts).
    faqPageSchema(REVIEWS_FAQS),
  ];
  return {
    route: "/reviews",
    title: "How do reviews stay defensible?",
    description: "Independent review snapshots with scores, verdicts, and source-backed context.",
    body: `
      <section style="padding: 22px 0; border-bottom: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What the review library covers</h2>
        <p style="margin: 0 0 14px;">Our review library is built for parents who want evidence, not ads. Each travel stroller, jogging stroller, and kids dirt bike is tested with the same scoring method, and every stroller reviews report publishes scores, specs, and a clear verdict.</p>
        <p style="margin: 0 0 14px;">A travel stroller is judged on cabin fit, fold size, and all-day comfort, while a jogging stroller is scored on suspension, tracking, and brake feel. The kids dirt bike tests cover speed control, frame strength, and age-fit sizing.</p>
        <p style="margin: 0 0 14px;">If you are comparing options, our stroller reviews index groups every model so you can jump from a quick pick to the full write-up. Open any travel stroller or jogging stroller report to see how it performed in real use, and read the kids dirt bike review before you buy.</p>
      </section>
      <section style="padding: 22px 0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">How do reviews stay defensible?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> each verdict is tied to a visible score, a named source, and a clear use case so readers can trace the judgment back to evidence.</p>
        <p style="margin: 0 0 14px;">Byline: <strong>BalanceBikeToddler Editorial Team</strong> · <time datetime="${reviewsPageDates.published}">Published ${reviewsPageDates.published}</time> · <time datetime="${reviewsPageDates.modified}">Updated ${reviewsPageDates.modified}</time></p>
        <p style="margin: 0 0 14px;">The review center is built around clear verdicts, visible scores, and a short trail from conclusion to evidence. That makes each answer easier to compare and reuse.</p>
        <p style="margin: 0;">We also keep the review language close to the public rulebook so the page remains understandable even when a reader only skims the summary.</p>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Which review snapshots matter most?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> the snapshots with a named product, a visible score, and a direct verdict are the easiest to compare and cite.</p>
        <p style="margin: 0 0 14px;">Each card below stays tied to a specific product use case, so the page can answer both “what is it?” and “why does it matter?” in one place.</p>
        ${filterCardGrid(
          reviews.map(({ item, route }) => ({
            title: pickText(item.en?.title, item.zh?.title, item.id),
            summary: pickText(item.en?.verdict, item.zh?.verdict).slice(0, 140),
            meta: reviewOverallScore(item),
            mod: pickText(item.updatedAt, item.publishedAt).slice(0, 10) || undefined,
            path: route,
            image: reviewCardImage(item, productMap),
            fit: "contain" as const,
          })),
          "No review snapshots published yet.",
        )}
        <p style="margin: 14px 0 0; font-size: 0.9rem; color: #475569;">Browse by review type: <a href="/reviews/single">Single-product reviews</a> · <a href="/reviews/compare">Side-by-side comparisons</a>.</p>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What do the scores answer first?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> the scores answer which product is safer, which one is lighter, and which one offers the best compromise for a specific family use case.</p>
        <ul style="padding-left: 1.2rem; margin: 0;">
          <li>Safety score: the strongest signal for stop-and-go control.</li>
          <li>Comfort score: the signal that matters for real daily use.</li>
          <li>Value score: the signal that helps compare premium and budget picks.</li>
        </ul>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Which standards guide each verdict?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> the page uses FTC disclosure guidance, CPSC children's product context, and bicycle safety references to anchor the review language.</p>
        <figure style="margin: 0 0 16px; padding: 14px 16px; border-left: 4px solid #f97316; background: #fff7ed;">
          <blockquote cite="https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking" style="margin: 0;">
            <p style="margin: 0;">“Endorsements must reflect the honest opinions, findings, beliefs, or experience of the endorser.”</p>
          </blockquote>
          <figcaption style="margin-top: 8px; font-size: 0.85rem; color: #475569; font-weight: 600;">— FTC Endorsement Guides</figcaption>
        </figure>
        ${renderSources([
          { label: "FTC Endorsement Guides", href: "https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking", note: "clear disclosure expectations" },
          { label: "CPSC Children's Products Guidance", href: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products", note: "children's product compliance context" },
          { label: "ISO 8098", href: "https://www.iso.org/standard/78085.html", note: "bicycle safety baseline" },
        ])}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What does the review center answer?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> it answers which product is safer, which one is lighter, and which one offers the best compromise for a specific family use case.</p>
        <ul style="padding-left: 1.2rem; margin: 0;">
          <li>${escapeHtml(summary.smartFinderTitle)} — ${escapeHtml(summary.smartFinderDescription)}</li>
          <li>${escapeHtml(summary.reviewTypes.single)} · ${escapeHtml(summary.reviewTypes.compare)} · ${escapeHtml(summary.reviewTypes.value)} · ${escapeHtml(summary.reviewTypes.ranking)}</li>
          <li>${escapeHtml(summary.detailTitleSuffix)}</li>
        </ul>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Why is the page easier to cite?</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li>The page now has a visible byline and dates.</li>
          <li>Every snapshot has a score and a short verdict.</li>
          <li>The server HTML includes Organization, WebSite, CollectionPage, and FAQPage schema.</li>
        </ul>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Sources and citations</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li><a href="https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking">FTC Endorsement Guides</a> — disclosure context for review pages</li>
          <li><a href="https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products">CPSC Children's Products Guidance</a> — children's product compliance context</li>
          <li><a href="https://www.iso.org/standard/78085.html">ISO 8098</a> — bicycle safety baseline</li>
        </ul>
      </section>
      ${renderFaqSection(REVIEWS_FAQS[1], true)}
    `,
    jsonLd: reviewsSchemas,
  };
}

/**
 * R46 — prerendered filter/list pages (R45 audit decision, plan A).
 *
 * /guides/<topic>, /news/<category> and /reviews/<type> were previously left
 * to the SPA shell: their static HTML was a copy of the homepage (same title,
 * same canonical), so every crawler fetch of these breadcrumb-linked URLs saw
 * duplicate content. Each route now renders a real listing page with a unique
 * title/description/copy, its own cards, and family cross-links. The route
 * families must stay in lockstep with guideTopicCategory(), newsRoutePath()
 * and evaluationRoutePath() above, and with the Worker's deriveContentPath().
 */
// `mod` carries the member's last write so a listing can date itself by the
// newest thing it shows (deriveListingDates does this for the hubs). `meta` is
// display text and ends in the publication date, which is the wrong field for
// a page-level dateModified.
type FilterCard = { title: string; summary: string; meta: string; path: string; mod?: string; image?: string; fit?: "cover" | "contain" };

// ---- Hub/channel card payloads (W4, 2026-11-07) --------------------------
// A hub card and its channel card used to print the SAME CMS field, so a
// channel page was a second copy of its hub with fewer cards: /reviews/single
// shared 62.3% of its 6-grams with /reviews and 24/24 cards were identical;
// /guides/scenario was worse at 67.9%. Keep every hub untouched and give the
// channel cards a different, ALREADY PUBLISHED field instead:
//   reviews -> two pros + one con (31/31 records have them), clipped so the
//              channel body does not grow 2.1x (6,974 vs 3,360 chars raw);
//   guides  -> the article's own opening paragraph, which the hub never
//              prints (the hub uses seo.en.description).
// No new copy, no invented facts, no URL/canonical/route change. Scope and
// open items: 04-build/reviews-dedupe-plan.md §7 / §7.1.
function clipTeaser(input: unknown, limit: number): string {
  const clean = String(input || "").replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return `${(space > limit * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "")}…`;
}

function reviewCardTeaser(item: CmsEvaluation): string {
  const en = item.en || {};
  const zh = item.zh || {};
  const pros = (en.pros?.length ? en.pros : zh.pros) || [];
  const cons = (en.cons?.length ? en.cons : zh.cons) || [];
  const parts = [
    pros[0] ? `Plus: ${clipTeaser(pros[0], 52)}` : "",
    pros[1] ? `Plus: ${clipTeaser(pros[1], 44)}` : "",
    cons[0] ? `Trade-off: ${clipTeaser(cons[0], 52)}` : "",
  ].filter(Boolean);
  return parts.length
    ? parts.join(" · ")
    : pickText(en.verdict, zh.verdict, "Independent review with source-based scores.").slice(0, 140);
}

/**
 * Hub card meta for /reviews: the mean of the five published axes.
 *
 * The hub section promises "a visible score" and the page has a whole section
 * explaining what the scores answer, but no score appeared anywhere on the
 * cards — the number was only on each detail page. This prints it where the
 * copy already claims it exists.
 *
 * Deliberately NOT the channel pages' meta (`${type} review · ${date}`): the
 * hub and /reviews/<type> are the pair that once shared 62.3% of their 6-grams,
 * and card payloads are kept disjoint on purpose (see the W4 note above).
 * Derived from published fields only — no new claims, no rounding games: one
 * decimal, and a literal "Scores pending" rather than a fake 0.0 when a record
 * carries no scores at all.
 */
const REVIEW_SCORE_AXES = ["safety", "comfort", "portability", "features", "valueForMoney"] as const;

function reviewOverallScore(item: CmsEvaluation): string {
  const scores = item.scores || {};
  const values = REVIEW_SCORE_AXES.map((axis) => scores[axis]).filter(
    (value): value is number => typeof value === "number" && Number.isFinite(value),
  );
  if (!values.length) return "Scores pending";
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const axes = `${values.length}/${REVIEW_SCORE_AXES.length} axes`;
  return `Overall ${mean.toFixed(1)}/10 · ${axes}`;
}

/**
 * Hub card cover for /reviews — resolved the way the SPA resolves it.
 *
 * The SPA's EvaluationsSection renders `resolveProductImages(product)` from the
 * LINKED PRODUCT record, not the evaluation's own imageUrl. Those two can
 * disagree: one published evaluation has an empty imageUrl while its product
 * has a perfectly good cover, so a prerendered card using the evaluation field
 * ships no image and hydration fills one in — a visible pop, and a static page
 * that under-sells the card. Product-first resolution makes both renders agree.
 *
 * Falls back to the evaluation's own imageUrl (three balance-bike records key
 * their product by bare ASIN; those resolve, but older rows may not), and then
 * to no image at all — the card renders text-only, which is the pre-existing
 * behaviour for records with nothing usable.
 */
function reviewCardImage(item: CmsEvaluation, productMap: Map<string, CmsProductLite>): string {
  const reference = item.productId || (item.productIds || [])[0];
  const product = productMap.size ? resolvePrerenderProduct(reference, productMap) : null;
  const fromProduct = toPublicImageUrl(pickText(product?.imageUrl));
  if (fromProduct) return fromProduct;
  return toPublicImageUrl(pickText(item.imageUrl));
}

/** The opening paragraph of a CMS article, Markdown-stripped and clipped.
 *  Single source for guides AND news channel cards: the hub prints the SEO
 *  description, so a channel printing that same field is a second copy. */
function articleOpeningTeaser(
  item: {
    en?: { content?: string };
    zh?: { content?: string };
    seo?: { en?: { description?: string }; zh?: { description?: string } };
  },
  fallback: string,
): string {
  const raw = pickText(item.en?.content, item.zh?.content, "");
  const cleanParagraph = (paragraph: string) => String(paragraph)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*#{1,6}\s+/, "")
    .replace(/^\s*[-*]\s+/, "")
    .replace(/[*_`>#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // A wire-story lede IS the SEO description (2 of 9 news items, 1 of 68
  // guides). Printing it on the channel would reproduce the hub's card
  // verbatim, so skip that paragraph and use the next real one instead.
  // Some CMS descriptions are the SAME lede truncated mid-word (a 144-char
  // description cut out of a 263-char opening paragraph). Exact equality
  // misses those, so treat one being a prefix of the other as the same lede;
  // 60+ shared leading chars keeps unrelated paragraphs out of the rule.
  const seoDescription = String(item.seo?.en?.description || "").replace(/\s+/g, " ").trim();
  const isSameLede = (paragraph: string): boolean => {
    if (!paragraph || !seoDescription) return false;
    if (paragraph === seoDescription) return true;
    const shared = Math.min(paragraph.length, seoDescription.length);
    return shared >= 60 && (
      paragraph.startsWith(seoDescription.slice(0, shared)) ||
      seoDescription.startsWith(paragraph.slice(0, shared))
    );
  };
  const opening = String(raw).split(/\n\s*\n/)
    .map(cleanParagraph)
    .find((paragraph) => paragraph && !isSameLede(paragraph)) || "";
  return opening
    ? clipTeaser(opening, 140)
    : pickText(item.seo?.en?.description, item.seo?.zh?.description, fallback);
}

function guideCardTeaser(guide: CmsGuide): string {
  return articleOpeningTeaser(guide, "BalanceBikeToddler buying guide.");
}

function newsCardTeaser(news: CmsNews): string {
  return articleOpeningTeaser(news, "Latest kids mobility news.");
}

type FilterPageConfig = {
  route: string;
  /** Visible <h1>; the <title> tag comes from fullTitle. */
  title: string;
  fullTitle: string;
  description: string;
  introHeading: string;
  introParagraphs: string[];
  cards: FilterCard[];
  emptyNote: string;
  faqs: Array<{ q: string; a: string }>;
  exploreLinks: Array<{ href: string; label: string }>;
};

const FILTER_PAGE_SOURCES = [
  {
    label: "CPSC Children's Products Guidance",
    href: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products",
    note: "children's product safety baseline",
  },
  {
    label: "FTC Endorsement Guides",
    href: "https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking",
    note: "disclosure expectations for recommendations",
  },
  { label: "ISO 8098", href: "https://www.iso.org/standard/78085.html", note: "bicycle safety standard reference" },
];

function filterCardGrid(cards: FilterCard[], emptyNote: string): string {
  if (!cards.length) {
    return `<p style="margin: 0; color: #475569;">${escapeHtml(emptyNote)}</p>`;
  }
  return `
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px;">
          ${cards
            .map(
              (card) => `
            <a href="${escapeHtml(card.path)}" style="display: flex; gap: 12px; align-items: flex-start; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; text-decoration: none; color: inherit; background: #ffffff;">
              ${card.image ? `<span style="display: block; flex: 0 0 clamp(72px, 20vw, 108px);"><img src="${escapeHtml(card.image)}" alt="${escapeHtml(card.title)}" width="800" height="800" loading="lazy" decoding="async" style="width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain; background: #ffffff; border-radius: 10px; display: block;" /></span>` : ""}
              <span style="display: block; flex: 1 1 auto; min-width: 0;">
                <h3 style="margin: 0 0 8px; font-size: 1rem; color: #0f172a;">${escapeHtml(card.title)}</h3>
                <p style="margin: 0 0 8px; font-size: 0.9rem; color: #334155;">${escapeHtml(card.summary)}</p>
                <p style="margin: 0; font-size: 0.85rem; color: #64748b;">${escapeHtml(card.meta)}</p>
              </span>
            </a>`,
            )
            .join("")}
        </div>`;
}

// Channel pages (/guides/<topic>, /news/<channel>, /reviews/<type>) shipped
// no breadcrumb at all: the SPA early-returns on these routes to protect the
// prerendered TDK, and the static builder emitted none — so neither render
// path had a trail. These mirror the category-hub convention
// (Home > section > channel) and match the visible breadcrumb rendered by
// renderFilterListPage. Keep in sync with the SPA's section-branch trail.
const FILTER_SECTION_LABELS: Record<string, string> = {
  guides: "Guides",
  news: "News",
  reviews: "Reviews",
};

const FILTER_CHANNEL_LABELS: Record<string, string> = {
  beginner: "Beginner Guides",
  scenario: "Riding Scenarios",
  budget: "Budget Guides",
  risk: "Safety & Risk",
  maintenance: "Maintenance",
  special: "Extra Support",
  industry: "Industry News",
  brand_news: "Brand News",
  new_product: "New Products",
  science: "Research & Science",
  single: "Single Product Reviews",
  compare: "Comparison Reviews",
  value: "Value Reviews",
  ranking: "Rankings",
  safety: "Safety Reviews",
};

function filterBreadcrumbCrumbs(canonical: string): Array<{ name: string; href: string }> {
  const pathname = new URL(canonical).pathname;
  const segments = pathname.split("/").filter(Boolean);
  const crumbs: Array<{ name: string; href: string }> = [{ name: "Home", href: "/" }];
  const section = segments[0] || "";
  const channel = segments[1] || "";
  const sectionLabel = FILTER_SECTION_LABELS[section];
  if (sectionLabel) {
    crumbs.push({ name: sectionLabel, href: `/${section}` });
  }
  const channelLabel = FILTER_CHANNEL_LABELS[channel] || channel;
  if (channelLabel) {
    crumbs.push({ name: channelLabel, href: pathname });
  }
  return crumbs;
}

function filterListSchemas(
  canonical: string,
  name: string,
  description: string,
  cards: FilterCard[],
  faqs: Array<{ q: string; a: string }>,
): Array<Record<string, unknown>> {
  // Channel pages carry each item's date inside its card meta ("topic · 2026-10-24"),
  // so the page dates follow the content instead of a hardcoded constant.
  // `card.mod` is the member's last write and drives dateModified; the date
  // printed in `meta` is the publication date, which is the wrong field for a
  // page-level "when did this change". Cards without `mod` fall back to what
  // they print, so a new card builder cannot silently lose the distinction.
  const cardDates = cards
    .flatMap((card) => String(card.meta || "").match(/\d{4}-\d{2}-\d{2}/g) || [])
    .sort();
  const modDates = cards
    .map(
      (card) =>
        (String(card.mod || "").match(/\d{4}-\d{2}-\d{2}/) || [])[0] ||
        (String(card.meta || "").match(/\d{4}-\d{2}-\d{2}/g) || []).slice(-1)[0],
    )
    .filter((stamp): stamp is string => Boolean(stamp))
    .sort();
  const pageDates = cardDates.length
    ? {
        published: cardDates[0],
        modified: modDates.length ? modDates[modDates.length - 1] : cardDates[cardDates.length - 1],
      }
    : { published: FALLBACK_PAGE_DATE, modified: FALLBACK_PAGE_DATE };
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name,
      url: canonical,
      description,
      inLanguage: "en",
      author: { "@type": "Organization", name: "BalanceBikeToddler Editorial Team" },
      datePublished: pageDates.published,
      dateModified: pageDates.modified,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: cards.length,
        itemListElement: cards.map((card, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: card.title,
          url: `${PUBLIC_SITE_BASE}${card.path}`,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: filterBreadcrumbCrumbs(canonical).map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: `${PUBLIC_SITE_BASE}${crumb.href}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ];
}

function renderFilterListPage(config: FilterPageConfig): RoutePage {
  const introHtml = config.introParagraphs
    .map((paragraph) => `<p style="margin: 0 0 14px;">${escapeHtml(paragraph)}</p>`)
    .join("");
  return {
    route: config.route,
    title: config.title,
    fullTitle: config.fullTitle,
    description: config.description,
    body: `
      ${renderProductBreadcrumb(filterBreadcrumbCrumbs(`${PUBLIC_SITE_BASE}${config.route}`))}
      <section style="padding: 22px 0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">${escapeHtml(config.introHeading)}</h2>
        ${introHtml}
        <p style="margin: 0 0 14px; font-size: 0.88rem; color: #475569; font-weight: 600;">By <strong>BalanceBikeToddler Editorial Team</strong> · <time datetime="2026-10-04">Updated 2026-10-04</time></p>
        ${renderSources(FILTER_PAGE_SOURCES)}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 14px; font-size: 1.5rem;">What is listed here?</h2>
        ${filterCardGrid(config.cards, config.emptyNote)}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Common questions</h2>
        ${config.faqs
          .map(
            (faq) => `
          <div style="padding: 10px 0; border-top: 1px solid #f1f5f9;">
            <p style="margin: 0 0 6px; font-weight: 700;">${escapeHtml(faq.q)}</p>
            <p style="margin: 0; color: #334155;">${escapeHtml(faq.a)}</p>
          </div>`,
          )
          .join("")}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Explore more</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          ${config.exploreLinks
            .map((link) => `<li style="margin-bottom: 6px;"><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`)
            .join("")}
        </ul>
      </section>
    `,
    jsonLd: filterListSchemas(
      `${PUBLIC_SITE_BASE}${config.route}`,
      `${config.title} | BalanceBikeToddler`,
      config.description,
      config.cards,
      config.faqs,
    ),
  };
}

/**
 * Guides category axis — /guides/<category>/ and /guides/<category>/<topic>/.
 *
 * Both shapes are real addresses now: the library's category chips and topic
 * tiles push them on click (src/App.tsx), so they have to exist as documents.
 * Before this, a chip click only mutated React state, which meant the address
 * bar kept saying /guides while the page showed a narrower list — a view that
 * could not be refreshed, shared, or crawled.
 *
 * INDEXABILITY — the whole point of the threshold.
 *
 * The live library is 117 published guides (2026-12-31 snapshot) over 7 topics
 * x 5 categories = 35 combinations, and it is very uneven: stroller x scenario
 * holds 9 while 31 of the 35 hold exactly three, each rendering ~250-300 words.
 * Publishing every combination as an indexable URL would add 31 thin pages to
 * a site whose stroller guides are only ~20% indexed (GSC, 2026-11-24) — crawl
 * budget spent on documents that cannot rank, competing with the pages that
 * can.
 *
 * So a combination below COMPOSITE_INDEX_THRESHOLD (4 since the 2026-12-31
 * audit, M2) still EXISTS and still renders its articles (the address is
 * shareable, the back button works, no reader hits a dead end) but it keeps a
 * SELF-canonical and carries robots noindex,follow, so it never joins the
 * index while its article links stay followable.
 *
 * The threshold is applied to the COUNT OF ARTICLES, computed from the records
 * at build time — never hand-listed. Add articles and the page promotes itself.
 *
 * CANONICAL PARENT. A composite page's parent is its topic channel
 * (/guides/<topic>) — except for `best`, which has no channel page (see
 * guideChannelPageId). For `best` the parent is /guides, the library index that
 * does list every article. hasTopicChannelPage() is the single test for this,
 * shared with the SPA's copy builder.
 */
function renderGuidesCategoryPages(cmsGuides: CmsGuide[] = []): RoutePage[] {
  // One pass over the published records into a category -> topic -> cards map.
  // Both page shapes below read from it, so the two cannot disagree about what
  // a combination contains.
  const cardsByPair = new Map<string, FilterCard[]>();
  const totalByCategory = new Map<string, number>();
  const pushCard = (key: string, card: FilterCard) => {
    const list = cardsByPair.get(key);
    if (list) list.push(card);
    else cardsByPair.set(key, [card]);
  };

  for (const guide of cmsGuides) {
    const route = guideRoutePath(guide);
    if (!route) continue;
    const category = guideProductCategory(guide);
    if (!(GUIDE_CATEGORY_IDS as readonly string[]).includes(category)) continue;
    const topic = guideTopicCategory(guide);
    const card: FilterCard = {
      title: pickText(guide.en?.title, guide.zh?.title, guide.id),
      summary: guideCardTeaser(guide),
      meta: `${GUIDE_TOPIC_LABELS[topic as GuideTopicId]?.en || topic.replace(/_/g, " ")} · ${isoDay(guide.publishedAt) || isoDay(guide.updatedAt) || FALLBACK_PAGE_DATE}`,
      mod: isoDay(languageModifiedStamp(guide, false)) || isoDay(guide.publishedAt) || FALLBACK_PAGE_DATE,
      path: route,
      image: toPublicImageUrl(pickText(guide.imageUrl)),
      fit: "contain" as const,
    };
    pushCard(`${category}|${topic}`, card);
    totalByCategory.set(category, (totalByCategory.get(category) || 0) + 1);
  }

  // Newest first inside a combination: the page is a shelf, and a shelf whose
  // order is build order is not a shelf a reader can scan.
  const sortCards = (cards: FilterCard[]): FilterCard[] =>
    [...cards].sort((a, b) => String(b.mod || "").localeCompare(String(a.mod || "")));

  const pages: RoutePage[] = [];

  for (const category of GUIDE_CATEGORY_IDS) {
    const categoryCardCount = totalByCategory.get(category) || 0;

    // --- /guides/<category>/ ------------------------------------------------
    const categoryCopy = buildGuidesCategoryCopy(category, "en");
    const categoryCards = sortCards(
      GUIDE_TOPIC_IDS.flatMap((topic) => cardsByPair.get(`${category}|${topic}`) || []),
    );
    // Topic chips: the second axis, as crawlable links. Without them a category
    // page is a flat list of 57 stroller articles and the 7 composite addresses
    // have no inbound link at all.
    const topicChips = GUIDE_TOPIC_IDS.map((topic) => {
      const count = (cardsByPair.get(`${category}|${topic}`) || []).length;
      if (!count) return "";
      return `<a href="/guides/${guideCategoryRouteSlug(category)}/${topic}/" style="display:inline-block;margin:0 8px 8px 0;padding:6px 12px;border:1px solid #e2e8f0;border-radius:999px;text-decoration:none;color:#334155;font-size:0.88rem;background:#fff;">${escapeHtml(GUIDE_TOPIC_LABELS[topic].en)} <span style="color:#94a3b8;">${count}</span></a>`;
    }).join("");

    pages.push({
      route: `/guides/${guideCategoryRouteSlug(category)}/`,
      title: categoryCopy.h1,
      fullTitle: categoryCopy.fullTitle,
      description: categoryCopy.description,
      h1: categoryCopy.h1,
      skipLeadDescription: true,
      // hreflang pair (2026-12-31, M4): the Chinese category hub
      // /zh/guides/<category>/ now exists and lists the same product category,
      // so this page declares en + zh + x-default against it. The composite
      // pages below still have NO Chinese edition and stay with no alternates —
      // /zh/guides/<category>/ is a category index, not a topic-filtered one.
      alternates: languageAlternates(`/guides/${guideCategoryRouteSlug(category)}/`),
      body: `
      ${renderProductBreadcrumb([
        { name: "Home", href: "/" },
        { name: "Guides", href: "/guides" },
        { name: GUIDE_CATEGORY_LABELS[category].en, href: `/guides/${guideCategoryRouteSlug(category)}/` },
      ])}
      <section style="padding: 22px 0;">
        <p style="margin: 0 0 14px; font-size: 1.05rem; color: #334155;">${escapeHtml(categoryCopy.intro)}</p>
        <p style="margin: 0 0 14px; font-size: 0.9rem; color: #475569;">${categoryCardCount} published guide${categoryCardCount === 1 ? "" : "s"} in this category.</p>
        <h2 style="margin: 18px 0 10px; font-size: 1.15rem;">Narrow by topic</h2>
        <div>${topicChips || '<p style="margin:0;color:#475569;">Topic pages are being published.</p>'}</div>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 14px; font-size: 1.5rem;">${escapeHtml(categoryCopy.h1)}</h2>
        ${filterCardGrid(categoryCards, "Guides are being published — check back shortly.")}
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Other categories</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          ${GUIDE_CATEGORY_IDS.filter((other) => other !== category)
            .map((other) => `<li style="margin-bottom: 6px;"><a href="/guides/${guideCategoryRouteSlug(other)}/">${escapeHtml(GUIDE_CATEGORY_LABELS[other].en)} guides</a></li>`)
            .join("")}
          <li style="margin-bottom: 6px;"><a href="/guides">All guides</a></li>
          <li style="margin-bottom: 6px;"><a href="/products/${guideCategoryProductSlug(category)}/">${escapeHtml(GUIDE_CATEGORY_LABELS[category].en)} product hub</a></li>
        </ul>
      </section>
    `,
      jsonLd: filterListSchemas(
        `${PUBLIC_SITE_BASE}/guides/${guideCategoryRouteSlug(category)}/`,
        `${categoryCopy.h1} | BalanceBikeToddler`,
        categoryCopy.description,
        categoryCards,
        [],
      ).filter((node) => (node as { "@type"?: string })["@type"] !== "FAQPage"),
    });

    // --- /guides/<category>/<topic>/ ---------------------------------------
    for (const topic of GUIDE_TOPIC_IDS) {
      const cards = sortCards(cardsByPair.get(`${category}|${topic}`) || []);
      const copy = buildGuidesCompositeCopy(category, topic, "en");
      const indexable = cards.length >= COMPOSITE_INDEX_THRESHOLD;
      const parentPath = hasTopicChannelPage(topic) ? `/guides/${topic}` : "/guides";
      const siblingTopics = GUIDE_TOPIC_IDS.filter(
        (other) => other !== topic && (cardsByPair.get(`${category}|${other}`) || []).length,
      );
      // The address the page declares about itself. A below-threshold page stays
      // SELF-canonical even though it is noindex.
      //
      // The first shape tried here was canonical -> parent topic page, on the
      // theory that a one-article page should consolidate upward. Google's
      // guidance says not to: a noindex page whose canonical points at a
      // DIFFERENT URL sends two contradictory instructions and both get
      // discounted. Worse, it broke hydration — the SPA decides "am I looking at
      // my own prerendered document?" by comparing the delivered canonical to
      // the current path, so a canonical aimed at the parent made every
      // below-threshold composite look like a client-side navigation and the
      // section block overwrote its head with the /guides hub copy.
      //
      // noindex + self-canonical is the coherent signal: "this URL exists, it is
      // not worth indexing, and here is exactly what it is." The upward link
      // still exists, as a visible "Keep reading" item.

      pages.push({
        route: `/guides/${guideCategoryRouteSlug(category)}/${topic}/`,
        title: copy.h1,
        fullTitle: copy.fullTitle,
        description: copy.description,
        h1: copy.h1,
        skipLeadDescription: true,
        // Same reasoning as the category pages above: no /zh counterpart
        // exists, so no alternate pair is emitted.
        // Below the threshold the page is real but must not join the index: it
        // cannot outrank its own parent with one article, and publishing it
        // spends crawl budget the parent needs. It still lists that article, so
        // a reader who lands here is served — only the indexer is told to skip.
        noindex: !indexable,
        // Below the threshold the page is a crawl PATH, not a destination: it
        // must not be indexed, but its article links have to stay followable or
        // the one or two guides it lists lose the inbound link this page just
        // created for them. /auth keeps nofollow — its links lead nowhere new.
        noindexFollow: !indexable,
        body: `
      ${renderProductBreadcrumb([
        { name: "Home", href: "/" },
        { name: "Guides", href: "/guides" },
        { name: GUIDE_CATEGORY_LABELS[category].en, href: `/guides/${guideCategoryRouteSlug(category)}/` },
        { name: GUIDE_TOPIC_LABELS[topic].en, href: `/guides/${guideCategoryRouteSlug(category)}/${topic}/` },
      ])}
      <section style="padding: 22px 0;">
        <p style="margin: 0 0 14px; font-size: 1.05rem; color: #334155;">${escapeHtml(copy.intro)}</p>
        <p style="margin: 0 0 14px; font-size: 0.88rem; color: #475569; font-weight: 600;">By <strong>BalanceBikeToddler Editorial Team</strong> · ${cards.length} published guide${cards.length === 1 ? "" : "s"}${indexable ? "" : " · this combination is still growing"}</p>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 14px; font-size: 1.5rem;">${escapeHtml(copy.listHeading)}</h2>
        ${filterCardGrid(cards, "No guides in this combination yet — the parent topic page lists everything published so far.")}
      </section>
      ${
        copy.faqs.length
          ? `<section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Common questions</h2>
        ${copy.faqs
          .map(
            (faq) => `<div style="padding: 10px 0; border-top: 1px solid #f1f5f9;">
          <h3 style="margin: 0 0 6px; font-size: 1.05rem; color: #0f172a;">${escapeHtml(faq.q)}</h3>
          <p style="margin: 0; color: #334155;">${escapeHtml(faq.a)}</p>
        </div>`,
          )
          .join("")}
      </section>`
          : ""
      }
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.35rem;">Keep reading</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li style="margin-bottom: 6px;"><a href="${escapeHtml(parentPath)}">${escapeHtml(hasTopicChannelPage(topic) ? `${GUIDE_TOPIC_LABELS[topic].en} — all categories` : "All guides")}</a></li>
          <li style="margin-bottom: 6px;"><a href="/guides/${guideCategoryRouteSlug(category)}/">${escapeHtml(GUIDE_CATEGORY_LABELS[category].en)} — every topic</a></li>
          ${siblingTopics
            .map((other) => `<li style="margin-bottom: 6px;"><a href="/guides/${guideCategoryRouteSlug(category)}/${other}/">${escapeHtml(GUIDE_CATEGORY_LABELS[category].en)} ${escapeHtml(GUIDE_TOPIC_NOUN[other].en)}</a></li>`)
            .join("")}
          <li style="margin-bottom: 6px;"><a href="/products/${guideCategoryProductSlug(category)}/">${escapeHtml(GUIDE_CATEGORY_LABELS[category].en)} product hub</a></li>
        </ul>
      </section>
    `,
        jsonLd: filterListSchemas(
          `${PUBLIC_SITE_BASE}/guides/${guideCategoryRouteSlug(category)}/${topic}/`,
          `${copy.h1} | BalanceBikeToddler`,
          copy.description,
          cards,
          copy.faqs,
        ).filter((node) => (node as { "@type"?: string })["@type"] !== "FAQPage" || copy.faqs.length > 0),
      });
    }
  }

  return pages;
}

/**
 * Chinese guides category hubs: /zh/guides/<category>/ (M4, 2026-12-31 audit).
 *
 * Until this shipped the Chinese corpus had exactly two listing pages —
 * /zh/guides (one flat list of 116 articles) and /zh/news — so every Chinese
 * guide sat at depth 4 under a single hub and a reader who wanted "推车指南"
 * had to scroll past strollers, balance bikes, bicycles and scooters alike.
 * These five pages are the Chinese mirror of /guides/<category>/: same
 * category filter, Chinese card copy (zh.title + seo.zh.description, because
 * zh.summary is empty on every published record), Chinese-only chrome.
 *
 * Why a separate builder rather than a parameter on renderGuidesCategoryPages:
 * that function also emits 35 composite pages (/guides/<category>/<topic>/)
 * that have no Chinese edition, and its card text + JSON-LD are hard-wired to
 * English (meta label, inLanguage, breadcrumb labels). Threading a `lang`
 * through it would mean touching every string twice; the zh page is ~120 lines
 * and shares the same helpers (filterCardGrid, guideRoutePath,
 * buildGuidesCategoryCopy with lang="zh").
 *
 * NOT composite pages: a zh topic-filtered index would be 35 more thin pages
 * for a corpus whose zh guides are 116 and mostly 3-9 per combination. The
 * zh hub's shared nav ("按品类浏览中文指南") carries the category axis, and a
 * topic filter stays on the hub itself.
 *
 * Indexability: all five carry enough articles (21-29 each, 2026-12-31
 * snapshot) to be indexable on their own; no noindex branch is needed. They
 * are also in the sitemap (see staticNoCmsPaths) and in the zh route manifest
 * (see zhRoutePaths) so the SPA's hasZhVariant() recognises them.
 */
function renderZhGuideCategoryPages(cmsGuides: CmsGuide[] = []): RoutePage[] {
  const pages: RoutePage[] = [];

  const hasZhBody = (record: { zh?: { title?: string; content?: string } }): boolean =>
    Boolean(String(record?.zh?.title || "").trim() && String(record?.zh?.content || "").trim());

  // Chinese card text. zh.summary is empty on all 116 published records
  // (verified 2026-12-31), so the fallback to seo.zh.description is the
  // normal path, not an edge case; the empty string is a last resort that
  // filterCardGrid tolerates but which should never be hit for a published
  // zh guide. The meta line uses the same topic vocabulary as /zh/guides so a
  // card reads identically on the hub and on its category page.
  const zhCardsByCategory = new Map<string, FilterCard[]>();
  for (const guide of cmsGuides) {
    const route = guideRoutePath(guide);
    if (!route || !hasZhBody(guide)) continue;
    const category = guideProductCategory(guide);
    if (!(GUIDE_CATEGORY_IDS as readonly string[]).includes(category)) continue;
    const title = pickText(guide.zh?.title, "");
    if (!title) continue;
    const topic = guideTopicCategory(guide);
    const card: FilterCard = {
      title,
      summary: pickText(guide.zh?.summary, guide.seo?.zh?.description, ""),
      meta: `${ZH_ARTICLE_LABELS.topicLabels[topic] || "选购指南"} · ${isoDay(guide.publishedAt) || isoDay(guide.updatedAt) || FALLBACK_PAGE_DATE}`,
      mod: isoDay(languageModifiedStamp(guide, true)) || isoDay(guide.publishedAt) || FALLBACK_PAGE_DATE,
      path: zhRoutePath(route),
      image: toPublicImageUrl(pickText(guide.imageUrl)),
      fit: "contain" as const,
    };
    const list = zhCardsByCategory.get(category);
    if (list) list.push(card);
    else zhCardsByCategory.set(category, [card]);
  }

  const sortCards = (cards: FilterCard[]): FilterCard[] =>
    [...cards].sort((a, b) => String(b.mod || "").localeCompare(String(a.mod || "")));

  for (const category of GUIDE_CATEGORY_IDS) {
    const labelZh = GUIDE_CATEGORY_LABELS[category].zh;
    const slug = guideCategoryRouteSlug(category);
    const route = `/zh/guides/${slug}/`;
    const zhCopy = buildGuidesCategoryCopy(category, "zh");
    const cards = sortCards(zhCardsByCategory.get(category) || []);
    const canonical = `${PUBLIC_SITE_BASE}${route}`;
    const faqs = zhCategoryFaqs(category);

    // Same date derivation as filterListSchemas: datePublished is the oldest
    // publication a card prints, dateModified the newest write a card carries.
    // A page whose dates move when the underlying articles do not is a lie the
    // sitemap then repeats (see the guidesAxisLastmod note in the Worker).
    const cardDates = cards
      .flatMap((card) => String(card.meta || "").match(/\d{4}-\d{2}-\d{2}/g) || [])
      .sort();
    const modDates = cards
      .map(
        (card) =>
          (String(card.mod || "").match(/\d{4}-\d{2}-\d{2}/) || [])[0] ||
          (String(card.meta || "").match(/\d{4}-\d{2}-\d{2}/g) || []).slice(-1)[0],
      )
      .filter((stamp): stamp is string => Boolean(stamp))
      .sort();
    const pageDates = cardDates.length
      ? {
          published: cardDates[0],
          modified: modDates.length ? modDates[modDates.length - 1] : cardDates[cardDates.length - 1],
        }
      : { published: FALLBACK_PAGE_DATE, modified: FALLBACK_PAGE_DATE };

    pages.push({
      route,
      title: zhCopy.h1,
      fullTitle: zhCopy.fullTitle,
      description: zhCopy.description,
      h1: zhCopy.h1,
      skipLeadDescription: true,
      // zh <-> en pair: both self-canonical, x-default on the English URL,
      // matching the hub pair languageAlternates already emits.
      alternates: languageAlternates(`/guides/${slug}/`),
      body: `
      ${breadcrumbTrail([
        { name: "首页", href: "/" },
        { name: ZH_ARTICLE_LABELS.guidesHub, href: "/zh/guides" },
        { name: labelZh, href: route },
      ])}
      <section style="padding: 22px 0;">
        <p style="margin: 0 0 14px; font-size: 1.05rem; color: #334155;">${escapeHtml(zhCopy.intro)}</p>
        <p style="margin: 0 0 14px; font-size: 0.88rem; color: #475569; font-weight: 600;">共 ${cards.length} 篇中文指南。</p>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 14px; font-size: 1.5rem;">${escapeHtml(zhCopy.h1)}</h2>
        ${filterCardGrid(cards, `暂无${labelZh}中文指南，敬请期待。`)}
      </section>
      ${
        faqs.length
          ? `<section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">选购要点小结</h2>
        <p style="margin: 0 0 14px; font-size: 0.95rem; color: #334155; line-height: 1.8;">以上 ${cards.length} 篇指南依据公开规格、标准框架与公开召回记录整理，不开展自有测试。先从使用者的身高、体重与出行场景出发，再逐项对照车型公开参数，比只看年龄标签更稳妥。</p>
        <h2 style="margin: 18px 0 12px; font-size: 1.5rem;">常见问题</h2>
        ${faqs
          .map(
            (faq) => `<div style="padding: 10px 0; border-top: 1px solid #f1f5f9;">
          <h3 style="margin: 0 0 6px; font-size: 1.05rem; color: #0f172a;">${escapeHtml(faq.q)}</h3>
          <p style="margin: 0; color: #334155; line-height: 1.8;">${escapeHtml(faq.a)}</p>
        </div>`,
          )
          .join("")}
      </section>`
          : ""
      }
      ${renderZhGuideCategoryNavHtml(category)}
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">其他品类</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          ${GUIDE_CATEGORY_IDS.filter((other) => other !== category)
            .map((other) => `<li style="margin-bottom: 6px;"><a href="${escapeHtml(zhGuideCategoryHref(other))}">${escapeHtml(GUIDE_CATEGORY_LABELS[other].zh)}选购指南</a></li>`)
            .join("")}
          <li style="margin-bottom: 6px;"><a href="/zh/guides">全部中文指南</a></li>
          <li style="margin-bottom: 6px;"><a href="/products/${guideCategoryProductSlug(category)}/">${escapeHtml(labelZh)}产品页</a></li>
        </ul>
      </section>
    `,
      // Hand-built rather than filterListSchemas: that helper hardcodes
      // inLanguage "en" and English breadcrumb names ("Home", "Guides"), and
      // check:zh-english / check:jsonld both read those strings on a zh page.
      // Shape mirrors renderZhHub so the entity-graph pass rewrites the author
      // into the editorial desk node (#editorial-desk) exactly once.
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "首页", item: `${PUBLIC_SITE_BASE}/` },
            { "@type": "ListItem", position: 2, name: ZH_ARTICLE_LABELS.guidesHub, item: `${PUBLIC_SITE_BASE}/zh/guides` },
            { "@type": "ListItem", position: 3, name: labelZh, item: canonical },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: zhCopy.h1,
          url: canonical,
          description: zhCopy.description,
          inLanguage: "zh-CN",
          author: { "@type": "Organization", name: "BalanceBikeToddler Editorial Team" },
          datePublished: pageDates.published,
          dateModified: pageDates.modified,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: cards.length,
            itemListElement: cards.map((card, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: card.title,
              url: `${PUBLIC_SITE_BASE}${card.path}`,
            })),
          },
        },
        ...(faqs.length
          ? [
              {
                "@context": "https://schema.org",
                "@type": "FAQPage",
                inLanguage: "zh-CN",
                mainEntity: faqs.map((faq) => ({
                  "@type": "Question",
                  name: faq.q,
                  acceptedAnswer: { "@type": "Answer", text: faq.a },
                })),
              },
            ]
          : []),
      ],
    });
  }

  return pages;
}

/**
 * The /products/ hub slug for a guide category id.
 *
 * Fourth mapping between vocabularies in this file's neighbourhood, so it is
 * worth saying why it is not imported: productCategoryPaths.ts speaks the
 * product-core vocabulary (balance_bike / kids_bikes / ...), and translating
 * guide ids through it needs the same hop every time. Only two call sites need
 * the public slug, both in the composite builder, so the table lives next to
 * them. Anything that grows beyond that should move to productCategoryPaths.ts.
 */
function guideCategoryProductSlug(category: string): string {
  switch (category) {
    case "stroller":
      return "strollers";
    case "balance":
      return "balance-bikes";
    case "bicycle":
      return "kids-bikes";
    case "scooter":
      return "kids-scooters";
    case "electric_car":
      return "electric-cars";
    default:
      return "strollers";
  }
}

function renderFilterPages(
  cmsGuides: CmsGuide[] = [],
  cmsNews: CmsNews[] = [],
  cmsEvaluations: CmsEvaluation[] = [],
  productMap: Map<string, CmsProductLite> = new Map(),
): RoutePage[] {
  // Cards for one guides topic page. Each /guides/<topic> index lists only its
  // own topic's articles: /guides already lists the whole library, and the
  // per-topic pages existed to give every topic a unique listing (and a unique
  // title/description) rather than a second copy of the library.
  const guideCardsByTopic = (topic: string): FilterCard[] =>
    cmsGuides.flatMap((guide) => {
      const route = guideRoutePath(guide);
      if (!route || guideTopicCategory(guide) !== topic) return [];
      return [
        {
          title: pickText(guide.en?.title, guide.zh?.title, guide.id),
          // The hub prints seo.en.description; print the article's own
          // opening here so the two listings are not the same document.
          summary: guideCardTeaser(guide),
          meta: `${topic.replace(/_/g, " ")} · ${isoDay(guide.publishedAt) || isoDay(guide.updatedAt) || FALLBACK_PAGE_DATE}`,
          mod: isoDay(languageModifiedStamp(guide, false)) || isoDay(guide.publishedAt) || FALLBACK_PAGE_DATE,
          path: route,
          image: toPublicImageUrl(pickText(guide.imageUrl)),
          fit: "contain" as const,
        },
      ];
    });
  const reviewCardsByType = (reviewType: string): FilterCard[] =>
    cmsEvaluations.flatMap((item) => {
      const route = evaluationRoutePath(item);
      if (!route || cmsSlugify(item.type || "single") !== reviewType) return [];
      return [
        {
          title: pickText(item.en?.title, item.zh?.title, item.id),
          // The hub keeps verdict.slice(0, 140); the channel prints the
          // published pros/cons instead, clipped to keep the body near its
          // old size. See clipTeaser / reviewCardTeaser above.
          summary: reviewCardTeaser(item),
          meta: `${reviewType} review · ${pickText(item.updatedAt, item.publishedAt).slice(0, 10) || "2026"}`,
          mod: pickText(item.updatedAt, item.publishedAt).slice(0, 10) || undefined,
          path: route,
          // Same resolution as the hub. These two used to diverge: the hub
          // used reviewCardImage() (product first, evaluation second) while
          // this channel read the evaluation's own imageUrl, so 3 of the 24
          // published single reviews rendered as text-only cards here even
          // though 2 of them had a perfectly good product cover. One resolver
          // for both listings, or the two keep drifting.
          image: reviewCardImage(item, productMap),
          fit: "contain" as const,
        },
      ];
    });
  const newsCardsByCategory = (category: string): FilterCard[] =>
    cmsNews.flatMap((item) => {
      const route = newsRoutePath(item);
      if (!route || String(item.category || "").trim() !== category) return [];
      return [
        {
          title: pickText(item.en?.title, item.zh?.title, item.id),
          summary: newsCardTeaser(item),
          meta: `${newsCategoryLabel(item)} · ${isoDay(item.publishedAt) || isoDay(item.updatedAt) || FALLBACK_PAGE_DATE}`,
          mod: isoDay(languageModifiedStamp(item, false)) || isoDay(item.publishedAt) || FALLBACK_PAGE_DATE,
          path: route,
          image: toPublicImageUrl(pickText(item.imageUrl)),
          fit: "cover" as const,
        },
      ];
    });
  const NEWS_CHANNEL_LINKS = [
    { href: "/news/brand_news", label: "Brand news" },
    { href: "/news/industry", label: "Industry trends" },
    { href: "/news/new_product", label: "New products" },
    { href: "/news/science", label: "Science & safety" },
  ];
  const configs: FilterPageConfig[] = [
    // Guides topic pages. Every value except the cards comes from
    // GUIDES_TOPIC_PAGES (src/lib/guidesTopicPages.ts) — the same module the
    // check:spatitles guard reads, so the two render paths cannot drift.
    ...GUIDES_TOPIC_PAGE_IDS.map((topic) => ({
      route: `/guides/${topic}`,
      title: GUIDES_TOPIC_PAGES[topic].h1,
      fullTitle: GUIDES_TOPIC_PAGES[topic].fullTitle,
      description: GUIDES_TOPIC_PAGES[topic].description,
      introHeading: GUIDES_TOPIC_PAGES[topic].introHeading,
      introParagraphs: GUIDES_TOPIC_PAGES[topic].introParagraphs,
      cards: guideCardsByTopic(topic),
      emptyNote: "Guides are being published — check back shortly.",
      faqs: GUIDES_TOPIC_PAGES[topic].faqs,
      exploreLinks: GUIDES_TOPIC_EXPLORE_LINKS[topic],
    })),
    {
      route: "/news/industry",
      title: "Kids Mobility Industry Trends",
      fullTitle: "Kids Mobility Industry Trends & Updates | BalanceBikeToddler",
      description:
        "Market trends, regulatory moves, and supply-chain shifts across the kids bike, stroller, and ride-on industry — with named sources and dates.",
      introHeading: "What is moving in the kids mobility industry?",
      introParagraphs: [
        "The industry side of kids mobility moves on three tracks at once: regulation (standards revisions and recall activity), manufacturing shifts (where frames, batteries, and seats are made), and demand patterns (what parents search for season after season). Industry stories here are selected when they can change what a family should buy or avoid in the next few months.",
        "Every entry carries a date and a category so a trend can be followed across updates instead of being a one-off headline. Where a claim comes from a company or a regulator, the source is named in the story.",
        "For product-level consequences of a trend, the comparisons in the review center score the current field of options on one rubric, so a market shift can be read straight into a shortlist change.",
      ],
      cards: newsCardsByCategory("industry"),
      emptyNote: "No industry stories yet — the channel is updated as the market moves.",
      faqs: [
        {
          q: "How often is this channel updated?",
          a: "As trends and regulatory changes land. Each story is dated, and the news hub lists every published item.",
        },
        {
          q: "Are industry stories independent of brands?",
          a: "Yes. Company-sourced claims are attributed to the company, and coverage is not placed or sponsored.",
        },
      ],
      exploreLinks: [
        { href: "/news", label: "News hub" },
        ...NEWS_CHANNEL_LINKS.filter((link) => link.href !== "/news/industry"),
        { href: "/reviews/compare", label: "Side-by-side comparisons" },
      ],
    },
    {
      route: "/news/new_product",
      title: "New Product Launches",
      fullTitle: "New Kids Bike & Stroller Launches | BalanceBikeToddler",
      description:
        "Fresh launches across balance bikes, kids bikes, strollers, and ride-on cars — what is new, who it fits, and how it changes the shortlist.",
      introHeading: "Which launches are worth a look?",
      introParagraphs: [
        "A launch only matters if it changes the buying decision: a new size run, a materially lighter frame, a fold that finally fits a small trunk, or a price that resets a category. New-product entries here are filtered to launches with that kind of consequence, and each one states who the product fits and what it replaces.",
        "Launch coverage is deliberately cautious on claims: spec-sheet numbers are reported as manufacturer claims until we complete our own source-based analysis, and the entry links to the relevant product hub so the launch can be compared against what is already on the market.",
        "If a launched product enters the review pipeline, the story is updated with a link to its review page so readers can follow it from announcement to verdict.",
      ],
      cards: newsCardsByCategory("new_product"),
      emptyNote: "No launch stories yet — new entries appear as products ship.",
      faqs: [
        {
          q: "Do you review every product you cover?",
          a: "No. Launch coverage reports what a product claims; a full review adds our own source-based analysis and scoring. When a covered product has been reviewed, the story links to the review.",
        },
        {
          q: "How soon after a launch does coverage appear?",
          a: "When launch details are public and dated. Spec-sheet claims are always labeled as claims until we verify them against a primary source.",
        },
      ],
      exploreLinks: [
        { href: "/news", label: "News hub" },
        ...NEWS_CHANNEL_LINKS.filter((link) => link.href !== "/news/new_product"),
        { href: "/products", label: "Product directory" },
      ],
    },
    {
      route: "/news/brand_news",
      title: "Brand News & Company Updates",
      fullTitle: "Kids Mobility Brand News & Updates | BalanceBikeToddler",
      description:
        "Brand announcements, expansions, and recalls worth knowing from the kids mobility market — tracked with dates and primary sources.",
      introHeading: "What are brands changing?",
      introParagraphs: [
        "Brand news covers the company-level decisions that eventually reach the product page: distribution changes, warranty updates, safety notices, and recalls. These are the stories a buyer should check after choosing a shortlist, because they can quietly change support quality long after a purchase.",
        "Recall and safety notices are treated with the highest priority and link to the regulator's page where one exists. Marketing announcements are covered only when they include a factual change a buyer can verify.",
        "Each entry is dated and categorized so a brand's track record can be scanned quickly before committing to a model.",
      ],
      cards: newsCardsByCategory("brand_news"),
      emptyNote: "No brand stories yet — the channel fills as companies announce.",
      faqs: [
        {
          q: "Do you cover every brand announcement?",
          a: "No. Coverage focuses on factual changes that affect a buying or ownership decision, such as recalls, warranty updates, and distribution shifts.",
        },
        {
          q: "Where do recall notices come from?",
          a: "From regulator publications such as CPSC notices, linked directly so the primary source is always one click away.",
        },
      ],
      exploreLinks: [
        { href: "/news", label: "News hub" },
        ...NEWS_CHANNEL_LINKS.filter((link) => link.href !== "/news/brand_news"),
        { href: "/transparency/testing-methodology/", label: "Methodology" },
      ],
    },
    {
      route: "/news/science",
      title: "Safety Science & Research",
      fullTitle: "Child Safety Science & Research | BalanceBikeToddler",
      description:
        "Safety research, standards updates, and testing context for child seats, bikes, and helmets — translated into practical buying guidance.",
      introHeading: "What does the research say?",
      introParagraphs: [
        "Science-channel stories translate research and standards work into buying language: what a revised bicycle or restraint standard actually changes, which injury patterns a design change addresses, and how testing conditions differ from daily use. The goal is that a parent can read one story and know whether the finding should move a product up or down a shortlist.",
        "Sources are primary where possible — standards bodies, regulator guidance, and peer-reviewed work — and every story separates what the evidence shows from what it implies. Shop-floor claims are not treated as findings.",
        "For how these findings feed into scoring, the methodology page documents the rubric each review applies.",
      ],
      cards: newsCardsByCategory("science"),
      emptyNote: "No science stories yet — entries appear as standards and research move.",
      faqs: [
        {
          q: "Are the studies cited peer-reviewed?",
          a: "Where a story relies on research, the source type is stated. Standards and regulator guidance are cited directly to the issuing body.",
        },
        {
          q: "How does research connect to your scores?",
          a: "Findings inform the rubric weights — for example, what matters most for stopping control — and the methodology page explains the mapping.",
        },
      ],
      exploreLinks: [
        { href: "/news", label: "News hub" },
        ...NEWS_CHANNEL_LINKS.filter((link) => link.href !== "/news/science"),
        { href: "/transparency/testing-methodology/", label: "Methodology" },
        { href: "/products/safety-seats/", label: "Safety seats hub" },
      ],
    },
    {
      route: "/reviews/single",
      title: "Single-Product Reviews",
      fullTitle: "Single-Product Reviews: Sourced Scores | BalanceBikeToddler",
      description:
        "Every published single-product review: lab-style scores for safety, comfort, portability, features, and value, with a verdict you can trace.",
      introHeading: "How does a single-product review work?",
      introParagraphs: [
        "Each single-product review scores one product on the same five axes — safety, comfort, portability, features, and value for money — so a score always means the same thing regardless of category or brand. The verdict is short and traceable: it names the use case the product fits best and the trade-off a buyer accepts.",
        "Scores are anchored to the published rubric on the methodology page, not to feel. Where two sizes or variants of one model exist, each variant gets its own review page so a shared name never hides a different score.",
        "Use the cards below to open any review, or browse a category hub first if you would rather start from the product type than from a name.",
      ],
      cards: reviewCardsByType("single"),
      emptyNote: "Single-product reviews are being published — check back shortly.",
      faqs: [
        {
          q: "What do the five scores mean?",
          a: "Safety covers control and stopping; comfort covers daily-use ergonomics; portability covers weight and fold; features cover what the product adds; value weighs price against the other four.",
        },
        {
          q: "Why does one model sometimes have two review pages?",
          a: "Variants can differ in weight, fold, or harness. Scoring each variant separately keeps the numbers honest instead of averaging them under one name.",
        },
      ],
      exploreLinks: [
        { href: "/reviews", label: "Review center" },
        { href: "/reviews/compare", label: "Side-by-side comparisons" },
        { href: "/products", label: "Product directory" },
      ],
    },
    {
      route: "/reviews/compare",
      title: "Side-by-Side Comparisons",
      fullTitle: "Side-by-Side Product Comparisons | BalanceBikeToddler",
      description:
        "Head-to-head comparisons across all seven product categories — balance bikes to safety seats — scored on the same rubric so winners are clear.",
      introHeading: "How do the comparisons pick winners?",
      introParagraphs: [
        "Every comparison puts products from one category on the same rubric and names a winner per use case rather than one overall champion: the lightest for carrying, the safest for hills, the best value for a first purchase. That keeps the answer honest for families whose priorities differ.",
        "Each comparison lists real specifications — weight, fold size, age range, and price band — next to the scores, so the numbers behind a verdict can be checked without leaving the page.",
        "There is one comparison for each of the seven product categories, from balance bikes to child safety seats. Follow a card below, or start from a category hub if you are still choosing the product type.",
      ],
      cards: reviewCardsByType("compare"),
      emptyNote: "Comparisons are being published — check back shortly.",
      faqs: [
        {
          q: "Why one comparison per category?",
          a: "Comparing across categories trades depth for breadth. One focused comparison per category lets every candidate be scored against the same alternatives.",
        },
        {
          q: "How is a winner chosen?",
          a: "By use case: each comparison names the best pick for the common family scenarios in that category instead of a single overall winner.",
        },
      ],
      exploreLinks: [
        { href: "/reviews", label: "Review center" },
        { href: "/reviews/single", label: "Single-product reviews" },
        { href: "/products", label: "Product directory" },
      ],
    },
  ];
  return configs.map(renderFilterListPage);
}

/**
 * Static homepage. The shipped dist/index.html is a bare SPA shell whose only
 * real <a> tags point at About / transparency footer links — crawlers landing
 * on "/" cannot forensicise the product space or article layer from it, which
 * is the root cause of the GSC "Discovered - currently not indexed" backlog
 * (38 article pages + 6 of 7 product hubs). This route renders a real homepage
 * with a site nav, the 7 product hubs, recent guides/news/reviews, and a
 * footer so every major route is one click from "/".  R38 (2026-09-27).
 */
function renderHomePage(
  cmsGuides: CmsGuide[] = [],
  cmsNews: CmsNews[] = [],
  cmsEvaluations: CmsEvaluation[] = [],
): RoutePage {
  const NAV_LINKS: Array<{ href: string; label: string }> = [
    { href: `${PUBLIC_SITE_BASE}/products`, label: "Products" },
    { href: `${PUBLIC_SITE_BASE}/guides`, label: "Guides" },
    { href: `${PUBLIC_SITE_BASE}/reviews`, label: "Reviews" },
    { href: `${PUBLIC_SITE_BASE}/news`, label: "News" },
    { href: `${PUBLIC_SITE_BASE}/about`, label: "About" },
    { href: `${PUBLIC_SITE_BASE}/transparency/testing-methodology/`, label: "Testing Method" },
  ];
  const navHtml = `<nav style="display:flex;flex-wrap:wrap;gap:18px;padding:14px 0;border-bottom:1px solid #e2e8f0;font-family:Arial,sans-serif;font-weight:700;font-size:0.95rem;">${NAV_LINKS.map((l) => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`).join("")}</nav>`;

  const hubCards = renderCategoryHubSections(
    PRODUCT_CATEGORY_PAGES,
    () => 0,
    (meta, _count, primary) => `
    <section style="border:1px solid #e2e8f0;border-radius:16px;padding:16px;background:#fff;">
      <h3 style="margin:0 0 8px;font-size:${primary ? "1.05rem" : "0.95rem"};"><a href="${PUBLIC_SITE_BASE}/products/${meta.slug}/">${escapeHtml(meta.label)}</a></h3>
      <p style="margin:0;font-size:0.9rem;color:#475569;line-height:1.55;">${escapeHtml(meta.description)}</p>
    </section>`,
  );

  // Recent guides (max 5)
  const guideLinks = cmsGuides.slice(0, 5).flatMap((guide) => {
    const route = guideRoutePath(guide);
    if (!route) return [];
    return [{
      title: pickText(guide.en?.title, guide.zh?.title, guide.id),
      url: `${PUBLIC_SITE_BASE}${route}`,
    }];
  });
  // Recent news (max 5)
  const newsLinks = cmsNews.slice(0, 5).flatMap((item) => {
    const route = newsRoutePath(item);
    if (!route) return [];
    return [{
      title: pickText(item.en?.title, item.zh?.title, item.id),
      url: `${PUBLIC_SITE_BASE}${route}`,
    }];
  });
  // Recent reviews (max 5)
  const reviewLinks = cmsEvaluations.slice(0, 5).flatMap((item) => {
    const route = evaluationRoutePath(item);
    if (!route) return [];
    return [{
      title: pickText(item.en?.title, item.en?.verdict, item.id),
      url: `${PUBLIC_SITE_BASE}${route}`,
    }];
  });

  const articleColumns: Array<{ heading: string; indexHref: string; indexLabel: string; items: Array<{ title: string; url: string }> }> = [
    { heading: "Recent Guides", indexHref: `${PUBLIC_SITE_BASE}/guides`, indexLabel: "All guides", items: guideLinks },
    { heading: "Recent News", indexHref: `${PUBLIC_SITE_BASE}/news`, indexLabel: "All news", items: newsLinks },
    { heading: "Recent Reviews", indexHref: `${PUBLIC_SITE_BASE}/reviews`, indexLabel: "All reviews", items: reviewLinks },
  ];
  const articleSection = articleColumns.map((col) => `
    <section style="border:1px solid #e2e8f0;border-radius:16px;padding:16px;background:#fff;">
      <h3 style="margin:0 0 10px;font-size:1.05rem;">${escapeHtml(col.heading)}</h3>
      <ul style="margin:0 0 8px;padding-left:1.1rem;line-height:1.65;">
        ${col.items.length
          ? col.items.map((i) => `<li><a href="${escapeHtml(i.url)}">${escapeHtml(i.title)}</a></li>`).join("")
          : `<li><a href="${escapeHtml(col.indexHref)}">${escapeHtml(col.indexLabel)}</a></li>`}
      </ul>
      <p style="margin:0;font-size:0.85rem;"><a href="${escapeHtml(col.indexHref)}">${escapeHtml(col.indexLabel)} →</a></p>
    </section>`).join("");

  // Shared list — see ENTITY_SAME_AS (single source for the handle).
  const entitySameAs = ENTITY_SAME_AS;
  const homeSchemas = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      logo: "https://balancebiketoddler.com/favicon-512x512.png",
      sameAs: entitySameAs,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "BalanceBikeToddler",
      url: "https://balancebiketoddler.com/",
      description: "Evidence-based balance bikes, kids bikes, strollers, ride-on cars, and child safety seats with verified scores and source-backed reviews.",
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        name: "BalanceBikeToddler",
        url: "https://balancebiketoddler.com/",
        logo: "https://balancebiketoddler.com/favicon-512x512.png",
        sameAs: entitySameAs,
      },
    },
  ];
  return {
    route: "",
    title: "Evidence-based kids ride-on & safety gear",
    // Without an explicit fullTitle the homepage shipped
    // "BalanceBikeToddler | BalanceBikeToddler" — the brand repeated twice.
    fullTitle: "Evidence-Based Kids Mobility Reviews | BalanceBikeToddler",
    description: "Evidence-based balance bikes, kids bikes, strollers, ride-on cars, and child safety seats with verified scores and source-backed reviews.",
    // No alternates: the homepage has no translated edition, and its currency
    // views are the same HTML canonicalizing back to "/". Declaring hreflang
    // for them pointed Google at non-canonical targets (removed 2026-10-25).
    alternates: [],
    skipTitleH1: true,
    // The homepage's Largest Contentful Paint is the hero's background image.
    // A CSS `background-image` is invisible to the HTML parser, so the
    // browser only learned about the 141 KB file when React painted the hero
    // - which put the download behind the whole entry bundle. Preloading it
    // from the document head starts the request in parallel with the scripts.
    // The URL comes from src/lib/heroImages.ts, the same module the SPA
    // renders the hero from, so the two cannot drift apart.
    //
    // There is no preconnect any more. The photograph is served from this
    // origin (src/lib/heroImages.ts says why), and a preconnect to our own
    // host buys nothing: it spends a header on a connection that is already
    // open.
    preloadImage: HERO_BG_IMAGES[0],
    preconnectOrigins: [],
    body: `
      ${navHtml}
      <section style="padding:30px 0 22px;">
        <p style="margin:0 0 10px;font-size:0.72rem;letter-spacing:0.2em;text-transform:uppercase;color:#c2410c;font-weight:900;">BalanceBikeToddler</p>
        <h1 style="margin:0 0 12px;font-size:clamp(2rem,4vw,3.15rem);line-height:1.12;">Evidence-based kids ride-on &amp; safety gear</h1>
        <p style="margin:0;font-size:1.08rem;color:#334155;max-width:52rem;">Compare balance bikes, kids bikes, strollers, ride-on cars, and child safety seats with lab scores, certification context, and source-backed reviews.</p>
      </section>
      <section style="padding:22px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 12px;font-size:1.4rem;">Gear we cover</h2>
        <p style="margin:0 0 14px;">BalanceBikeToddler helps parents choose safe ride-on gear: the balance bike for first riders, the kids scooter for school runs, the kids bike for confident pedalers, the jogging stroller for active families, and the kids electric car for backyard adventures.</p>
        <p style="margin:0 0 14px;">Every balance bike, kids scooter, and kids bike is scored on stability, braking, and age fit. The jogging stroller picks focus on suspension and maneuverability, while the kids electric car reviews cover speed limits and parent controls. Start with your child's age and routine, then open any guide or review for the full evidence.</p>
      </section>
      <section style="padding:0 0 22px;">
        <h2 style="margin:0 0 14px;font-size:1.4rem;">Browse by category</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
          ${hubCards}
        </div>
      </section>
      <section style="padding:22px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 14px;font-size:1.4rem;">Latest articles</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;">
          ${articleSection}
        </div>
      </section>
      <section style="padding:22px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 10px;font-size:1.3rem;">Why parents trust BalanceBikeToddler</h2>
        <p style="margin:0 0 10px;">Reviews cite named sources - manufacturer specifications, public safety records, and aggregated owner feedback - so a claim can be checked against the product page.</p>
        <ul style="margin:0;padding-left:1.2rem;line-height:1.65;">
          <li>Weight and brake-setup comparisons taken from published manufacturer specifications.</li>
          <li>Durability signals drawn from long-run owner feedback and public recall notices.</li>
          <li>ISO 8098 and ASTM F963 reference for safety baselines.</li>
        </ul>
      </section>
    `,
    jsonLd: homeSchemas,
  };
}

function renderAboutPage(): RoutePage {
  const stats = [
    { value: "4", label: "evidence checks" },
    { value: "3", label: "source types" },
    { value: "2026-08-15", label: "updated" },
  ];
  const auditRows = [
    { check: "1. Manufacturer weight", evidence: "Published weight for the full riding setup, including pedals and guards", why: "Makes two bikes comparable on the same basis" },
    { check: "2. Brake setup", evidence: "Published brake type, lever reach, and age rating", why: "Shows whether a child can realistically reach and modulate the brake" },
    { check: "3. Q-factor review", evidence: "Published pedal stance figures checked against fit guidance", why: "Flags awkward or risky leg posture" },
    { check: "4. Durability signals", evidence: "Repeated failure themes in aggregated owner feedback and public recall notices", why: "Shows what actually fails months later" },
  ];
  return {
    route: "/about",
    title: "Who is behind the recommendations?",
    description: "Editorial process, trust signals, and source-backed context for the site.",
    body: `
      ${breadcrumbTrail([
        { name: "Home", href: "/" },
        { name: "About" },
      ])}
      <section style="padding: 22px 0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">How do we work?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> we review the evidence first, then write the recommendation, and then attach named sources so parents can verify the claim.</p>
        <p style="margin: 0 0 14px;">BalanceBikeToddler is built around a simple rule: the evidence should come first and the link should come later. That means the site explains what it sees, why it matters, and how a parent can verify the claim independently.</p>
        <p style="margin: 0 0 14px; font-size: 0.88rem; color: #475569; font-weight: 600;">By <strong>BalanceBikeToddler Editorial Team</strong> · <time datetime="2026-08-15">Published 2026-08-15</time> · <time datetime="2026-08-15">Updated 2026-08-15</time></p>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin: 18px 0 0;">
          ${stats.map((item) => `
            <div style="border:1px solid #e2e8f0; border-radius:18px; padding:14px 16px; background:#fff;">
              <p style="margin:0; font-size:1.4rem; font-weight:800; color:#0f172a;">${escapeHtml(item.value)}</p>
              <p style="margin:4px 0 0; font-size:0.78rem; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:#64748b;">${escapeHtml(item.label)}</p>
            </div>
          `).join("")}
        </div>
        <figure style="margin: 18px 0 0; padding: 14px 16px; border-left: 4px solid #f97316; background: #fff7ed;">
          <blockquote cite="https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API" style="margin: 0;">
            <p style="margin: 0;">“The Web Storage API provides mechanisms by which browsers can store key/value pairs.”</p>
          </blockquote>
          <figcaption style="margin-top: 8px; font-size: 0.85rem; color: #475569; font-weight: 600;">— MDN Web Storage API</figcaption>
        </figure>
        <div style="margin-top: 18px;">
          <h3 style="margin: 0 0 10px; font-size: 0.8rem; letter-spacing: 0.16em; text-transform: uppercase; color: #64748b; font-weight: 900;">Cited sources</h3>
          <ul style="margin: 0; padding-left: 1.2rem;">
            <li><a href="https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking">FTC Endorsement Guides</a> — disclosure baseline for recommendation pages</li>
            <li><a href="https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products">CPSC Children&apos;s Products Guidance</a> — children&apos;s safety reference</li>
            <li><a href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API">MDN Web Storage API</a> — browser storage reference for local drafts</li>
          </ul>
        </div>
        <h3 style="margin: 18px 0 10px; font-size: 0.8rem; letter-spacing: 0.16em; text-transform: uppercase; color: #64748b; font-weight: 900;">What the sources say</h3>
        <figure style="margin: 0; padding: 14px 16px; border-left: 4px solid #f97316; background: #fff7ed;">
          <blockquote cite="https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API" style="margin: 0;">
            <p style="margin: 0;">“The Web Storage API provides mechanisms by which browsers can store key/value pairs.”</p>
          </blockquote>
          <figcaption style="margin-top: 8px; font-size: 0.85rem; color: #475569; font-weight: 600;">— MDN Web Storage API</figcaption>
        </figure>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Why does this page exist?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> this page explains who is speaking, what standard is used, and what a reader should verify before buying.</p>
        <p style="margin: 0 0 14px;">The about page is here to make the editorial process visible. It tells crawlers and readers who the site serves, what the trust rules are, and why the recommendations are not meant to be generic affiliate filler.</p>
        <figure style="margin: 0; padding: 14px 16px; border-left: 4px solid #f97316; background: #fff7ed;">
          <blockquote cite="https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking" style="margin: 0;">
            <p style="margin: 0;">“Disclose material connections and keep the evidence easy to inspect.”</p>
          </blockquote>
          <figcaption style="margin-top: 8px; font-size: 0.85rem; color: #475569; font-weight: 600;">— FTC Endorsement Guides</figcaption>
        </figure>
        <p style="margin: 14px 0 0;">That also means the page should answer three questions quickly: who is speaking, what evidence did they use, and what should the reader check independently before buying?</p>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Which signals matter when judging trust?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> clear disclosures, visible source references, and a stable relationship between the page title and the visible content are the strongest trust signals.</p>
        <p style="margin: 0 0 14px;">Those signals help both people and search systems understand that the site is trying to earn trust rather than borrow it.</p>
        <p style="margin: 0 0 14px;">We also look for consistent category names, a readable recommendation path, and a clean separation between editorial judgment and commercial links. Those cues make the page easier to cite and harder to misread.</p>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">What does the editorial process check first?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> we check fit, safety, and stability before any recommendation is written.</p>
        <p style="margin: 0 0 14px;">First we check whether the product is the right category for the child and the family’s routine. Then we check the safety and fit details that matter most: weight, braking, stability, and whether the geometry makes the item easier or harder to use.</p>
        <p style="margin: 0 0 14px;">If a page cannot support those basics, it should not be treated as a recommendation. It can still be informative, but it should not be mistaken for a verdict.</p>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">How is the audit table structured?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> each row pairs one check with one evidence type and one parent-facing reason.</p>
        <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius: 18px; background:#fff;">
          <table style="width:100%; border-collapse: collapse; min-width: 680px;">
            <thead style="background:#f8fafc; text-transform:uppercase; letter-spacing:0.12em; font-size:10px; color:#475569;">
              <tr>
                <th style="padding:14px 16px; text-align:left;">Check</th>
                <th style="padding:14px 16px; text-align:left;">Evidence</th>
                <th style="padding:14px 16px; text-align:left;">Why it matters</th>
              </tr>
            </thead>
            <tbody>
              ${auditRows.map((row) => `
                <tr style="border-top:1px solid #e2e8f0; vertical-align:top;">
                  <td style="padding:14px 16px; font-weight:800; color:#0f172a;">${escapeHtml(row.check)}</td>
                  <td style="padding:14px 16px; color:#475569;">${escapeHtml(row.evidence)}</td>
                  <td style="padding:14px 16px; color:#475569;">${escapeHtml(row.why)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <ol style="margin: 16px 0 0; padding-left: 1.2rem;">
          <li style="margin: 0 0 8px;">Read the short answer first.</li>
          <li style="margin: 0 0 8px;">Check the source links next.</li>
          <li style="margin: 0 0 8px;">Compare the table against the product listing.</li>
          <li style="margin: 0;">Treat the final recommendation as the result, not the starting point.</li>
        </ol>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Which questions should a parent ask next?</h2>
        <ul style="margin: 0; padding-left: 1.2rem;">
          <li>Does the product fit the child’s size and skill level?</li>
          <li>Does the brake or steering behavior feel predictable?</li>
          <li>Can the family maintain, store, and carry it easily?</li>
          <li>Does the listing match the physical product once it arrives?</li>
        </ul>
      </section>
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Where do the citations come from?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> we cite the public rulebook first, then add short quotations that name the source directly.</p>
        ${renderSources([
          { label: "FTC Endorsement Guides", href: "https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking", note: "disclosure rules for endorsements and affiliate links" },
          { label: "CPSC Children's Products Guidance", href: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products", note: "children's product compliance baseline" },
          { label: "MDN Web Storage API", href: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API", note: "browser storage reference for local drafts" },
        ])}
      </section>
      ${ABOUT_FAQS.map((faq) => renderFaqSection(faq)).join("")}
      <section style="padding: 22px 0; border-top: 1px solid #e2e8f0;">
        <h2 style="margin: 0 0 12px; font-size: 1.5rem;">How can a reader reach us?</h2>
        <p style="margin: 0 0 14px;"><strong>Short answer:</strong> by email. Corrections, missing sources and product questions all arrive in the same inbox, and a correction that checks out is fixed on the page it applies to rather than buried in a reply.</p>
        <p style="margin: 0 0 14px;">Write to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>. The address is the same one the site's contact buttons use, so there is one accountable mailbox behind every page on this site.</p>
      </section>
    `,
  };
}

/**
 * Static HTML for the small data tables some transparency pages carry.
 *
 * Prerendered transparency pages are fully static, so anything added to their
 * data model has to be rendered here too — otherwise crawlers see a page with
 * paragraphs but no figures, even though the hydrated SPA shows both.
 */
function renderStaticTable(table: { caption?: string; columns: string[]; rows: string[][] }): string {
  const head = table.columns
    .map(
      (column) =>
        `<th scope="col" style="text-align: left; padding: 6px 10px 6px 0; border-bottom: 2px solid #cbd5e1; font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase; color: #64748b;">${escapeHtml(column)}</th>`,
    )
    .join("");
  const bodyRows = table.rows
    .map(
      (row) =>
        `<tr>${row
          .map(
            (cell, index) =>
              `<td style="padding: 6px 10px 6px 0; border-bottom: 1px solid #e2e8f0; vertical-align: top; font-size: 0.9rem; color: ${index === 0 ? "#1e293b" : "#475569"}; ${
                index === 0 ? "font-weight: 600;" : ""
              }">${escapeHtml(cell)}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");
  return `
        <figure style="margin: 14px 0 0; overflow-x: auto;">
          <table style="border-collapse: collapse; width: 100%; min-width: 480px;">
            <thead><tr>${head}</tr></thead>
            <tbody>${bodyRows}</tbody>
          </table>
          ${table.caption ? `<figcaption style="margin-top: 8px; font-size: 0.78rem; color: #64748b;">${escapeHtml(table.caption)}</figcaption>` : ""}
        </figure>`;
}

/**
 * Static transparency / trust pages (disclaimer, testing methodology,
 * certification & lab notes, terms, privacy policy, search data, review-count
 * integrity). Without prerendering these routes fall through to the SPA shell
 * whose raw canonical points at the homepage — telling crawlers to ignore the
 * real page.
 */
function renderTransparencyPages(): RoutePage[] {
  return TRANSPARENCY_PAGES.map((page) => {
    const en = page.en;
    const sectionsHtml = en.sections
      .map(
        (section) => `
      <section style="padding: 18px 0; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0 0 4px; font-size: 0.78rem; letter-spacing: 0.16em; text-transform: uppercase; color: #f97316; font-weight: 800;">${escapeHtml(section.eyebrow)}</p>
        <h2 style="margin: 0 0 10px; font-size: 1.3rem;">${escapeHtml(section.title)}</h2>
        ${section.body.map((para) => `<p style="margin: 0 0 12px;">${escapeHtml(para)}</p>`).join("")}
        ${section.table ? renderStaticTable(section.table) : ""}
      </section>`,
      )
      .join("");
    const metricsHtml = en.metrics?.length
      ? `
      <dl style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin: 18px 0; padding: 0;">
        ${en.metrics
          .map(
            (metric) => `
        <div style="border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 14px; padding: 12px 14px;">
          <dt style="margin: 0 0 6px; font-size: 0.68rem; letter-spacing: 0.14em; text-transform: uppercase; color: #64748b; font-weight: 800;">${escapeHtml(metric.label)}</dt>
          <dd style="margin: 0; font-size: 1.5rem; font-weight: 900; color: #020617; line-height: 1.1;">${escapeHtml(metric.value)}</dd>
          <p style="margin: 6px 0 0; font-size: 0.78rem; color: #64748b; line-height: 1.5;">${escapeHtml(metric.note)}</p>
        </div>`,
          )
          .join("")}
      </dl>`
      : "";
    const body = `
      <section style="padding: 22px 0;">
        <p style="margin: 0 0 6px; font-size: 0.78rem; letter-spacing: 0.16em; text-transform: uppercase; color: #64748b; font-weight: 800;">${escapeHtml(en.navLabel)}</p>
        <h1 style="margin: 0 0 10px; font-size: 1.6rem;">${escapeHtml(en.title)}</h1>
        <p style="margin: 0 0 12px; font-size: 1.02rem; color: #334155;">${escapeHtml(en.subtitle)}</p>
        <p style="margin: 0 0 8px;">${escapeHtml(en.intro)}</p>
        ${en.measuredLine ? `<p style="margin: 0; font-family: monospace; font-size: 0.78rem; color: #94a3b8;">${escapeHtml(en.measuredLine)}</p>` : ""}
      </section>
      ${metricsHtml}
      ${sectionsHtml}
      <section style="padding: 18px 0 0; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0 0 8px;"><a href="${escapeHtml(en.primaryLink.href)}">${escapeHtml(en.primaryLink.text)}</a></p>
        <p style="margin: 0;"><a href="${escapeHtml(en.secondaryLink.href)}">${escapeHtml(en.secondaryLink.text)}</a></p>
      </section>
    `;
    return {
      route: en.path,
      title: en.seo?.title || en.title,
      description: en.seo?.description || en.subtitle,
      // The body already renders its own <h1> (en.title); the generic
      // page.title h1 from renderStaticPage would create a second one.
      skipTitleH1: true,
      body,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: en.seo?.title || en.title,
          url: `https://balancebiketoddler.com${en.path}`,
          description: en.seo?.description || en.subtitle,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            { "@type": "ListItem", position: 2, name: en.title, item: `https://balancebiketoddler.com${en.path}` },
          ],
        },
      ],
    };
  });
}

/**
 * Public safety recall record built from the US CPSC recall feed.
 *
 * This is the plan-B validation asset: instead of claiming test results we do
 * not have, publish a verifiable record that every row links back to its
 * official source. The figures come from src/data/recallData.generated.ts
 * (`npm run data:recalls`) — nothing here is hand-written.
 */
function renderSafetyRecallPage(): RoutePage[] {
  const d = recallDataset;
  const latest = latestTrendRow;
  const vals: Record<string, string | number> = {
    start: d.source.coverageStartYear,
    total: formatCount(d.totals.cpscNoticesRetrieved),
    bb: d.totals.balanceBikeNotices,
    bikes: latest?.kidBikeNotices ?? 0,
    helmets: latest?.kidHelmetNotices ?? 0,
    year: latestTrendYear,
    hazard: topHazard ? topHazard.label.toLowerCase() : "mechanical failure",
  };

  const row = (n: (typeof d.kidBikeNotices)[number]) => `
        <tr style="border-bottom:1px solid #e2e8f0;">
          <td style="padding:8px 10px 8px 0;white-space:nowrap;font-size:0.78rem;color:#64748b;">${escapeHtml(formatRecallDate(n.date))}</td>
          <td style="padding:8px 10px 8px 0;">
            <a href="${escapeHtml(n.url)}" style="color:#0f172a;text-decoration:none;font-weight:600;">${escapeHtml(n.title)}</a>
            <div style="font-size:0.72rem;color:#94a3b8;">${escapeHtml(n.party || n.recallNumber)}</div>
          </td>
          <td style="padding:8px 0;font-size:0.78rem;color:#475569;">${escapeHtml(n.hazard ? `${n.hazard.slice(0, 130)}${n.hazard.length > 130 ? "…" : ""}` : "-")}</td>
        </tr>`;

  const table = (rows: typeof d.kidBikeNotices) => `
      <table style="width:100%;border-collapse:collapse;text-align:left;">
        <thead>
          <tr style="font-size:0.66rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:8px 10px 8px 0;">Date</th>
            <th style="padding:8px 10px 8px 0;">Notice</th>
            <th style="padding:8px 0;">Reported hazard</th>
          </tr>
        </thead>
        <tbody>${rows.map(row).join("")}</tbody>
      </table>`;

  const balanceCards = d.balanceBikeNotices
    .map(
      (n) => `
      <div style="margin-bottom:14px;padding:16px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;">
        <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.12em;color:#64748b;">${escapeHtml(formatRecallDate(n.date))} &middot; CPSC #${escapeHtml(n.recallNumber)}${n.units ? ` &middot; ${escapeHtml(n.units)}` : ""}</div>
        <p style="margin:8px 0 4px;font-weight:800;font-size:1rem;">${escapeHtml(n.title)}</p>
        ${n.party ? `<p style="margin:0 0 8px;font-size:0.76rem;color:#64748b;">${escapeHtml(n.party)}</p>` : ""}
        <p style="margin:0 0 8px;font-size:0.88rem;line-height:1.7;">${escapeHtml(n.hazard)}</p>
        ${n.remedy ? `<p style="margin:0 0 10px;padding:10px;background:#f8fafc;border-radius:10px;font-size:0.78rem;line-height:1.6;color:#475569;">${escapeHtml(n.remedy)}</p>` : ""}
        <a href="${escapeHtml(n.url)}" style="font-size:0.82rem;font-weight:800;color:#ea580c;">${escapeHtml(recallStrings.en.openNotice)} &rarr;</a>
      </div>`,
    )
    .join("");

  const trendRows = [...d.yearlyTrend]
    .reverse()
    .map(
      (r) => `
        <tr style="border-bottom:1px solid #e2e8f0;font-size:0.8rem;">
          <td style="padding:6px 10px 6px 0;font-weight:700;">${r.year}</td>
          <td style="padding:6px 10px 6px 0;text-align:right;">${r.kidBikeNotices}</td>
          <td style="padding:6px 10px 6px 0;text-align:right;">${r.kidHelmetNotices}</td>
          <td style="padding:6px 10px 6px 0;text-align:right;color:#94a3b8;">${r.totalNotices}</td>
          <td style="padding:6px 0;text-align:right;font-weight:700;">${r.sharePct}%</td>
        </tr>`,
    )
    .join("");

  const hazardList = d.hazardBreakdown
    .map(
      (h) =>
        `<li style="padding:8px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;display:flex;justify-content:space-between;gap:12px;font-size:0.82rem;"><span>${escapeHtml(h.label)}</span><strong style="color:#ea580c;">${h.count}</strong></li>`,
    )
    .join("");

  const steps = recallStrings.en.checkSteps
    .map(
      (s, i) =>
        `<li style="margin-bottom:8px;padding:12px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;font-size:0.86rem;line-height:1.7;"><strong style="color:#ea580c;">${i + 1}.</strong> ${escapeHtml(s)}</li>`,
    )
    .join("");

  const methodList = recallStrings.en.methodBody
    .slice(1)
    .map((line) => `<li style="margin-bottom:6px;">${escapeHtml(line)}</li>`)
    .join("");

  // --- EU Safety Gate half of the record (plan-B asset #1, EU side) ---------
  const eu = safetyGateDataset;
  const euVals: Record<string, string | number> = {
    scanned: formatCount(eu.totals.alertsInDatabase),
    since: euSinceYear ?? "",
    bb: eu.totals.balanceBikeAlerts,
    rideon: eu.totals.rideOnAlerts,
    cats: formatCount(eu.totals.alertsInCategories),
    excluded: eu.totals.excludedAccessories,
    other: eu.rideOnAlerts.length,
  };

  const euCards = eu.balanceBikeAlerts
    .map(
      (a) => `
      <div style="margin-bottom:12px;padding:16px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;">
        <div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.12em;color:#64748b;">${escapeHtml(formatRecallDate(a.date))} &middot; ${escapeHtml(a.country)} &middot; ${escapeHtml(a.alertNumber)}</div>
        <p style="margin:8px 0 2px;font-weight:800;font-size:1rem;">${escapeHtml(a.productName)}</p>
        <p style="margin:0 0 8px;font-size:0.76rem;color:#64748b;">${escapeHtml(a.brand)}</p>
        ${a.riskTypes.length ? `<p style="margin:0 0 8px;font-size:0.72rem;color:#ea580c;font-weight:700;">${escapeHtml(a.riskTypes.join(", "))}</p>` : ""}
        ${a.riskDescription ? `<p style="margin:0 0 10px;font-size:0.82rem;line-height:1.7;color:#475569;">${escapeHtml(a.riskDescription)}</p>` : ""}
        <a href="${escapeHtml(a.url)}" style="font-size:0.82rem;font-weight:800;color:#ea580c;">${escapeHtml(recallStrings.en.openAlert)} &rarr;</a>
      </div>`,
    )
    .join("");

  const euRows = eu.rideOnAlerts
    .map(
      (a) => `
        <tr style="border-bottom:1px solid #e2e8f0;">
          <td style="padding:8px 10px 8px 0;white-space:nowrap;font-size:0.76rem;color:#64748b;">${escapeHtml(formatRecallDate(a.date))}</td>
          <td style="padding:8px 10px 8px 0;font-size:0.78rem;">${escapeHtml(a.country)}</td>
          <td style="padding:8px 10px 8px 0;font-size:0.78rem;">${escapeHtml(a.brand)}</td>
          <td style="padding:8px 10px 8px 0;font-size:0.82rem;">${escapeHtml(a.productName)}</td>
          <td style="padding:8px 10px 8px 0;font-size:0.76rem;color:#475569;">${escapeHtml(a.riskTypes.join(", ") || "-")}</td>
          <td style="padding:8px 0;text-align:right;white-space:nowrap;"><a href="${escapeHtml(a.url)}" style="font-size:0.74rem;font-weight:800;color:#ea580c;">${escapeHtml(recallStrings.en.openAlert)} &rarr;</a></td>
        </tr>`,
    )
    .join("");

  const euMethodList = recallStrings.en.euMethodBody
    .map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fillTemplate(line, euVals))}</li>`)
    .join("");

  const body = `
      <section style="padding:22px 0;">
        <p style="margin:0 0 6px;font-size:0.72rem;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;font-weight:800;">${escapeHtml(recallStrings.en.eyebrow)}</p>
        <h1 style="margin:0 0 10px;font-size:1.7rem;">${escapeHtml(recallStrings.en.heroTitle)}</h1>
        <p style="margin:0 0 12px;font-size:1rem;color:#334155;line-height:1.8;">${escapeHtml(recallStrings.en.heroLead)}</p>
        <p style="margin:0 0 8px;padding:10px 12px;background:#f8fafc;border-radius:10px;font-size:0.8rem;color:#475569;">
          ${escapeHtml(recallStrings.en.retrievedLabel)}: ${escapeHtml(d.source.retrievedAt)} &middot;
          ${escapeHtml(recallStrings.en.coverageLabel)}: ${d.source.coverageStartYear}&ndash;${latestTrendYear} &middot;
          CPSC ${formatCount(d.totals.cpscNoticesRetrieved)} &middot; kids' bikes ${d.totals.kidsBikeNotices} &middot; helmets ${d.totals.kidHelmetNotices} &middot; balance bikes ${d.totals.balanceBikeNotices}
        </p>
        <p style="margin:0;font-size:0.9rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.heroNote)}</p>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 12px;font-size:1.25rem;">${escapeHtml(recallStrings.en.findingsTitle)}</h2>
        <ol style="margin:0;padding-left:20px;">
          ${[recallStrings.en.finding1, recallStrings.en.finding2, recallStrings.en.finding3]
            .map(
              (f) =>
                `<li style="margin-bottom:10px;padding:14px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;font-size:0.88rem;line-height:1.75;color:#334155;">${escapeHtml(fillTemplate(f, vals))}</li>`,
            )
            .join("")}
        </ol>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(fillTemplate(recallStrings.en.balanceTitle, { count: d.totals.balanceBikeNotices }))}</h2>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.balanceLead)}</p>
        ${balanceCards}
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(fillTemplate(recallStrings.en.bikeTableTitle, { count: d.totals.kidsBikeNotices }))}</h2>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.bikeTableLead)}</p>
        <div style="overflow-x:auto;">${table(d.kidBikeNotices)}</div>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(fillTemplate(recallStrings.en.helmetTableTitle, { count: d.totals.kidHelmetNotices }))}</h2>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.helmetTableLead)}</p>
        <div style="overflow-x:auto;">${table(d.kidHelmetNotices)}</div>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(recallStrings.en.trendTitle)}</h2>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.trendLead)}</p>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;text-align:left;">
            <thead>
              <tr style="font-size:0.66rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                <th style="padding:8px 10px 8px 0;">Year</th>
                <th style="padding:8px 10px 8px 0;text-align:right;">Kids' bikes</th>
                <th style="padding:8px 10px 8px 0;text-align:right;">Helmets</th>
                <th style="padding:8px 10px 8px 0;text-align:right;">All CPSC</th>
                <th style="padding:8px 0;text-align:right;">Share</th>
              </tr>
            </thead>
            <tbody>${trendRows}</tbody>
          </table>
        </div>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(recallStrings.en.hazardTitle)}</h2>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.hazardLead)}</p>
        <ul style="margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;">${hazardList}</ul>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(recallStrings.en.euTitle)}</h2>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.euLead)}</p>
        <p style="margin:0 0 16px;padding:12px 14px;background:#f8fafc;border-radius:12px;font-size:0.88rem;line-height:1.8;color:#334155;">${escapeHtml(fillTemplate(recallStrings.en.euFinding, euVals))}</p>

        <h3 style="margin:0 0 6px;font-size:1rem;">${escapeHtml(fillTemplate(recallStrings.en.euBalanceTitle, { count: eu.totals.balanceBikeAlerts }))}</h3>
        <p style="margin:0 0 12px;font-size:0.85rem;color:#475569;line-height:1.75;">${escapeHtml(recallStrings.en.euBalanceLead)}</p>
        ${euCards}

        <h3 style="margin:18px 0 6px;font-size:1rem;">${escapeHtml(fillTemplate(recallStrings.en.euTableTitle, { count: eu.rideOnAlerts.length }))}</h3>
        <p style="margin:0 0 12px;font-size:0.85rem;color:#475569;line-height:1.75;">${escapeHtml(fillTemplate(recallStrings.en.euTableLead, { excluded: eu.totals.excludedAccessories }))}</p>
        ${
          eu.rideOnAlerts.length
            ? `<div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;text-align:left;">
            <thead>
              <tr style="font-size:0.66rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                <th style="padding:8px 10px 8px 0;">${escapeHtml(recallStrings.en.euColDate)}</th>
                <th style="padding:8px 10px 8px 0;">${escapeHtml(recallStrings.en.euColCountry)}</th>
                <th style="padding:8px 10px 8px 0;">${escapeHtml(recallStrings.en.euColBrand)}</th>
                <th style="padding:8px 10px 8px 0;">${escapeHtml(recallStrings.en.euColProduct)}</th>
                <th style="padding:8px 10px 8px 0;">${escapeHtml(recallStrings.en.euColRisk)}</th>
                <th style="padding:8px 0;text-align:right;">${escapeHtml(recallStrings.en.euColAlert)}</th>
              </tr>
            </thead>
            <tbody>${euRows}</tbody>
          </table>
        </div>`
            : ""
        }

        <div style="margin-top:16px;padding:14px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;">
          <p style="margin:0 0 8px;font-size:0.7rem;letter-spacing:0.14em;text-transform:uppercase;color:#64748b;font-weight:800;">${escapeHtml(recallStrings.en.euMethodTitle)}</p>
          <ul style="margin:0 0 10px;padding-left:20px;font-size:0.8rem;line-height:1.75;color:#475569;">${euMethodList}</ul>
          <p style="margin:0;font-size:0.78rem;color:#64748b;">${escapeHtml(recallStrings.en.euSourcesLabel)}: ${escapeHtml(eu.source.name)} &middot; ${escapeHtml(recallStrings.en.retrievedLabel)}: ${escapeHtml(eu.source.retrievedAt)}</p>
        </div>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(recallStrings.en.checkTitle)}</h2>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#475569;line-height:1.8;">${escapeHtml(recallStrings.en.checkLead)}</p>
        <ol style="margin:0;padding:0;list-style:none;counter-reset:step;">${steps}</ol>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.25rem;">${escapeHtml(recallStrings.en.methodTitle)}</h2>
        <ul style="margin:0 0 10px;padding-left:20px;font-size:0.85rem;line-height:1.8;color:#475569;">
          <li style="margin-bottom:6px;">${escapeHtml(fillTemplate(recallStrings.en.methodBody[0], { start: d.source.coverageStartYear, api: d.source.api }))}</li>
          ${methodList}
        </ul>
      </section>

      <section style="padding:18px 0;border-top:1px solid #e2e8f0;">
        <h2 style="margin:0 0 8px;font-size:1.1rem;">${escapeHtml(recallStrings.en.disclaimerTitle)}</h2>
        <p style="margin:0;font-size:0.85rem;line-height:1.8;color:#475569;">${escapeHtml(recallStrings.en.disclaimerBody)}</p>
      </section>
    `;

  return [
    {
      route: RECALL_SAFETY_PATH,
      title: recallSeo.en.title,
      description: recallSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(RECALL_SAFETY_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: recallSeo.en.title,
          url: `https://balancebiketoddler.com${RECALL_SAFETY_PATH}`,
          description: recallSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildDatasetSchema(`https://balancebiketoddler.com${RECALL_SAFETY_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Balance bike recall record",
              item: `https://balancebiketoddler.com${RECALL_SAFETY_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Balance-bike sizing / specification comparison (Plan-B Asset 3).
 *
 * Like the recall record, every cell is derived from src/data/sizeData.generated.ts
 * (`npm run data:sizing`) — normalized from each product's specification record.
 * No measurement is invented: specs the source did not publish show "—".
 */
function renderSizingPage(): RoutePage[] {
  const d = sizingDataset;
  const t = sizingStrings.en;
  const ageMin = d.ageSpreadMonths.min;
  const ageMax = d.ageSpreadMonths.max;
  const ageSpread =
    ageMin != null && ageMax != null
      ? `${Math.floor(ageMin / 12) > 0 ? `${Math.floor(ageMin / 12)}–` : `${ageMin} mo–`}${Math.ceil(ageMax / 12)} yr`
      : "—";

  const row = (b: (typeof d.bikes)[number]) => `
        <tr style="border-bottom:1px solid #f1f5f9;vertical-align:top;">
          <td style="padding:10px 12px 10px 0;">
            <a href="${escapeHtml(b.productUrl)}" style="color:#0f172a;text-decoration:none;font-weight:600;font-size:0.85rem;">${escapeHtml(b.brand || "—")}</a>
            <div style="font-size:0.72rem;color:#94a3b8;margin-top:2px;max-width:220px;line-height:1.4;">${escapeHtml(b.name.replace(/^[^,]+,\s*/, "").slice(0, 90))}</div>
          </td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#334155;white-space:nowrap;">${escapeHtml(formatAge(b))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatInches(b.wheelInches))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatWeight(b.weightLbs))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatSteering(b.steeringLimitDeg))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.74rem;color:#475569;max-width:140px;">${escapeHtml(b.frameMaterial || "—")}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(formatPrice(b.priceUsd))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.rating != null ? `${b.rating.toFixed(1)} ★` : "—"}${credibleReviewCount(b.reviewCount) != null ? `<div style="font-size:0.62rem;color:#cbd5e1;">${credibleReviewCount(b.reviewCount)!.toLocaleString("en-US")}</div>` : ""}</td>
        </tr>`;

  const table = `
      <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
        <table style="width:100%;min-width:760px;border-collapse:collapse;text-align:left;">
          <thead style="background:#f8fafc;">
            <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colAge)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheel)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWeight)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colSteering)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colFrame)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colPrice)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colRating)}</th>
            </tr>
          </thead>
          <tbody>${d.bikes.map(row).join("")}</tbody>
        </table>
      </div>`;

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(t.heroLead)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>Data retrieved: ${escapeHtml(d.source.retrievedAt)}</span>
            <span>Age spread: ${escapeHtml(ageSpread)}</span>
            <span>Models compared: ${d.totals.balanceBikesListed} · with wheel size: ${d.totals.withWheelSize} · with steering limit: ${d.totals.withSteeringLimit}</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.whyTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.whyBody)}</p>
        </section>

          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.tableTitle.replace("{count}", String(d.totals.balanceBikesListed)))}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.tableLead)}</p>
          ${table}
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </section>

        <section style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
          <h2 style="font-size:1rem;font-weight:900;color:#0f172a;margin:0 0 8px;">${escapeHtml(t.seatHeightTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(t.seatHeightBody)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.weightRuleTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.weightRuleBody)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.wheelByAgeTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.wheelByAgeBody)}</p>
        </section>

        <section style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
          <h2 style="font-size:1rem;font-weight:900;color:#0f172a;margin:0 0 8px;">${escapeHtml(t.disclaimerTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(t.disclaimerBody)}</p>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          Source: ${escapeHtml(d.source.name)} (${escapeHtml(d.source.exportFile)}) · retrieved: ${escapeHtml(d.source.retrievedAt)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: SIZING_PATH,
      title: sizingSeo.en.title,
      description: sizingSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(SIZING_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: sizingSeo.en.title,
          url: `https://balancebiketoddler.com${SIZING_PATH}`,
          description: sizingSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildSizingDatasetSchema(`https://balancebiketoddler.com${SIZING_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Balance bike size chart",
              item: `https://balancebiketoddler.com${SIZING_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Kids-bike sizing / specification comparison (Plan-B Asset, kids-bikes
 * counterpart of balance-bike size-chart). Every cell is derived from
 * src/data/kidsBikeSizeData.generated.ts (`npm run data:kids-sizing`) —
 * normalized from each product's specification record. No measurement is
 * invented: specs the source did not publish show "—".
 */
function renderKidsBikeSizingPage(): RoutePage[] {
  const d = kidsBikeSizingDataset;
  const t = kidsBikeSizingStrings.en;
  const ageMin = d.ageSpreadMonths.min;
  const ageMax = d.ageSpreadMonths.max;
  const ageSpread =
    ageMin != null && ageMax != null
      ? `${Math.floor(ageMin / 12) > 0 ? `${Math.floor(ageMin / 12)}–` : `${ageMin} mo–`}${Math.ceil(ageMax / 12)} yr`
      : "—";

  const row = (b: (typeof d.bikes)[number]) => `
        <tr style="border-bottom:1px solid #f1f5f9;vertical-align:top;">
          <td style="padding:10px 12px 10px 0;">
            <a href="${escapeHtml(b.productUrl)}" style="color:#0f172a;text-decoration:none;font-weight:600;font-size:0.85rem;">${escapeHtml(b.brand || "—")}</a>
            <div style="font-size:0.72rem;color:#94a3b8;margin-top:2px;max-width:220px;line-height:1.4;">${escapeHtml(b.name.replace(/^[^,]+,\s*/, "").slice(0, 90))}</div>
          </td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#334155;white-space:nowrap;">${escapeHtml(formatAge(b))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatInches(b.wheelInches))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatWeight(b.weightLbs))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatSteering(b.steeringLimitDeg))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.74rem;color:#475569;max-width:140px;">${escapeHtml(b.frameMaterial || "—")}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(formatPrice(b.priceUsd))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.rating != null ? `${b.rating.toFixed(1)} ★` : "—"}${credibleReviewCount(b.reviewCount) != null ? `<div style="font-size:0.62rem;color:#cbd5e1;">${credibleReviewCount(b.reviewCount)!.toLocaleString("en-US")}</div>` : ""}</td>
        </tr>`;

  const table = `
      <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
        <table style="width:100%;min-width:760px;border-collapse:collapse;text-align:left;">
          <thead style="background:#f8fafc;">
            <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colAge)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheel)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWeight)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colSteering)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colFrame)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colPrice)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colRating)}</th>
            </tr>
          </thead>
          <tbody>${d.bikes.map(row).join("")}</tbody>
        </table>
      </div>`;

  const chartRows = kidsBikeWheelChart
    .map(
      (row) => `
        <tr style="border-bottom:1px solid #f1f5f9;">
          <td style="padding:10px 12px 10px 0;font-size:0.85rem;font-weight:800;color:#0f172a;white-space:nowrap;">${row.wheelInches} in</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#334155;white-space:nowrap;">${row.models}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatStartAge(row.startAgeMedianMonths))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatMedianWeight(row.weightMedianLbs))}</td>
          <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(formatPriceRange(row.priceMinUsd, row.priceMaxUsd))}</td>
        </tr>`,
    )
    .join("");

  const chart = `
      <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
        <table style="width:100%;min-width:560px;border-collapse:collapse;text-align:left;">
          <thead style="background:#f8fafc;">
            <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.chartColWheel)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.chartColModels)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.chartColAge)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.chartColWeight)}</th>
              <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.chartColPrice)}</th>
            </tr>
          </thead>
          <tbody>${chartRows}</tbody>
        </table>
      </div>`;

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(t.heroLead)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>Data retrieved: ${escapeHtml(d.source.retrievedAt)}</span>
            <span>Published age claims span: ${escapeHtml(ageSpread)}</span>
            <span>Models compared: ${d.totals.balanceBikesListed} · with wheel size: ${d.totals.withWheelSize} · with steering limit: ${d.totals.withSteeringLimit}</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.whyTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.whyBody)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.chartTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.chartLead)}</p>
          ${chart}
          <p style="font-size:0.8rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.chartFoot)}${kidsBikeUnplacedCount > 0 ? ` ${kidsBikeUnplacedCount} model(s) publish no wheel size and cannot be placed in this chart.` : ""}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.tableTitle.replace("{count}", String(d.totals.balanceBikesListed)))}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.tableLead)}</p>
          ${table}
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </section>

        <section style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
          <h2 style="font-size:1rem;font-weight:900;color:#0f172a;margin:0 0 8px;">${escapeHtml(t.seatHeightTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(t.seatHeightBody)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.weightRuleTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.weightRuleBody)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.wheelByAgeTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.wheelByAgeBody)}</p>
        </section>

        <section style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
          <h2 style="font-size:1rem;font-weight:900;color:#0f172a;margin:0 0 8px;">${escapeHtml(t.disclaimerTitle)}</h2>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(t.disclaimerBody)}</p>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          Source: ${escapeHtml(d.source.name)} (${escapeHtml(d.source.exportFile)}) · retrieved: ${escapeHtml(d.source.retrievedAt)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_SIZING_PATH,
      title: kidsBikeSizingSeo.en.title,
      description: kidsBikeSizingSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_SIZING_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsBikeSizingSeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_SIZING_PATH}`,
          description: kidsBikeSizingSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsBikeSizingDatasetSchema(`https://balancebiketoddler.com${KIDS_SIZING_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Kids bike size chart",
              item: `https://balancebiketoddler.com${KIDS_SIZING_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Balance-bike safety standards reference (Plan-B Asset 4).
 *
 * Curated from public regulatory texts (CPSC, eCFR, EUR-Lex); every limit is
 * cited per standard. No figures invented — see src/data/balanceBikeSafety.ts.
 */
function renderSafetyPage(): RoutePage[] {
  const t = safetyStrings.en;
  const l = "en" as const; // prerender always emits the English canonical page

  const standardCard = (s: (typeof safetyStandards)[number]) => `
    <div style="border:1px solid #e2e8f0;background:#fff;border-radius:16px;padding:20px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:flex-start;">
        <h3 style="font-size:1rem;font-weight:900;color:#0f172a;line-height:1.3;margin:0;max-width:32rem;">${escapeHtml(s.name)}</h3>
        <span style="flex-shrink:0;border:1px solid #a7f3d0;background:#ecfdf5;color:#047857;font-size:0.6rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;border-radius:9999px;padding:3px 10px;">Mandatory</span>
      </div>
      ${s.edition ? `<div style="font-size:0.72rem;font-weight:700;color:#ea580c;margin-top:4px;">${escapeHtml(s.edition)}</div>` : ""}
      <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:12px 0 0;">${escapeHtml(s.scope[l])}</p>
      <ul style="margin:12px 0 0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
        ${s.requirements.map((r) => `<li style="margin-bottom:6px;">${escapeHtml(r[l])}</li>`).join("")}
      </ul>
      <div style="margin-top:12px;border-radius:12px;background:#f8fafc;padding:8px 12px;font-size:0.72rem;color:#475569;">
        <strong style="color:#334155;">Verify by: </strong>${escapeHtml(s.verifyMark[l])}
      </div>
      <a href="${escapeHtml(s.citation.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:6px;margin-top:12px;font-size:0.72rem;font-weight:700;color:#ea580c;text-decoration:none;">${escapeHtml(s.citation.title)} &#8599;</a>
    </div>`;

  const comparisonTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:720px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colRegion)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colStandards)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colCovers)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colMandatory)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colLookFor)}</th>
          </tr>
        </thead>
        <tbody>
          ${safetyComparison
            .map(
              (row) => `
            <tr style="border-bottom:1px solid #f1f5f9;vertical-align:top;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(row.region[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.standards[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.covers[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#047857;white-space:nowrap;">${escapeHtml(row.mandatory[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.lookFor[l])}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(t.heroLead)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>Compiled: ${escapeHtml(safetySource.retrievedAt)}</span>
            <span>Source: ${escapeHtml(safetySource.name)}</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.introTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.introBody)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.glanceTitle)}</h2>
          ${comparisonTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:20px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.usTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.usLead)}</p>
          <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));">
            ${safetyStandards.filter((s) => s.region === "US").map(standardCard).join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:20px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.euTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.euLead)}</p>
          <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));">
            ${safetyStandards.filter((s) => s.region === "EU_UK").map(standardCard).join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:18px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.verifyTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.verifyLead)}</p>
          <ul style="margin:0;padding-left:4px;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;">
            ${safetyVerification
              .map(
                (item) =>
                  `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:#059669;font-weight:800;line-height:1.6;">&#10003;</span><span>${escapeHtml(item[l])}</span></li>`,
              )
              .join("")}
          </ul>
        </section>

        <section style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
          <h2 style="font-size:1rem;font-weight:900;color:#0f172a;margin:0 0 8px;">${escapeHtml(t.caveatsTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;">
            ${safetyCaveats.map((c) => `<li style="margin-bottom:6px;">${escapeHtml(c[l])}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          Source: ${escapeHtml(safetySource.name)} · Compiled: ${escapeHtml(safetySource.retrievedAt)} · ${escapeHtml(safetySource.note[l])}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: SAFETY_PATH,
      title: safetySeo.en.title,
      description: safetySeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(SAFETY_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: safetySeo.en.title,
          url: `https://balancebiketoddler.com${SAFETY_PATH}`,
          description: safetySeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildSafetyDatasetSchema(`https://balancebiketoddler.com${SAFETY_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Balance bike safety standards",
              item: `https://balancebiketoddler.com${SAFETY_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

function renderKidsBikeSafetyPage(): RoutePage[] {
  const t = kidsSafetyStrings.en;
  const l = "en" as const; // prerender always emits the English canonical page

  const standardCard = (s: (typeof kidsSafetyStandards)[number]) => `
    <div style="border:1px solid #e2e8f0;background:#fff;border-radius:16px;padding:20px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:flex-start;">
        <h3 style="font-size:1rem;font-weight:900;color:#0f172a;line-height:1.3;margin:0;max-width:32rem;">${escapeHtml(s.name)}</h3>
        <span style="flex-shrink:0;border:1px solid ${s.mandatory ? "#a7f3d0" : "#e2e8f0"};background:${s.mandatory ? "#ecfdf5" : "#f8fafc"};color:${s.mandatory ? "#047857" : "#64748b"};font-size:0.6rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;border-radius:9999px;padding:3px 10px;">${s.mandatory ? "Mandatory" : "Not applicable"}</span>
      </div>
      ${s.edition ? `<div style="font-size:0.72rem;font-weight:700;color:#ea580c;margin-top:4px;">${escapeHtml(s.edition)}</div>` : ""}
      <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:12px 0 0;">${escapeHtml(s.scope[l])}</p>
      <ul style="margin:12px 0 0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
        ${s.requirements.map((r) => `<li style="margin-bottom:6px;">${escapeHtml(r[l])}</li>`).join("")}
      </ul>
      <div style="margin-top:12px;border-radius:12px;background:#f8fafc;padding:8px 12px;font-size:0.72rem;color:#475569;">
        <strong style="color:#334155;">Verify by: </strong>${escapeHtml(s.verifyMark[l])}
      </div>
      <a href="${escapeHtml(s.citation.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:6px;margin-top:12px;font-size:0.72rem;font-weight:700;color:#ea580c;text-decoration:none;">${escapeHtml(s.citation.title)} &#8599;</a>
    </div>`;

  const comparisonTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:720px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colRegion)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colStandards)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colCovers)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colMandatory)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colLookFor)}</th>
          </tr>
        </thead>
        <tbody>
          ${kidsSafetyComparison
            .map(
              (row) => `
            <tr style="border-bottom:1px solid #f1f5f9;vertical-align:top;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(row.region[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.standards[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.covers[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#047857;white-space:nowrap;">${escapeHtml(row.mandatory[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.lookFor[l])}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-w:48rem;font-weight:500;">${escapeHtml(t.heroLead)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>Compiled: ${escapeHtml(kidsSafetySource.retrievedAt)}</span>
            <span>Source: ${escapeHtml(kidsSafetySource.name)}</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.introTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.introBody)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.glanceTitle)}</h2>
          ${comparisonTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.mechTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.mechLead)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:20px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.usTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.usLead)}</p>
          <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));">
            ${kidsSafetyStandards.filter((s) => s.region === "US").map(standardCard).join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:20px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.euTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.euLead)}</p>
          <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));">
            ${kidsSafetyStandards.filter((s) => s.region === "EU_UK").map(standardCard).join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:18px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.verifyTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.verifyLead)}</p>
          <ul style="margin:0;padding-left:4px;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;">
            ${kidsSafetyVerification
              .map(
                (item) =>
                  `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:#059669;font-weight:800;line-height:1.6;">&#10003;</span><span>${escapeHtml(item[l])}</span></li>`,
              )
              .join("")}
          </ul>
        </section>

        <section style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
          <h2 style="font-size:1rem;font-weight:900;color:#0f172a;margin:0 0 8px;">${escapeHtml(t.caveatsTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;">
            ${kidsSafetyCaveats.map((c) => `<li style="margin-bottom:6px;">${escapeHtml(c[l])}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          Source: ${escapeHtml(kidsSafetySource.name)} · Compiled: ${escapeHtml(kidsSafetySource.retrievedAt)} · ${escapeHtml(kidsSafetySource.note[l])}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_SAFETY_PATH,
      title: kidsSafetySeo.en.title,
      description: kidsSafetySeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_SAFETY_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsSafetySeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_SAFETY_PATH}`,
          description: kidsSafetySeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsBikeSafetyDatasetSchema(`https://balancebiketoddler.com${KIDS_SAFETY_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Kids bike safety standards",
              item: `https://balancebiketoddler.com${KIDS_SAFETY_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Prerendered kids-bike weight page (Plan-B Asset 5, kids-bikes counterpart).
 *
 * Derived from src/data/weightData.generated.ts, itself produced by
 * `npm run data:weight`. Every figure is interpolated from the dataset; the
 * brake and tire fields, which the source leaves blank, are rendered as a
 * stated gap rather than a guess.
 */
function renderKidsBikeWeightPage(): RoutePage[] {
  const t = kidsWeightStrings.en;
  const l = "en" as const; // prerender always emits the English canonical page
  const d = KIDS_WEIGHT_DATASET;
  const h = kidsWeightHeadline();
  const frame = kidsWeightFrameNote();

  const vars = {
    scanned: d.totals.productsScanned,
    withWeight: d.totals.withWeight,
    kbMedian: h.kbMedian,
    kbMedianKg: h.kbMedianKg,
    bbMedian: h.bbMedian,
    lighter: h.lighter,
    lighterKg: h.lighterKg,
    ratio: h.ratio,
    kbListed: h.kbListed,
    kbWithWeight: h.kbWithWeight,
    kbMin: h.kbMin,
    kbMax: h.kbMax,
    steelMed: frame.steelMed ?? "—",
    aluMed: frame.aluMed ?? "—",
    file: d.source.exportFile,
    date: d.source.retrievedAt,
    minBand: d.method.plausibleBandLb[0],
    maxBand: d.method.plausibleBandLb[1],
  };

  const compareTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:620px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colCategory)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colCount)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colMedian)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colRange)}</th>
          </tr>
        </thead>
        <tbody>
          ${kidsWeightCategoryRows
            .map(
              (row) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(row.label[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${row.withWeight}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${
                row.medianLb == null ? "—" : `${row.medianLb} lb / ${Math.round(row.medianLb * 0.45359237 * 10) / 10} kg`
              }</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${
                row.minLb == null ? "—" : `${row.minLb}–${row.maxLb} lb`
              }</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fillTemplate(t.heroLead, vars))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>Source: ${escapeHtml(d.source.name)}</span>
            <span>Compiled: ${escapeHtml(d.source.retrievedAt)}</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.shortTitle)}</h2>
          <div style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">${escapeHtml(fillTemplate(t.shortBody, vars))}</div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.compareTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.compareLead)}</p>
          ${compareTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.mechTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.mechLead, vars))}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.wheelTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.wheelLead, vars))}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.frameTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.frameLead, vars))}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.unknownTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.unknownLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;">
            <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(fillTemplate(t.unknownBrake, { kbListed: h.kbListed }))}</p>
            <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(fillTemplate(t.unknownTire, { kbListed: h.kbListed }))}</p>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.excludedTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.excludedLead, vars))}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fillTemplate(line, vars))}</li>`).join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.checkTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.checkLead)}</p>
          <ul style="margin:0;padding-left:4px;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;">
            ${t.checkBody
              .map(
                (line) =>
                  `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:#059669;font-weight:800;line-height:1.6;">&#10003;</span><span>${escapeHtml(line)}</span></li>`,
              )
              .join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          Source: ${escapeHtml(d.source.name)} · Compiled: ${escapeHtml(d.source.retrievedAt)} · ${escapeHtml(d.source.note)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_WEIGHT_PATH,
      title: kidsWeightSeo.en.title,
      description: kidsWeightSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_WEIGHT_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsWeightSeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_WEIGHT_PATH}`,
          description: kidsWeightSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsBikeWeightDatasetSchema(`https://balancebiketoddler.com${KIDS_WEIGHT_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Kids bike weight",
              item: `https://balancebiketoddler.com${KIDS_WEIGHT_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Prerendered kids-bike stability page.
 *
 * The pedal-bike counterpart of renderStabilityPage. Every count is interpolated
 * from KIDS_STABILITY_DATASET; nothing is typed in. The published-geometry slot
 * is intentionally absent: no kids-bike listing states a track width, so the page
 * shows the gap instead of quoting a number nobody published.
 */
function renderKidsBikeStabilityPage(): RoutePage[] {
  const t = kidsStabilityStrings.en;
  const d = KIDS_STABILITY_DATASET;
  const cov = d.coverage;

  const vars = {
    scanned: d.catalog.productsScanned,
    listed: cov.listed,
    withSpacing: cov.withTrackSpacing,
    withTire: cov.withTireClass,
    withTraining: cov.mentionsTrainingWheels,
    withRemovable: cov.trainingWheelsRemovable,
    file: d.source.exportFile,
    date: d.source.retrievedAt,
    minAge: d.ageCoverage.minAgeYears ?? "—",
    maxAge: d.ageCoverage.maxAgeYears ?? "—",
    wheelSpread: kidsStabilityWheelSpread(),
  };

  const coverageTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:560px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.coverStudio)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.coverValue)}</th>
          </tr>
        </thead>
        <tbody>
          ${kidsStabilityCoverageRows(t)
            .map(
              (row) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.label)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${row.n} / ${row.of}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const trainingTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:560px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.coverStudio)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.coverValue)}</th>
          </tr>
        </thead>
        <tbody>
          ${kidsStabilityTrainingRows(t)
            .map(
              (row) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.label)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${row.n} / ${row.of}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const claimsTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:560px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.coverStudio)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.coverValue)}</th>
          </tr>
        </thead>
        <tbody>
          ${kidsStabilityClaimRows(t)
            .map(
              (row) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.label)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${row.n} / ${row.of}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const rosterTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:860px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colModel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colTraining)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colFrame)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colAge)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWeight)}</th>
          </tr>
        </thead>
        <tbody>
          ${d.kidsBikes
            .map(
              (b) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.8rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(b.brand ?? "—")}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.8rem;color:#334155;"><a href="${escapeHtml(b.productUrl)}" style="color:#334155;text-decoration:none;">${escapeHtml(b.name)}</a></td>
              <td style="padding:10px 12px 10px 0;font-size:0.8rem;color:#334155;white-space:nowrap;">${
                b.mentionsTrainingWheels
                  ? `${escapeHtml(t.published)}${b.trainingWheelsRemovable === true ? " · removable" : ""}`
                  : escapeHtml(t.notStated)
              }</td>
              <td style="padding:10px 12px 10px 0;font-size:0.8rem;color:#334155;white-space:nowrap;">${b.wheelSizeIn == null ? escapeHtml(t.notStated) : `${b.wheelSizeIn}&quot;`}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.8rem;color:#334155;white-space:nowrap;">${escapeHtml(b.frameMaterial ?? t.notStated)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.8rem;color:#334155;white-space:nowrap;">${escapeHtml(b.ageText ?? t.notStated)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.8rem;color:#334155;white-space:nowrap;">${b.weightLb == null ? escapeHtml(t.notStated) : `${b.weightLb} lb`}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const trainingQuote = kidsStabilityTrainingQuote();

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fillTemplate(t.heroLead, vars))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)}</span>
            <span>${escapeHtml(d.source.retrievedAt)}</span>
            <span>${cov.listed} kids bikes · ${d.catalog.productsScanned} products scanned</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.gapTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.gapLead, vars))}</p>
          ${coverageTable}
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;border-left:3px solid #fed7aa;padding-left:16px;">${escapeHtml(t.quoteMissing)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.trainingTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.trainingLead, vars))}</p>
          ${trainingTable}
          ${
            trainingQuote?.trainingWheelEvidence
              ? `<figure style="margin:0;border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
            <div style="font-size:0.8rem;font-weight:800;color:#0f172a;">${escapeHtml(trainingQuote.brand)}</div>
            <blockquote style="margin:12px 0 0;font-size:0.85rem;color:#334155;line-height:1.7;font-style:italic;">&ldquo;${escapeHtml(trainingQuote.trainingWheelEvidence)}&rdquo;</blockquote>
            <figcaption style="margin-top:12px;font-size:0.72rem;color:#64748b;">${escapeHtml(t.quoteSourceLabel)} · <a href="${escapeHtml(trainingQuote.productUrl)}" style="color:#ea580c;">${escapeHtml(trainingQuote.name)}</a></figcaption>
          </figure>`
              : ""
          }
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.ageTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.ageLead, vars))}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.claimsTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.claimsLead)}</p>
          ${claimsTable}
          <p style="font-size:0.72rem;color:#64748b;line-height:1.6;margin:0;">${escapeHtml(t.claimed)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.rosterTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.rosterLead, vars))}</p>
          ${rosterTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.checkTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.checkLead)}</p>
          <ul style="margin:0;padding-left:4px;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;">
            ${t.checkBody
              .map(
                (line) =>
                  `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:#059669;font-weight:800;line-height:1.6;">&#10003;</span><span>${escapeHtml(line)}</span></li>`,
              )
              .join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.caveatTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.caveatLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;">
            ${t.caveatBody.map((line) => `<p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(fillTemplate(line, vars))}</p>`).join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fillTemplate(line, vars))}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)} · ${escapeHtml(d.source.exportFile)} · ${escapeHtml(d.source.retrievedAt)} · ${escapeHtml(d.source.note)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_STABILITY_PATH,
      title: kidsStabilitySeo.en.title,
      description: kidsStabilitySeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_STABILITY_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsStabilitySeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_STABILITY_PATH}`,
          description: kidsStabilitySeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsBikeStabilityDatasetSchema(`https://balancebiketoddler.com${KIDS_STABILITY_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Kids bike stability",
              item: `https://balancebiketoddler.com${KIDS_STABILITY_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Prerendered kids-bike buyer-feedback page.
 *
 * Counts mentions in the retailer-generated `customersSay` summaries. The
 * provenance block is emitted before any table so a crawler reading top-down
 * meets the caveat before the numbers.
 */
function renderKidsBuyerFeedbackPage(): RoutePage[] {
  const t = kidsBuyerFeedbackStrings.en;
  const d = KIDS_REVIEW_DATASET;
  const total = d.kidsBikeSummaries;

  const themeRows = d.themes
    .map(
      (theme) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(theme.label)}</td>
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#ea580c;white-space:nowrap;">${theme.count} of ${total}</td>
        <td style="padding:10px 0;font-size:0.72rem;color:#475569;line-height:1.6;">${escapeHtml(theme.note)}</td>
      </tr>`,
    )
    .join("");

  const hedgeRows = d.hedges
    .map(
      (hedge) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(hedge.label)}</td>
        <td style="padding:10px 0;font-size:0.82rem;font-weight:800;color:#ea580c;white-space:nowrap;">${hedge.count} of ${total}</td>
      </tr>`,
    )
    .join("");

  // Merged listings (audit H6): the product URL 301s to the single review that
  // absorbed it, so link the survivor directly. Read from MERGED_PRODUCTS here
  // instead of adding a helper to src/data/mergedReviewPages.ts — that module is
  // a declared lastmod source for 137 product / scooter pages, so touching it
  // would drag all their sitemap dates forward for a change only this page shows.
  const mergedReviewHref = new Map(
    MERGED_PRODUCTS.map((entry) => [entry.productId.toLowerCase(), entry.reviewRoute]),
  );
  const listingRows = d.listings
    .map((listing) => {
      // A merged listing's product URL 301s to the review that absorbed it
      // (audit H6); link the surviving review straight away.
      const href =
        mergedReviewHref.get(String(listing.id || "").trim().toLowerCase()) ||
        `/products/kids-bikes/${listing.id}`;
      return `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:10px 12px 10px 0;font-size:0.8rem;color:#334155;"><a href="${escapeHtml(href)}" style="color:#334155;text-decoration:none;">${escapeHtml(listing.name)}</a></td>
        <td style="padding:10px 0;font-size:0.72rem;color:#64748b;white-space:nowrap;">${listing.chars}</td>
      </tr>`;
    })
    .join("");

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:16px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <p style="margin:0;font-size:0.6rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</p>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.h1)}</h1>
          <p style="font-size:1rem;color:#334155;line-height:1.8;margin:0;max-width:48rem;">${escapeHtml(t.lead)}</p>
        </header>

        <section style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0 0 12px;">${escapeHtml(t.provenanceTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;">
            ${t.provenanceBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.themeTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.themeIntro)}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:640px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.themeColTopic)}</th>
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.themeColCount)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.themeColNote)}</th>
                </tr>
              </thead>
              <tbody>${themeRows}</tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.hedgeTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.hedgeIntro)}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:420px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.themeColTopic)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.themeColCount)}</th>
                </tr>
              </thead>
              <tbody>${hedgeRows}</tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.listingTitle)}</h2>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:640px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.listingColName)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.listingColChars)}</th>
                </tr>
              </thead>
              <tbody>${listingRows}</tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(t.sourceNote)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_BUYER_FEEDBACK_PATH,
      title: kidsBuyerFeedbackSeo.en.title,
      description: kidsBuyerFeedbackSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_BUYER_FEEDBACK_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsBuyerFeedbackSeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_BUYER_FEEDBACK_PATH}`,
          description: kidsBuyerFeedbackSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsBuyerFeedbackDatasetSchema(`https://balancebiketoddler.com${KIDS_BUYER_FEEDBACK_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "What buyers say about kids bikes",
              item: `https://balancebiketoddler.com${KIDS_BUYER_FEEDBACK_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Prerendered kids-bike recall record.
 *
 * Reuses the CPSC dataset the balance-bike record already ships, filtered to
 * children's-bicycle notices. Counts are of notices, not units, and the page says
 * so — a single notice can cover a run of hundreds of thousands of bikes.
 */
function renderKidsBikeRecallsPage(): RoutePage[] {
  const t = kidsRecallsStrings.en;
  const balanceRatio =
    recallDataset.totals.balanceBikeNotices > 0
      ? Math.round(kidsRecallTotal / recallDataset.totals.balanceBikeNotices)
      : kidsRecallTotal;

  const vars = {
    startYear: kidsRecallCoverage.startYear,
    endYear: kidsRecallCoverage.endYear,
    retrievedAt: kidsRecallCoverage.retrievedAt,
    kids: kidsRecallTotal,
    balance: recallDataset.totals.balanceBikeNotices,
    helmet: recallDataset.totals.kidHelmetNotices,
    total: recallDataset.totals.cpscNoticesRetrieved,
    balanceRatio,
    firms: kidsRecallFirms.length,
    brandsChecked: kidsRecallBrandLookup.length,
  };

  const latestYear = kidsRecallByYear[kidsRecallByYear.length - 1]?.year ?? null;
  const faq = buildKidsRecallsFaq("en");

  const firmRows = kidsRecallFirms
    .map(
      (f) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(f.firm)}</td>
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${f.notices}</td>
        <td style="padding:10px 0;font-size:0.75rem;white-space:nowrap;"><a href="${escapeHtml(f.latestUrl)}" style="color:#c2410c;font-weight:700;">${escapeHtml(f.latestDate)}</a></td>
      </tr>`,
    )
    .join("");

  const lookupRows = kidsRecallBrandLookup
    .map(
      (row) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(row.brand)}</td>
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;white-space:nowrap;color:${row.notices > 0 ? "#c2410c" : "#64748b"};">${row.notices}</td>
        <td style="padding:10px 0;font-size:0.75rem;white-space:nowrap;">${
          row.latestUrl && row.latestDate
            ? `<a href="${escapeHtml(row.latestUrl)}" style="color:#c2410c;font-weight:700;">${escapeHtml(row.latestDate)}</a>`
            : `<span style="color:#64748b;">${escapeHtml(t.lookupNone)}</span>`
        }</td>
      </tr>`,
    )
    .join("");

  const balanceCards = kidsRecallBalanceNotices.length
    ? kidsRecallBalanceNotices
        .map(
          (n) => `
      <article style="border:1px solid #e2e8f0;border-radius:16px;background:#fff;padding:16px 20px;">
        <div style="font-size:0.7rem;font-weight:800;color:#64748b;">${escapeHtml(n.date)} · CPSC #${escapeHtml(n.recallNumber)}${n.units ? ` · ${escapeHtml(n.units)}` : ""}</div>
        <h3 style="margin:8px 0 0;font-size:0.9rem;font-weight:800;color:#0f172a;line-height:1.5;">${escapeHtml(n.title)}</h3>
        <p style="margin:8px 0 0;font-size:0.78rem;color:#475569;line-height:1.6;">${escapeHtml(n.hazard)}</p>
        <p style="margin:8px 0 0;font-size:0.78rem;color:#475569;line-height:1.6;"><strong style="color:#0f172a;">${escapeHtml(t.remedyLabel)}:</strong> ${escapeHtml(n.remedy)}</p>
        <a href="${escapeHtml(n.url)}" style="display:inline-block;margin-top:12px;font-size:0.75rem;font-weight:800;color:#c2410c;">${escapeHtml(t.openNotice)} &rarr;</a>
      </article>`,
        )
        .join("")
    : `<p style="font-size:0.85rem;color:#475569;margin:0;">${escapeHtml(t.balanceEmpty)}</p>`;

  const faqHtml = faq
    .map(
      (item) => `
      <div style="border:1px solid #e2e8f0;border-radius:16px;background:#fff;padding:16px 20px;">
        <h3 style="margin:0;font-size:0.9rem;font-weight:800;color:#0f172a;line-height:1.5;">${escapeHtml(item.q)}</h3>
        <p style="margin:8px 0 0;font-size:0.85rem;color:#475569;line-height:1.7;">${escapeHtml(item.a)}</p>
      </div>`,
    )
    .join("");

  const noticeCards = kidsRecallSorted
    .slice(0, 8)
    .map(
      (n) => `
      <article style="border:1px solid #e2e8f0;border-radius:16px;background:#fff;padding:16px 20px;">
        <div style="font-size:0.7rem;font-weight:800;color:#64748b;">${escapeHtml(n.date)} · CPSC #${escapeHtml(n.recallNumber)}${n.units ? ` · ${escapeHtml(n.units)}` : ""}</div>
        <h3 style="margin:8px 0 0;font-size:0.9rem;font-weight:800;color:#0f172a;line-height:1.5;">${escapeHtml(n.title)}</h3>
        <p style="margin:8px 0 0;font-size:0.78rem;color:#475569;line-height:1.6;">${escapeHtml(n.hazard)}</p>
        <p style="margin:8px 0 0;font-size:0.72rem;color:#64748b;font-weight:700;">${escapeHtml(n.party)}</p>
        <a href="${escapeHtml(n.url)}" style="display:inline-block;margin-top:12px;font-size:0.75rem;font-weight:800;color:#c2410c;">${escapeHtml(t.openNotice)} &rarr;</a>
      </article>`,
    )
    .join("");

  const hazardRows = kidsRecallHazards
    .map(
      (h) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(h.label)}</td>
        <td style="padding:10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${h.count}</td>
      </tr>`,
    )
    .join("");

  const trendRows = kidsRecallByYear
    .map(
      (row) => `
      <tr style="border-bottom:1px solid #f1f5f9;${row.year === latestYear ? "background:#fff7ed;" : ""}">
        <td style="padding:8px 12px 8px 0;font-size:0.8rem;color:#334155;white-space:nowrap;">${row.year}${row.year === latestYear ? ` <span style="font-size:0.6rem;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:#c2410c;">in progress</span>` : ""}</td>
        <td style="padding:8px 0;font-size:0.8rem;font-weight:800;color:#0f172a;white-space:nowrap;">${row.notices}</td>
      </tr>`,
    )
    .join("");

  const periodRows = kidsRecallPeriods
    .map(
      (row) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(row.period)}</td>
        <td style="padding:10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${row.kidBikeNotices}</td>
      </tr>`,
    )
    .join("");

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fecaca;background:#fef2f2;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#b91c1c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fillTemplate(t.heroLead, vars))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>${escapeHtml(t.retrievedLabel)}: ${escapeHtml(kidsRecallCoverage.retrievedAt)}</span>
            <span>${escapeHtml(t.coverageLabel)}: ${kidsRecallCoverage.startYear}–${kidsRecallCoverage.endYear}</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.scopeTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.scopeLead, vars))}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:560px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.coverLabel)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.scopeCount)}</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(t.scopeKids)}</td>
                  <td style="padding:10px 0;font-size:0.82rem;font-weight:800;color:#c2410c;white-space:nowrap;">${kidsRecallTotal}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(t.scopeHelmet)}</td>
                  <td style="padding:10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${vars.helmet}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(t.scopeBalance)}</td>
                  <td style="padding:10px 0;font-size:0.82rem;font-weight:800;color:#0f172a;white-space:nowrap;">${vars.balance}</td>
                </tr>
                <tr>
                  <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#64748b;">${escapeHtml(t.scopeTotal)}</td>
                  <td style="padding:10px 0;font-size:0.82rem;font-weight:800;color:#64748b;white-space:nowrap;">${vars.total}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.brandTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.brandLead, vars))}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:520px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.brandColBrand)}</th>
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.brandColNotices)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.brandColLatest)}</th>
                </tr>
              </thead>
              <tbody>${firmRows}</tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.lookupTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.lookupLead, vars))}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:520px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.brandColBrand)}</th>
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.brandColNotices)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.lookupColStatus)}</th>
                </tr>
              </thead>
              <tbody>${lookupRows}</tbody>
            </table>
          </div>
          <p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.lookupNote)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.balanceTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.balanceLead, vars))}</p>
          <div style="display:flex;flex-direction:column;gap:12px;">${balanceCards}</div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.latestTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.latestLead)}</p>
          <div style="display:flex;flex-direction:column;gap:12px;">${noticeCards}</div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.hazardTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.hazardLead)}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:560px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.hazardColHazard)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.hazardColCount)}</th>
                </tr>
              </thead>
              <tbody>${hazardRows}</tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.trendTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.trendLead)}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:420px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.trendColYear)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.trendColNotices)}</th>
                </tr>
              </thead>
              <tbody>${trendRows}</tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.periodTitle)}</h2>
          <p style="font-size:0.9rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.periodLead)}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:420px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.periodColSpan)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.periodColNotices)}</th>
                </tr>
              </thead>
              <tbody>${periodRows}</tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.checkTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.checkLead)}</p>
          <ul style="margin:0;padding-left:4px;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;">
            ${t.checkBody
              .map(
                (line) =>
                  `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:#c2410c;font-weight:800;line-height:1.6;">&#9679;</span><span>${escapeHtml(line)}</span></li>`,
              )
              .join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.faqTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.faqLead)}</p>
          <div style="display:flex;flex-direction:column;gap:12px;">${faqHtml}</div>
        </section>
        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.caveatTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.caveatLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;">
            ${t.caveatBody.map((line) => `<p style="font-size:0.85rem;color:#475569;line-height:1.7;margin:0;">${escapeHtml(fillTemplate(line, vars))}</p>`).join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.25rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fillTemplate(line, vars))}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#64748b;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: <a href="${escapeHtml(kidsRecallCoverage.publisher)}" style="color:#c2410c;font-weight:700;text-decoration:underline;">${escapeHtml(kidsRecallCoverage.name)}</a> · ${escapeHtml(t.retrievedLabel)} ${escapeHtml(kidsRecallCoverage.retrievedAt)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_RECALLS_PATH,
      title: kidsRecallsSeo.en.title,
      description: kidsRecallsSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_RECALLS_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsRecallsSeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_RECALLS_PATH}`,
          description: kidsRecallsSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsRecallsDatasetSchema(`https://balancebiketoddler.com${KIDS_RECALLS_PATH}`),
        buildKidsRecallsFaqSchema(`https://balancebiketoddler.com${KIDS_RECALLS_PATH}`, "en"),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Kids bike recalls",
              item: `https://balancebiketoddler.com${KIDS_RECALLS_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Prerendered kids-scooter asset pages (8 pages, Plan-B cluster).
 *
 * The bodies are built in scripts/kidsScooterPages.ts, which is a separate
 * module because these eight pages share one dataset (scooterData.generated.ts)
 * and eight near-identical HTML skeletons. Only the skeleton is shared there —
 * every string still comes from each page's own string module, which is what
 * scripts/check-topic-pair-drift.mjs requires.
 *
 * Each page gets one WebPage node plus a BreadcrumbList, matching the shape the
 * other asset pages emit (the guard asserts exactly one node per @type).
 */
function renderKidsScooterPages(cmsProducts: CmsProductFull[] = []): RoutePage[] {
  const origin = "https://balancebiketoddler.com";
  return renderKidsScooterPageBodies(origin, KIDS_SCOOTER_SEO_BY_PATH, cmsProducts).map((p) => ({
    route: p.route,
    title: p.title,
    description: p.description,
    skipTitleH1: p.skipTitleH1,
    h1En: p.h1En,
    keywords: p.keywords,
    body: `${p.body}${clusterNavHtml(p.route)}`,
    ogType: "website" as const,
    jsonLd: [
      ...p.jsonLd,
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: p.h1En, item: `${origin}${p.route}` },
        ],
      },
    ],
  }));
}

/**
 * Prerendered kids-ride-on asset pages (8 pages, Plan-B cluster).
 *
 * Same shape as the scooter cluster: bodies come from scripts/kidsRideOnPages.ts,
 * which shares only the HTML skeleton — every string comes from each ride-on
 * page's own string module, so scripts/check-topic-pair-drift.mjs sees eight
 * genuinely different pages.
 */
function renderKidsRideOnPages(cmsProducts: CmsProductFull[] = []): RoutePage[] {
  const origin = "https://balancebiketoddler.com";
  return renderKidsRideOnPageBodies(origin, KIDS_RIDE_ON_SEO_BY_PATH, cmsProducts).map((p) => ({
    route: p.route,
    title: p.title,
    description: p.description,
    skipTitleH1: p.skipTitleH1,
    h1En: p.h1En,
    keywords: p.keywords,
    body: `${p.body}${clusterNavHtml(p.route)}`,
    ogType: "website" as const,
    jsonLd: [
      ...p.jsonLd,
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: p.h1En, item: `${origin}${p.route}` },
        ],
      },
    ],
  }));
}

/**
 * Prerendered kids-tricycle asset pages (8 pages, Plan-B cluster).
 * Bodies come from scripts/kidsTricyclePages.ts; each page's strings come from
 * its own module so check-topic-pair-drift sees eight distinct pages.
 */
function renderKidsTricyclePages(cmsProducts: CmsProductFull[] = []): RoutePage[] {
  const origin = "https://balancebiketoddler.com";
  return renderKidsTricyclePageBodies(origin, KIDS_TRICYCLE_SEO_BY_PATH, cmsProducts).map((p) => ({
    route: p.route,
    title: p.title,
    description: p.description,
    skipTitleH1: p.skipTitleH1,
    h1En: p.h1En,
    keywords: p.keywords,
    body: `${p.body}${clusterNavHtml(p.route)}`,
    ogType: "website" as const,
    jsonLd: [
      ...p.jsonLd,
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: p.h1En, item: `${origin}${p.route}` },
        ],
      },
    ],
  }));
}

/**
 * Prerendered kids-stroller asset pages (8 pages, Plan-B cluster).
 * Bodies come from scripts/kidsStrollerPages.ts; each page's strings come from
 * its own module so check-topic-pair-drift sees eight distinct pages.
 */
function renderKidsStrollerPages(cmsProducts: CmsProductFull[] = []): RoutePage[] {
  const origin = "https://balancebiketoddler.com";
  return renderKidsStrollerPageBodies(origin, KIDS_STROLLER_SEO_BY_PATH, cmsProducts).map((p) => ({
    route: p.route,
    title: p.title,
    description: p.description,
    skipTitleH1: p.skipTitleH1,
    h1En: p.h1En,
    keywords: p.keywords,
    body: `${p.body}${clusterNavHtml(p.route)}`,
    ogType: "website" as const,
    jsonLd: [
      ...p.jsonLd,
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: p.h1En, item: `${origin}${p.route}` },
        ],
      },
    ],
  }));
}

/**
 * Prerendered weight & build page (Plan-B Asset 5).
 *
 * Derived from src/data/weightData.generated.ts, itself produced by
 * `npm run data:weight`. Every figure is interpolated from the dataset; the
 * brake and tire fields, which the source leaves blank, are rendered as a stated
 * gap rather than a guess.
 */
function renderWeightPage(): RoutePage[] {
  const t = weightStrings.en;
  const l = "en" as const; // prerender always emits the English canonical page
  const d = WEIGHT_DATASET;
  const facts = headlineFacts();

  const vars: Record<string, string | number> = {
    scanned: d.totals.productsScanned,
    withWeight: d.totals.withWeight,
    bbMedian: facts?.balanceBikeMedianLb ?? "—",
    kbMedian: facts?.kidsBikeMedianLb ?? "—",
    lighter: facts?.lighterByLb ?? "—",
    lighterKg: facts?.lighterByKg ?? "—",
    ratio: facts?.ratio ?? "—",
    n: d.totals.balanceBikesWithWeight,
    listed: d.totals.balanceBikesListed,
    file: d.source.exportFile,
    date: d.source.retrievedAt,
    min: d.method.plausibleBandLb[0],
    max: d.method.plausibleBandLb[1],
  };
  const fill = (s: string) => fillTemplate(s, vars);

  const categoryTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:620px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colCategory)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colCount)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colMedian)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colRange)}</th>
          </tr>
        </thead>
        <tbody>
          ${weightCategoryRows
            .map(
              (row) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;">${escapeHtml(row.label[l])}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${row.withWeight}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${row.medianLb == null ? "&mdash;" : `${row.medianLb} lb / ${lbToKg(row.medianLb)} kg`}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${row.minLb == null ? "&mdash;" : `${row.minLb}&ndash;${row.maxLb} lb`}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const rosterTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:760px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colModel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWeight)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colFrame)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colPrice)}</th>
          </tr>
        </thead>
        <tbody>
          ${d.balanceBikes
            .map(
              (b) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(b.brand ?? "&mdash;")}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;max-width:20rem;"><a href="${escapeHtml(b.productUrl)}" style="color:#334155;text-decoration:none;">${escapeHtml(b.name)}</a></td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${b.weightLb} lb / ${lbToKg(b.weightLb)} kg</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(b.frameMaterial ? frameLabel(b.frameMaterial)[l] : t.notListed)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.wheelInches ? `${b.wheelInches}&quot;` : escapeHtml(t.notListed)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.priceUsd ? `$${b.priceUsd}` : escapeHtml(t.notListed)}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const frameCards = d.frameBreakdown
    .map(
      (row) => `
    <div style="border:1px solid #e2e8f0;background:#fff;border-radius:16px;padding:20px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:baseline;">
        <h3 style="font-size:1rem;font-weight:900;color:#0f172a;margin:0;">${escapeHtml(frameLabel(row.material)[l])}</h3>
        <span style="font-size:0.72rem;font-weight:700;color:#64748b;">n = ${row.n}</span>
      </div>
      <p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:8px 0 0;">
        <strong style="color:#0f172a;">${row.medianLb} lb (${lbToKg(row.medianLb)} kg)</strong>
        <span style="color:#64748b;"> &middot; ${row.minLb}&ndash;${row.maxLb} lb</span>
      </p>
      ${row.smallSample ? `<p style="font-size:0.72rem;font-weight:700;color:#b45309;margin:8px 0 0;">${escapeHtml(t.smallSample)}</p>` : ""}
    </div>`,
    )
    .join("");

  const brakeSpecified = d.categories.reduce((n, c) => n + c.brakeSpecified, 0);
  const tireSpecified = d.categories.reduce((n, c) => n + c.tireSpecified, 0);

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fill(t.heroLead))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)}</span>
            <span>${escapeHtml(d.source.retrievedAt)}</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        ${
          facts
            ? `<section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.headlineTitle)}</h2>
          <div style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
            <p style="font-size:1rem;color:#1f2937;line-height:1.7;margin:0;font-weight:500;">${escapeHtml(fill(t.headlineBody))}</p>
          </div>
        </section>`
            : ""
        }

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.tableTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.tableLead)}</p>
          ${categoryTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.rosterTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.rosterLead))}</p>
          ${rosterTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.frameTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fillTemplate(t.frameLead, { n: d.balanceBikes.length }))}</p>
          <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));">
            ${frameCards}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.unknownTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.unknownLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
            <p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0 0 10px;">${escapeHtml(fillTemplate(t.unknownBrake, { specified: brakeSpecified, listed: d.totals.productsScanned }))}</p>
            <p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0;">${escapeHtml(fillTemplate(t.unknownTire, { specified: tireSpecified, listed: d.totals.productsScanned }))}</p>
          </div>
        </section>

        ${
          d.excludedSuspect.length
            ? `<section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.excludedTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.excludedLead))}</p>
          <ul style="margin:0;padding:20px 20px 20px 40px;border:1px solid #e2e8f0;background:#fff;border-radius:16px;font-size:0.85rem;color:#334155;line-height:1.7;">
            ${d.excludedSuspect
              .map(
                (e) =>
                  `<li style="margin-bottom:6px;"><strong style="color:#0f172a;">${escapeHtml(e.brand ?? "&mdash;")} &mdash; ${escapeHtml(categoryLabels[e.category]?.[l] ?? e.category)}</strong> &middot; ${escapeHtml(t.colWeight)}: ${escapeHtml(e.rawWeight)} &middot; ${escapeHtml(e.reason)}</li>`,
              )
              .join("")}
          </ul>
        </section>`
            : ""
        }

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;max-width:48rem;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fill(line))}</li>`).join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.checkTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.checkLead)}</p>
          <ul style="margin:0;padding-left:4px;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;">
            ${t.checkBody
              .map(
                (line) =>
                  `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:#059669;font-weight:800;line-height:1.6;">&#10003;</span><span>${escapeHtml(line)}</span></li>`,
              )
              .join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)} &middot; ${escapeHtml(d.source.exportFile)} &middot; ${escapeHtml(d.source.retrievedAt)} &middot; ${escapeHtml(d.source.note)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: WEIGHT_PATH,
      title: weightSeo.en.title,
      description: weightSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(WEIGHT_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: weightSeo.en.title,
          url: `https://balancebiketoddler.com${WEIGHT_PATH}`,
          description: weightSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildWeightDatasetSchema(`https://balancebiketoddler.com${WEIGHT_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "How much does a balance bike weigh",
              item: `https://balancebiketoddler.com${WEIGHT_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/* ------------------------------------------------------------------ *
 * Balance bike stability & track width reference (Plan-B Asset 6)
 *
 * Built because the only three queries this domain ranks inside the top 20 for
 * are asking about a "stable track" balance bike, and no seller answers them
 * with a number. The page publishes the gap, quotes the one listing that does
 * state its geometry, and gives four checks that measure the same thing at home.
 * Every figure comes from src/data/stabilityData.generated.ts.
 * ------------------------------------------------------------------ */
function coverageBarPct(n: number, of: number): number {
  return of > 0 ? Math.round((n / of) * 100) : 0;
}

function renderCoverageTable(rows: Array<{ label: string; n: number; of: number }>, head: string, valueHead: string): string {
  return `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:560px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(head)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(valueHead)}</th>
            <th style="padding:12px 0;font-weight:800;"></th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((row) => {
              const pct = coverageBarPct(row.n, row.of);
              return `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;">${escapeHtml(row.label)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${row.n} / ${row.of}</td>
              <td style="padding:10px 0;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="flex:1;min-width:120px;height:6px;border-radius:9999px;background:#f1f5f9;overflow:hidden;">
                    <div style="height:100%;border-radius:9999px;background:#fb923c;width:${pct}%;"></div>
                  </div>
                  <span style="font-size:0.72rem;font-weight:700;color:#64748b;white-space:nowrap;">${pct}%</span>
                </div>
              </td>
            </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </div>`;
}

function renderStabilityPage(): RoutePage[] {
  const t = stabilityStrings.en;
  const d = STABILITY_DATASET;
  const cov = d.coverage;

  const vars: Record<string, string | number> = {
    scanned: d.catalog.productsScanned,
    listed: cov.listed,
    withSpacing: cov.withTrackSpacing,
    fourWheel: cov.fourWheel,
    withWheelCount: cov.withWheelCount,
    file: d.source.exportFile,
    date: d.source.retrievedAt,
  };
  const fill = (s: string) => fillTemplate(s, vars);

  const quote = d.publishedGeometry[0] ?? null;

  const rosterTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:860px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colModel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheels)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colSpacing)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colTire)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colFrame)}</th>
            <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.colLoad)}</th>
          </tr>
        </thead>
        <tbody>
          ${d.balanceBikes
            .map(
              (b) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(b.brand ?? "&mdash;")}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;max-width:300px;"><a href="${escapeHtml(b.productUrl)}" style="color:#c2410c;text-decoration:none;">${escapeHtml(b.name)}</a></td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.wheelCount == null ? escapeHtml(t.notStated) : b.wheelCount}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${b.trackSpacingIn == null ? escapeHtml(t.notStated) : escapeHtml(inchLabel(b.trackSpacingIn))}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.wheelSizeIn == null ? escapeHtml(t.notStated) : `${b.wheelSizeIn}&quot;`}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(b.tireClass ?? t.notStated)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(b.frameMaterial ?? t.notStated)}</td>
              <td style="padding:10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.maxLoadLb == null ? escapeHtml(t.notStated) : `${b.maxLoadLb} lb`}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fill(t.heroLead))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)}</span>
            <span>${escapeHtml(d.source.retrievedAt)}</span>
            <span>${cov.listed} balance bikes &middot; ${d.catalog.productsScanned} products scanned</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.gapTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.gapLead))}</p>
          ${renderCoverageTable(coverageRows(t), t.coverStudio, t.coverValue)}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.quoteTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.quoteLead)}</p>
          ${
            quote
              ? `<figure style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;margin:0;">
            <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:16px;font-size:0.8rem;">
              <strong style="color:#0f172a;">${escapeHtml(quote.brand ?? "&mdash;")}</strong>
              <span style="color:#64748b;">${quote.wheelCount} wheels &middot; ${quote.wheelSizeIn}&quot; &middot; ${escapeHtml(t.published)} ${escapeHtml(inchLabel(quote.trackSpacingIn))}</span>
            </div>
            <blockquote style="margin:12px 0 0;font-size:0.9rem;color:#1f2937;line-height:1.75;font-style:italic;">&ldquo;${escapeHtml(quote.quote ?? "")}&rdquo;</blockquote>
            <figcaption style="margin-top:12px;font-size:0.78rem;color:#64748b;">${escapeHtml(t.quoteSourceLabel)} &middot; <a href="${escapeHtml(quote.productUrl)}" style="color:#c2410c;text-decoration:none;">${escapeHtml(quote.name)}</a></figcaption>
            <p style="margin:10px 0 0;font-size:0.8rem;color:#334155;line-height:1.6;">${escapeHtml(t.colSpacing)}: ${escapeHtml(inchLabel(quote.trackSpacingIn))} &middot; tire width ${escapeHtml(inchLabel(quote.tireWidthIn))} &middot; steering limit ${quote.steeringLimitDeg}&deg;</p>
          </figure>`
              : `<p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0;">${escapeHtml(t.quoteMissing)}</p>`
          }
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.claimsTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.claimsLead)}</p>
          ${renderCoverageTable(claimRows(t), t.coverStudio, t.coverValue)}
          <p style="font-size:0.72rem;color:#64748b;margin:0;">${escapeHtml(t.claimed)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.rosterTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.rosterLead))}</p>
          ${rosterTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.checkTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.checkLead)}</p>
          <ul style="margin:0;padding-left:4px;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;">
            ${t.checkBody
              .map(
                (line) =>
                  `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:#059669;font-weight:800;line-height:1.6;">&#10003;</span><span>${escapeHtml(line)}</span></li>`,
              )
              .join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.wheelCountTitle)}</h2>
          ${t.wheelCountBody
            .map(
              (line) =>
                `<p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(line))}</p>`,
            )
            .join("")}
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.standardTitle)}</h2>
          ${t.standardBody
            .map(
              (line) =>
                `<p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(line)}</p>`,
            )
            .join("")}
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.caveatTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.caveatLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
            ${t.caveatBody
              .map(
                (line) =>
                  `<p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0 0 10px;">${escapeHtml(fill(line))}</p>`,
              )
              .join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;max-width:48rem;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fill(line))}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)} &middot; ${escapeHtml(d.source.exportFile)} &middot; ${escapeHtml(d.source.retrievedAt)} &middot; ${escapeHtml(d.source.note)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: STABILITY_PATH,
      title: stabilitySeo.en.title,
      description: stabilitySeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(STABILITY_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: stabilitySeo.en.title,
          url: `https://balancebiketoddler.com${STABILITY_PATH}`,
          description: stabilitySeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildStabilityDatasetSchema(`https://balancebiketoddler.com${STABILITY_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Balance bike stability and track width",
              item: `https://balancebiketoddler.com${STABILITY_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/* ------------------------------------------------------------------ *
 * Budget & value balance bike reference (Plan-B Asset 8)
 *
 * Weekly keyword scan flagged "budget" / "cheap" balance-bike queries with no
 * destination on the domain. This page answers them with honest, tier-level
 * advice — no fabricated specs, no paid picks. No generated dataset: the budget
 * tier is about configuration (frame material, tire type, adjustability), not
 * hidden measurements, so the content is hand-authored.
 * ------------------------------------------------------------------ */
function renderBudgetPage(): RoutePage[] {
  const t = budgetStrings.en;

  const bands: Array<{ label: string; items: string[] }> = [
    { label: t.bandLowLabel, items: t.bandLow },
    { label: t.bandMidLabel, items: t.bandMid },
    { label: t.bandHighLabel, items: t.bandHigh },
  ];

  const bandCards = bands
    .map(
      (band) => `
        <div style="border:1px solid #e2e8f0;border-radius:16px;background:#fff;padding:20px;display:flex;flex-direction:column;gap:12px;">
          <h3 style="margin:0;font-size:0.95rem;font-weight:900;color:#0f172a;">${escapeHtml(band.label)}</h3>
          <ul style="margin:0;padding-left:18px;font-size:0.8rem;color:#334155;line-height:1.6;">
            ${band.items.map((line) => `<li style="margin-bottom:8px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </div>`,
    )
    .join("");

  const numberedList = (items: string[]) =>
    `<ol style="margin:0;padding-left:0;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;max-width:48rem;">${items
      .map(
        (line, i) =>
          `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="flex:0 0 auto;width:16px;height:16px;border-radius:9999px;background:#ffedd5;color:#ea580c;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;margin-top:2px;">${i + 1}</span><span>${escapeHtml(line)}</span></li>`,
      )
      .join("")}</ol>`;

  const bulletList = (items: string[], color: string) =>
    `<ul style="margin:0;padding-left:0;list-style:none;font-size:0.9rem;color:#334155;line-height:1.7;max-width:48rem;">${items
      .map(
        (line) =>
          `<li style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;"><span style="color:${color};font-weight:800;line-height:1.6;">&#10003;</span><span>${escapeHtml(line)}</span></li>`,
      )
      .join("")}</ul>`;

  const faqItems = t.faqs
    .map(
      (faq) => `
        <details style="border:1px solid #e2e8f0;border-radius:16px;background:#fff;padding:16px;">
          <summary style="cursor:pointer;font-size:0.9rem;font-weight:900;color:#0f172a;">${escapeHtml(faq.q)}</summary>
          <p style="margin:8px 0 0;font-size:0.85rem;color:#334155;line-height:1.7;">${escapeHtml(faq.a)}</p>
        </details>`,
    )
    .join("");

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(t.heroTitle)}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(t.heroLead)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.introTitle)}</h2>
          <p style="font-size:0.9rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.introLead)}</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.bandsTitle)}</h2>
          <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));">${bandCards}</div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.tradeoffsTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.tradeoffsLead)}</p>
          ${numberedList(t.tradeoffItems)}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.checkTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.checkLead)}</p>
          ${numberedList(t.checkItems)}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.avoidTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.avoidLead)}</p>
          ${bulletList(t.avoidItems, "#d97706")}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.safetyTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.safetyLead)}</p>
          <div style="border:1px solid #a7f3d0;background:#ecfdf5;border-radius:16px;padding:20px;">
            <p style="font-size:0.9rem;color:#334155;line-height:1.7;margin:0;">${escapeHtml(t.safetyBody)}</p>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.faqTitle)}</h2>
          <div style="display:flex;flex-direction:column;gap:12px;">${faqItems}</div>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;max-width:48rem;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.caveatTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.caveatLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
            ${t.caveatBody.map((line) => `<p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0 0 10px;">${escapeHtml(line)}</p>`).join("")}
          </div>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: BalanceBikeToddler reference pages
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: BUDGET_PATH,
      title: budgetSeo.en.title,
      description: budgetSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(BUDGET_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: budgetSeo.en.title,
          url: `https://balancebiketoddler.com${BUDGET_PATH}`,
          description: budgetSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Budget balance bike",
              item: `https://balancebiketoddler.com${BUDGET_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/* ------------------------------------------------------------------ *
 * Balance bike by age reference (Plan-B Asset 7)
 *
 * Search Console: 27 of the 68 queries this domain appears for carry an
 * explicit child age, worth 63 of 171 impressions — the largest intent cluster
 * here. Nothing on the site was organised by the age of the child, so that
 * demand fell on whichever page happened to rank. This page counts how many
 * listings still fit at each age, using the range each manufacturer publishes.
 * Every figure comes from src/data/ageData.generated.ts.
 * ------------------------------------------------------------------ */
/**
 * Plan-B Asset 2 — buyer feedback, aggregated.
 *
 * The point of this page is the thing it refuses to do. Review-intent queries
 * ("review", "reviews of balance bikes", 8 impressions) had nothing on the
 * domain, and the obvious move is to publish "reviews" assembled from the
 * catalogue's marketing copy. That would be the machine-generated-content
 * pattern the whole project is built to avoid.
 *
 * So this page states first that it has no verbatim reviews, then aggregates
 * what it genuinely has: one retailer-generated sentiment summary per listing,
 * counted by topic, with the hedges counted alongside the praise.
 */
function renderBuyerFeedbackPage(): RoutePage[] {
  const t = buyerFeedbackStrings.en;
  const d = REVIEW_DATASET;
  const total = d.balanceBikeSummaries;

  const themeRows = d.themes
    .map(
      (theme) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.85rem;font-weight:700;color:#0f172a;">${escapeHtml(theme.label)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.85rem;font-weight:800;color:#c2410c;white-space:nowrap;">${theme.count} of ${total}</td>
              <td style="padding:10px 0;font-size:0.82rem;color:#475569;">${escapeHtml(theme.note)}</td>
            </tr>`,
    )
    .join("");

  const hedgeRows = d.hedges
    .map(
      (hedge) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.85rem;font-weight:700;color:#0f172a;">${escapeHtml(hedge.label)}</td>
              <td style="padding:10px 0;font-size:0.85rem;font-weight:800;color:#c2410c;white-space:nowrap;">${hedge.count} of ${total}</td>
            </tr>`,
    )
    .join("");

  const listingRows = d.listings
    .map(
      (listing) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;max-width:420px;">${escapeHtml(listing.name)}</td>
              <td style="padding:10px 0;font-size:0.82rem;color:#64748b;white-space:nowrap;">${escapeHtml(listing.id)}</td>
            </tr>`,
    )
    .join("");

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:14px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <p style="margin:0;font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</p>
          <h1 style="margin:0;font-size:clamp(1.9rem,4vw,2.6rem);line-height:1.15;color:#020617;">${escapeHtml(t.h1)}</h1>
          <p style="margin:0;font-size:1.05rem;color:#334155;line-height:1.7;max-width:52rem;">${escapeHtml(t.lead)}</p>
        </header>

        <section style="background:#fff7ed;border:1px solid #fed7aa;border-radius:16px;padding:20px 22px;">
          <h2 style="margin:0 0 10px;font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#c2410c;">${escapeHtml(t.provenanceTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.88rem;color:#475569;line-height:1.75;max-width:52rem;">
            ${t.provenanceBody.map((line) => `<li style="margin-bottom:8px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;">
          <h2 style="margin:0;font-size:1.45rem;color:#020617;">${escapeHtml(t.themeTitle)}</h2>
          <p style="margin:0;font-size:0.92rem;color:#475569;line-height:1.7;max-width:52rem;">${escapeHtml(t.themeIntro)}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:640px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.themeColTopic)}</th>
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.themeColCount)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.themeColNote)}</th>
                </tr>
              </thead>
              <tbody>
${themeRows}
              </tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;">
          <h2 style="margin:0;font-size:1.45rem;color:#020617;">${escapeHtml(t.hedgeTitle)}</h2>
          <p style="margin:0;font-size:0.92rem;color:#475569;line-height:1.7;max-width:52rem;">${escapeHtml(t.hedgeIntro)}</p>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:420px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.themeColTopic)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.themeColCount)}</th>
                </tr>
              </thead>
              <tbody>
${hedgeRows}
              </tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:14px;">
          <h2 style="margin:0;font-size:1.45rem;color:#020617;">${escapeHtml(t.listingTitle)}</h2>
          <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
            <table style="width:100%;min-width:640px;border-collapse:collapse;text-align:left;">
              <thead style="background:#f8fafc;">
                <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
                  <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.listingColName)}</th>
                  <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.listingColChars)}</th>
                </tr>
              </thead>
              <tbody>
${listingRows}
              </tbody>
            </table>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;max-width:52rem;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(line)}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(t.sourceNote)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: BUYER_FEEDBACK_PATH,
      title: buyerFeedbackSeo.en.title,
      description: buyerFeedbackSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(BUYER_FEEDBACK_PATH, t.clusterTitle)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buyerFeedbackSeo.en.title,
          url: `https://balancebiketoddler.com${BUYER_FEEDBACK_PATH}`,
          description: buyerFeedbackSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildBuyerFeedbackDatasetSchema(`https://balancebiketoddler.com${BUYER_FEEDBACK_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "What buyers say about balance bikes",
              item: `https://balancebiketoddler.com${BUYER_FEEDBACK_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

function renderAgePage(): RoutePage[] {
  const t = ageStrings.en;
  const d = AGE_DATASET;
  const cat = d.catalog;
  const cov = d.coverage;
  const vars = ageVars();
  const fill = (s: string) => fillTemplate(s, vars as Record<string, string | number>);

  const bandRows = cov.bands
    .map((band) => {
      const pct = coverageBarPct(band.fitCount, cat.withStatedAgeRange);
      return `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(band.searchLabel)} old</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#c2410c;white-space:nowrap;">${band.fitCount} / ${cat.withStatedAgeRange}</td>
              <td style="padding:10px 0;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="flex:1;min-width:120px;height:6px;border-radius:9999px;background:#f1f5f9;overflow:hidden;">
                    <div style="height:100%;border-radius:9999px;background:#fb923c;width:${pct}%;"></div>
                  </div>
                  <span style="font-size:0.72rem;font-weight:700;color:#64748b;white-space:nowrap;">${pct}%</span>
                </div>
              </td>
            </tr>`;
    })
    .join("");

  const bandTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:520px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colAge)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colFit)}</th>
            <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.colShare)}</th>
          </tr>
        </thead>
        <tbody>${bandRows}</tbody>
      </table>
    </div>`;

  const fitTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:840px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colModel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colSpan)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colFitUntil)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWeight)}</th>
            <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.colPrice)}</th>
          </tr>
        </thead>
        <tbody>
          ${bikesAt(24)
            .map(
              (b) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;"><a href="${escapeHtml(b.productUrl)}" style="color:#c2410c;text-decoration:none;">${escapeHtml(b.brand)}</a></td>
              <td style="padding:10px 12px 10px 0;font-size:0.78rem;color:#475569;max-width:280px;">${escapeHtml(b.name.replace(/^[^,]+,\s*/, "").slice(0, 72))}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(ageSpanLabel(b.ageMinMonths, b.ageMaxMonths))}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.remainingMonths > 0 ? `${b.remainingMonths} ${escapeHtml(t.monthsLeft)}` : escapeHtml(t.alreadyPast)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.wheelInches == null ? "&mdash;" : `${b.wheelInches}&quot;`}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.weightLbs == null ? "&mdash;" : `${b.weightLbs} lb`}</td>
              <td style="padding:10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${b.priceUsd == null ? "&mdash;" : `$${b.priceUsd.toFixed(2)}`}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const quoteList = `
    <div style="border:1px solid #e2e8f0;border-radius:16px;background:#fff;overflow:hidden;">
      ${d.bikes
        .map(
          (b) => `
        <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:16px;padding:12px 16px;border-bottom:1px solid #f1f5f9;">
          <strong style="font-size:0.82rem;color:#0f172a;min-width:7rem;">${escapeHtml(b.brand)}</strong>
          <span style="font-size:0.82rem;color:#334155;min-width:7rem;white-space:nowrap;">${escapeHtml(ageSpanLabel(b.ageMinMonths, b.ageMaxMonths))}</span>
          <span style="font-size:0.8rem;color:#64748b;font-style:italic;flex:1;min-width:16rem;">&ldquo;${escapeHtml(b.quotedAgeRange ?? "")}&rdquo;</span>
        </div>`,
        )
        .join("")}
      <p style="margin:0;padding:10px 16px;font-size:0.72rem;color:#94a3b8;">${escapeHtml(t.quoteSourceLabel)}</p>
    </div>`;

  const unplacedBlock = d.unplaced.length
    ? `
        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(fill(t.unplacedTitle))}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.unplacedLead))}</p>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
            ${d.unplaced
              .map(
                (b) =>
                  `<li style="margin-bottom:8px;"><strong>${escapeHtml(b.brand)}</strong> &mdash; ${escapeHtml(b.name.slice(0, 96))}<div style="font-size:0.78rem;color:#64748b;">${escapeHtml(t.unplacedWhy)}</div></li>`,
              )
              .join("")}
          </ul>
        </section>`
    : "";

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(fill(t.heroTitle))}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fill(t.heroLead))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)}</span>
            <span>${escapeHtml(d.source.retrievedAt)}</span>
            <span>${cat.balanceBikesListed} balance bikes &middot; ${cat.withStatedAgeRange} publish an age range</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.bandTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.bandLead))}</p>
          ${bandTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.1rem;font-weight:800;color:#0f172a;margin:0;">${escapeHtml(t.dropTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.dropLead))}</p>
          <div style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
            <p style="font-size:0.9rem;color:#1f2937;line-height:1.75;margin:0;">${escapeHtml(fill(t.dropBody))}</p>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.fitTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.fitLead)}</p>
          ${fitTable}
          <p style="font-size:0.72rem;color:#64748b;margin:0;">${escapeHtml(t.oneLine)} ${bikesAt(24).length} ${escapeHtml(bandAt(24).searchLabel)} &middot; ${escapeHtml(t.colSpan)}: ${escapeHtml(ageSpanLabel(cov.minStatedMonths, cov.maxStatedMonths))}.</p>
        </section>
        ${unplacedBlock}

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.quoteTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.quoteLead)}</p>
          ${quoteList}
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.caveatTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.caveatLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
            ${t.caveatBody
              .map((line) => `<p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0 0 10px;">${escapeHtml(fill(line))}</p>`)
              .join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;max-width:48rem;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fill(line))}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)} &middot; ${escapeHtml(d.source.exportFile)} &middot; ${escapeHtml(d.source.retrievedAt)} &middot; ${escapeHtml(d.source.note)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: AGE_PATH,
      title: ageSeo.en.title,
      description: ageSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(AGE_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: ageSeo.en.title,
          url: `https://balancebiketoddler.com${AGE_PATH}`,
          description: ageSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildAgeDatasetSchema(`https://balancebiketoddler.com${AGE_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Balance bike by age",
              item: `https://balancebiketoddler.com${AGE_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/**
 * Kids bike by age (Plan-B Asset 7, kids-bikes mirror of renderAgePage).
 * Age is the largest intent cluster on the property; the kids-bikes coverage
 * shape is genuinely different from balance bikes (rises to a plateau instead
 * of falling off a cliff), so it cannot reuse the balance-bike page.
 */
function renderKidsAgePage(): RoutePage[] {
  const t = kidsAgeStrings.en;
  const d = KIDS_AGE_DATASET;
  const cat = d.catalog;
  const cov = d.coverage;
  const vars = kidsAgeVars();
  const fill = (s: string) => fillTemplate(s, vars as Record<string, string | number>);

  const bandRows = cov.bands
    .map((band) => {
      const pct = coverageBarPct(band.fitCount, cat.withStatedAgeRange);
      return `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(band.searchLabel)} old</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#c2410c;white-space:nowrap;">${band.fitCount} / ${cat.withStatedAgeRange}</td>
              <td style="padding:10px 0;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="flex:1;min-width:120px;height:6px;border-radius:9999px;background:#f1f5f9;overflow:hidden;">
                    <div style="height:100%;border-radius:9999px;background:#fb923c;width:${pct}%;"></div>
                  </div>
                  <span style="font-size:0.72rem;font-weight:700;color:#64748b;white-space:nowrap;">${pct}%</span>
                </div>
              </td>
            </tr>`;
    })
    .join("");

  const bandTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:520px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colAge)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colFit)}</th>
            <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.colShare)}</th>
          </tr>
        </thead>
        <tbody>${bandRows}</tbody>
      </table>
    </div>`;

  const fitTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:840px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colModel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colSpan)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colFitUntil)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWheel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colWeight)}</th>
            <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.colPrice)}</th>
          </tr>
        </thead>
        <tbody>
          ${kidsBikesAt(72)
            .map(
              (b) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;"><a href="${escapeHtml(b.productUrl)}" style="color:#c2410c;text-decoration:none;">${escapeHtml(b.brand)}</a></td>
              <td style="padding:10px 12px 10px 0;font-size:0.78rem;color:#475569;max-width:280px;">${escapeHtml(b.name.replace(/^[^,]+,\s*/, "").slice(0, 72))}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(kidsAgeSpanLabel(b.ageMinMonths, b.ageMaxMonths))}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.remainingMonths > 0 ? `${b.remainingMonths} ${escapeHtml(t.monthsLeft)}` : escapeHtml(t.alreadyPast)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.wheelInches == null ? "&mdash;" : `${b.wheelInches}&quot;`}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.weightLbs == null ? "&mdash;" : `${b.weightLbs} lb`}</td>
              <td style="padding:10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${b.priceUsd == null ? "&mdash;" : `$${b.priceUsd.toFixed(2)}`}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const quoteList = `
    <div style="border:1px solid #e2e8f0;border-radius:16px;background:#fff;overflow:hidden;">
      ${d.bikes
        .map(
          (b) => `
        <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:16px;padding:12px 16px;border-bottom:1px solid #f1f5f9;">
          <strong style="font-size:0.82rem;color:#0f172a;min-width:7rem;">${escapeHtml(b.brand)}</strong>
          <span style="font-size:0.82rem;color:#334155;min-width:7rem;white-space:nowrap;">${escapeHtml(kidsAgeSpanLabel(b.ageMinMonths, b.ageMaxMonths))}</span>
          <span style="font-size:0.8rem;color:#64748b;font-style:italic;flex:1;min-width:16rem;">&ldquo;${escapeHtml(b.quotedAgeRange ?? "")}&rdquo;</span>
        </div>`,
        )
        .join("")}
      <p style="margin:0;padding:10px 16px;font-size:0.72rem;color:#94a3b8;">${escapeHtml(t.quoteSourceLabel)}</p>
    </div>`;

  const unplacedBlock = d.unplaced.length
    ? `
        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(fill(t.unplacedTitle))}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.unplacedLead))}</p>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#334155;line-height:1.7;">
            ${d.unplaced
              .map(
                (b) =>
                  `<li style="margin-bottom:8px;"><strong>${escapeHtml(b.brand)}</strong> &mdash; ${escapeHtml(b.name.slice(0, 96))}<div style="font-size:0.78rem;color:#64748b;">${escapeHtml(t.unplacedWhy)}</div></li>`,
              )
              .join("")}
          </ul>
        </section>`
    : "";

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(fill(t.heroTitle))}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fill(t.heroLead))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)}</span>
            <span>${escapeHtml(d.source.retrievedAt)}</span>
            <span>${cat.kidsBikesListed} kids bikes &middot; ${cat.withStatedAgeRange} publish an age range</span>
          </div>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.heroNote)}</p>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.bandTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.bandLead))}</p>
          ${bandTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.1rem;font-weight:800;color:#0f172a;margin:0;">${escapeHtml(t.plateauTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.plateauLead))}</p>
          <div style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
            <p style="font-size:0.9rem;color:#1f2937;line-height:1.75;margin:0;">${escapeHtml(fill(t.plateauBody))}</p>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.fitTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.fitLead)}</p>
          ${fitTable}
          <p style="font-size:0.72rem;color:#64748b;margin:0;">${escapeHtml(t.oneLine)} ${kidsBikesAt(72).length} ${escapeHtml(kidsBandAt(72).searchLabel)} &middot; ${escapeHtml(t.colSpan)}: ${escapeHtml(kidsAgeSpanLabel(cov.minStatedMonths, cov.maxStatedMonths))}.</p>
        </section>
        ${unplacedBlock}

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.quoteTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.quoteLead)}</p>
          ${quoteList}
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.caveatTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.caveatLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
            ${t.caveatBody
              .map((line) => `<p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0 0 10px;">${escapeHtml(fill(line))}</p>`)
              .join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;max-width:48rem;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fill(line))}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)} &middot; ${escapeHtml(d.source.exportFile)} &middot; ${escapeHtml(d.source.retrievedAt)} &middot; ${escapeHtml(d.source.note)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_AGE_PATH,
      title: kidsAgeSeo.en.title,
      description: kidsAgeSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_AGE_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsAgeSeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_AGE_PATH}`,
          description: kidsAgeSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsAgeDatasetSchema(`https://balancebiketoddler.com${KIDS_AGE_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Kids bike by age",
              item: `https://balancebiketoddler.com${KIDS_AGE_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

function renderKidsBikePricePage(): RoutePage[] {
  const t = kidsPriceStrings.en;
  const d = KIDS_PRICE_DATASET;
  const cat = d.catalog;
  const price = d.price;
  const vars = kidsPriceVars();
  const fill = (s: string) => fillTemplate(s, vars as Record<string, string | number>);
  // The copy's "middle of the market" is the modal band — bands[1], not the
  // second-to-last band — so this note matches the hydrated component exactly.
  const midBand = price.bands[1];
  const topBand = price.bands[price.bands.length - 1];

  const bandRows = price.bands
    .map((band) => {
      const pct = coverageBarPct(band.count, cat.withPrice);
      return `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(band.label)}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:800;color:#c2410c;white-space:nowrap;">${band.count} / ${cat.withPrice}</td>
              <td style="padding:10px 0;">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="flex:1;min-width:120px;height:6px;border-radius:9999px;background:#f1f5f9;overflow:hidden;">
                    <div style="height:100%;border-radius:9999px;background:#fb923c;width:${pct}%;"></div>
                  </div>
                  <span style="font-size:0.72rem;font-weight:700;color:#64748b;white-space:nowrap;">${pct}%</span>
                </div>
              </td>
              <td style="padding:10px 12px 10px 0;font-size:0.78rem;color:#475569;white-space:nowrap;">${band.medianWeightLb == null ? "&mdash;" : `${band.medianWeightLb} lb`}</td>
              <td style="padding:10px 0;font-size:0.78rem;color:#475569;white-space:nowrap;">${band.wheelSizes.length ? band.wheelSizes.map((w) => `${w}&quot;`).join(", ") : "&mdash;"}</td>
            </tr>`;
    })
    .join("");

  const bandTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:680px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBand)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colCount)}</th>
            <th style="padding:12px 0;font-weight:800;">${escapeHtml(t.colShare)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colWeight)}</th>
            <th style="padding:12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colWheel)}</th>
          </tr>
        </thead>
        <tbody>${bandRows}</tbody>
      </table>
    </div>`;

  const priceTable = `
    <div style="overflow-x:auto;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
      <table style="width:100%;min-width:760px;border-collapse:collapse;text-align:left;">
        <thead style="background:#f8fafc;">
          <tr style="font-size:0.6rem;text-transform:uppercase;letter-spacing:0.14em;color:#64748b;">
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colBrand)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;">${escapeHtml(t.colModel)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colPrice)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colWheelCol)}</th>
            <th style="padding:12px 12px 12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colWeightCol)}</th>
            <th style="padding:12px 0;font-weight:800;white-space:nowrap;">${escapeHtml(t.colAge)}</th>
          </tr>
        </thead>
        <tbody>
          ${d.bikes
            .map(
              (b) => `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;"><a href="${escapeHtml(b.productUrl)}" style="color:#c2410c;text-decoration:none;">${escapeHtml(b.brand)}</a></td>
              <td style="padding:10px 12px 10px 0;font-size:0.78rem;color:#475569;max-width:280px;">${escapeHtml(b.name.replace(/^[^,]+,\s*/, "").slice(0, 72))}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;font-weight:700;color:#0f172a;white-space:nowrap;">${b.priceUsd == null ? "&mdash;" : `$${b.priceUsd.toFixed(2)}`}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.wheelInches == null ? "&mdash;" : `${b.wheelInches}&quot;`}</td>
              <td style="padding:10px 12px 10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${b.weightLbs == null ? "&mdash;" : `${b.weightLbs} lb`}</td>
              <td style="padding:10px 0;font-size:0.82rem;color:#334155;white-space:nowrap;">${escapeHtml(b.quotedAgeRange ?? kidsPriceAgeSpanLabel(b.ageMinMonths, b.ageMaxMonths))}</td>
            </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const body = `
    <article style="max-width:64rem;margin:0 auto;padding:32px 24px 56px;text-align:left;">
      <div style="display:flex;flex-direction:column;gap:40px;">
        <header style="display:flex;flex-direction:column;gap:20px;border-bottom:1px solid #e2e8f0;padding-bottom:32px;">
          <div style="display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:1px solid #fed7aa;background:#fff7ed;padding:4px 12px;border-radius:9999px;font-size:0.6rem;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#ea580c;">${escapeHtml(t.eyebrow)}</div>
          <h1 style="font-size:2rem;font-weight:900;color:#0f172a;line-height:1.15;margin:0;max-width:48rem;">${escapeHtml(fill(t.heroTitle))}</h1>
          <p style="font-size:1.05rem;color:#475569;line-height:1.7;margin:0;max-width:48rem;font-weight:500;">${escapeHtml(fill(t.heroLead))}</p>
          <div style="display:flex;flex-wrap:wrap;gap:24px 48px;border:1px solid #e2e8f0;background:#f8fafc;border-radius:16px;padding:12px 16px;font-size:0.75rem;color:#475569;">
            <span>${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)}</span>
            <span>${cat.kidsBikesListed} kids bikes &middot; ${cat.withPrice} publish a price</span>
            <span>${escapeHtml(fill(t.heroNote))}</span>
          </div>
        </header>

        <section style="display:flex;flex-direction:column;gap:16px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.bandTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(fill(t.bandLead))}</p>
          ${bandTable}
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:1.1rem;font-weight:800;color:#0f172a;margin:0;">${escapeHtml(t.readingTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.readingLead)}</p>
          <div style="border:1px solid #fed7aa;background:#fff7ed;border-radius:16px;padding:20px;">
            <p style="font-size:0.9rem;color:#1f2937;line-height:1.75;margin:0;">${escapeHtml(fill(t.readingBody))}</p>
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:16px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.fitTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.fitLead)}</p>
          ${priceTable}
          <p style="font-size:0.72rem;color:#64748b;margin:0;">${escapeHtml(fill(t.tableNote))} ${midBand.count} ${escapeHtml(midBand.label)} &middot; ${escapeHtml(topBand.label)}: ${topBand.count}.</p>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.caveatTitle)}</h2>
          <p style="font-size:0.85rem;color:#64748b;line-height:1.7;margin:0;max-width:48rem;">${escapeHtml(t.caveatLead)}</p>
          <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:16px;padding:20px;">
            ${t.caveatBody
              .map((line) => `<p style="font-size:0.85rem;color:#334155;line-height:1.7;margin:0 0 10px;">${escapeHtml(fill(line))}</p>`)
              .join("")}
          </div>
        </section>

        <section style="display:flex;flex-direction:column;gap:12px;border-top:1px solid #e2e8f0;padding-top:32px;">
          <h2 style="font-size:0.7rem;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#ea580c;margin:0;">${escapeHtml(t.methodTitle)}</h2>
          <ul style="margin:0;padding-left:20px;font-size:0.85rem;color:#475569;line-height:1.7;max-width:48rem;">
            ${t.methodBody.map((line) => `<li style="margin-bottom:6px;">${escapeHtml(fill(line))}</li>`).join("")}
          </ul>
        </section>

        <footer style="border-top:1px solid #e2e8f0;padding-top:24px;font-size:0.7rem;color:#94a3b8;line-height:1.6;">
          ${escapeHtml(t.sourceLabel)}: ${escapeHtml(d.source.name)} &middot; ${escapeHtml(d.source.exportFile)} &middot; ${escapeHtml(d.source.retrievedAt)} &middot; ${escapeHtml(d.source.note)}
        </footer>
      </div>
    </article>
  `;

  return [
    {
      route: KIDS_PRICE_PATH,
      title: kidsPriceSeo.en.title,
      description: kidsPriceSeo.en.description,
      skipTitleH1: true,
      body: `${body}${clusterNavHtml(KIDS_PRICE_PATH)}`,
      ogType: "website" as const,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: kidsPriceSeo.en.title,
          url: `https://balancebiketoddler.com${KIDS_PRICE_PATH}`,
          description: kidsPriceSeo.en.description,
          inLanguage: "en",
          isPartOf: { "@type": "WebSite", name: "BalanceBikeToddler", url: "https://balancebiketoddler.com/" },
        },
        buildKidsPriceDatasetSchema(`https://balancebiketoddler.com${KIDS_PRICE_PATH}`),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://balancebiketoddler.com/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Kids bike price",
              item: `https://balancebiketoddler.com${KIDS_PRICE_PATH}`,
            },
          ],
        },
      ],
    },
  ];
}

/* ------------------------------------------------------------------ *
 * CMS-driven product category + detail pages (P0-1)
 *
 * Before this block, only the /products hub was prerendered: every
 * /products/<category> and /products/<category>/<id> URL fell through the
 * `/* /index.html 200` SPA catch-all and served the homepage HTML with the
 * homepage canonical — making all 197 product pages invisible to Google.
 *
 * URL canonical families (must stay in lockstep with three places:
 *  - the SPA: src/lib/productCategoryPaths.ts (single source of truth)
 *  - the Worker sitemap: deriveProductDetailPath + PRODUCT_CATEGORY_SLUGS
 *  - this prerender:
 *     category  -> /products/<slug>/        (kebab-case, trailing slash,
 *                                            directory index.html)
 *     detail    -> /products/<kebabDetailDir>/<product.id>
 *               (matches the SPA's own navigateToPath URLs and the
 *                product_detail self-canonical branch)
 *     legacy underscore/id-form URLs 301 to the kebab family via the
 *     generated _redirects block.
 * ------------------------------------------------------------------ */

type CmsProductFull = CmsProductLite & {
  en?: {
    name?: string;
    cardTitle?: string;
    cardSummary?: string;
    description?: string;
    editorVerdict?: string;
    features?: string[];
    pros?: string[];
    cons?: string[];
    specsText?: string;
    customersSay?: string;
    brandText?: string;
  };
  price?: number | string;
  rating?: { value?: number } | number;
  reviewCount?: number;
  categoryId?: string;
  galleryUrls?: string[];
  updatedAt?: string;
  Product_Display_Fields?: Record<string, { value?: string } | undefined>;
  /** Seller-declared attributes; `Color` is the field that separates two
   *  listings of one model ("White" vs "Mint Green"). */
  Category_Attributes?: Record<string, string | undefined>;
  /** Raw spec block. FAQ generation reads it as a fallback: `weightLimit` is a
   *  seat count on 38 stroller/wagon listings, and `recommendedAge` is absent
   *  for 90 listings, 71 of which are recoverable from these sub-tables. */
  Product_Specifications?: {
    Measurements?: Record<string, unknown>;
    Features_Specs?: Record<string, unknown>;
    Item_Details?: Record<string, unknown>;
    User_Guide?: Record<string, unknown>;
    [group: string]: Record<string, unknown> | undefined;
  };
};

/** Mirrors PRODUCT_ROUTE_ALIASES in App.tsx. */
const PRERENDER_PRODUCT_ROUTE_ALIASES: Record<string, string> = {
  scooters: "kids_scooters",
  scooter: "kids_scooters",
  "kids-scooters": "kids_scooters",
  "kids-bikes": "kids_bikes",
  "balance-bikes": "balance_bike",
  balance: "balance_bike",
  "balance bike": "balance_bike",
  bicycle: "kids_bikes",
  tricycle: "kids_tricycles",
  electric_car: "electric_vehicles",
  safety_seat: "car_seat",
  strollers: "stroller",
  jogger_stroller: "stroller",
  jogging_stroller: "stroller",
  jogger: "stroller",
  jogging: "stroller",
  others: "other",
};

/** Mirrors PRIMARY_PRODUCT_CATEGORY_IDS in App.tsx. */
const PRERENDER_PRIMARY_PRODUCT_CATEGORY_IDS = new Set([
  "stroller",
  "balance_bike",
  "kids_bikes",
  "kids_scooters",
  "electric_vehicles",
  "car_seat",
]);

/**
 * Listings whose published review count failed credibleReviewCount() during
 * this run. Reported at the end of the build so the source data can be fixed
 * at origin instead of being silently dropped forever.
 */
const suppressedReviewCounts: string[] = [];

/** Mirrors inferMisclassifiedCategoryId in App.tsx. */
function prerenderInferStrollerCategory(product: CmsProductFull, normalizedCategoryId: string): string {
  if (normalizedCategoryId !== "stroller") return normalizedCategoryId;
  // Authoritative taxonomy signal: these CMS rows are explicitly pull-along
  // wagons in the id namespace even though their name/categoryId say
  // "stroller" (e.g. "Stroller Wagon for Kids"). Route by id prefix BEFORE any
  // name-based signal so the stroller word in the name can't trap them in the
  // strollers bucket. Their physical home is /products/kids-tricycles/ (via the
  // id-prefix fallback in productDetailUrlSlug).
  const idPrefix = String(product.id || "").split("-")[0].toLowerCase();
  if (idPrefix === "kids_pull_along_wagons") return "other";
  const text = [
    product.name,
    (product as Record<string, unknown>).title,
    product.category,
    product.id,
    product.en?.description,
  ]
    .map((item) => String(item || "").toLowerCase())
    .join(" ");

  const hasStrollerSignal = /(stroller|pram|pushchair|buggy|jogger|jogging|travel\s+system|umbrella\s+stroller|double\s+stroller|twin\s+stroller|推车|婴儿车|慢跑推车|双人推车)/i.test(text);
  const hasCarSeatSignal = /(\bcar\s*seat\b|\bbooster\s*seat\b|\bconvertible\s*car\s*seat\b|\binfant\s*car\s*seat\b|安全座椅|提篮座椅)/i.test(text);
  const hasHighChairSignal = /(\bhigh\s*chair\b|feeding\s*chair|餐椅)/i.test(text);
  const hasPlayardSignal = /(\bplayard\b|\bplay\s*yard\b|\bpack\s*(n|and)\s*play\b|围栏床|游戏床)/i.test(text);
  const hasCarrierSignal = /(\bbaby\s*carrier\b|carrier\s*wrap|hip\s*seat\s*carrier|\bsling\b|背带)/i.test(text);
  const hasNurserySignal = /(\bmattress\b|\bcrib\b|\bbassinet\b|\bbaby\s*swing\b|\bswings\s*for\s*infants\b|\brocker\b|\bbouncer\b|\bsoother\b|\bplaypen\b|\bdiaper\b|\bbottle\s*warmer\b|\bbreast\s*pump\b|\bnursery\b|床垫|婴儿床|摇椅|秋千|安抚椅|尿布|奶瓶加热)/i.test(text);
  const hasWagonSignal = /(wagon|wagons|pull\s*along|ride[-\s]*on|\bpush\s*car\b|拖车|拉车|推行车|扭扭车|wiggle\s*car)/i.test(text);

  if (hasCarSeatSignal && !hasStrollerSignal) return "car_seat";
  if (hasHighChairSignal && !hasStrollerSignal) return "high_chair";
  if (hasPlayardSignal && !hasStrollerSignal) return "playard";
  if (hasCarrierSignal && !hasStrollerSignal) return "baby_carrier";
  if (hasNurserySignal && !hasStrollerSignal) return "playard";
  if (hasWagonSignal && !hasStrollerSignal) return "other";
  return normalizedCategoryId;
}

/** Mirrors resolveProductCategoryId in App.tsx. */
function resolveProductCategoryIdFull(product: CmsProductFull): string {
  const raw = String(product.categoryId || product.category || "").trim().toLowerCase();
  const normalized = PRERENDER_PRODUCT_ROUTE_ALIASES[raw] || raw;
  
  // Id prefix is the authoritative taxonomy signal — it overrides a miscategorized
  // categoryId field. This catches CMS data errors like balance_bike-* products
  // that were manually assigned categoryId "kids_tricycles".
  const idPrefix = String(product.id || "").split("-")[0].toLowerCase();
  const prefixCategory = PRERENDER_PRODUCT_ROUTE_ALIASES[idPrefix] || idPrefix;
  if (prefixCategory && prefixCategory !== normalized && normalized !== "stroller") {
    return PRERENDER_PRIMARY_PRODUCT_CATEGORY_IDS.has(prefixCategory) ? prefixCategory : "other";
  }
  
  const inferred = prerenderInferStrollerCategory(product, normalized);
  return PRERENDER_PRIMARY_PRODUCT_CATEGORY_IDS.has(inferred) ? inferred : "other";
}

/**
 * Checks if a product's id prefix agrees with its categoryId.
 * Returns false for obvious miscategorizations like electric_vehicles-* with categoryId "kids_bikes".
 * Used to filter product candidate lists for related-products matching.
 */
function hasConsistentProductCategory(product: CmsProductLite | CmsProductFull): boolean {
  const id = String(product.id || "");
  // CmsProductLite may not have categoryId, so use category as fallback
  const categoryId = String((product as CmsProductFull).categoryId || product.category || "");
  const idPrefix = id.split("-")[0].toLowerCase();
  
  // Map id prefixes to their expected category ids
  const prefixToCategory: Record<string, string[]> = {
    "balance_bike": ["balance_bike"],
    "kids_bikes": ["kids_bikes"],
    "kids_scooters": ["kids_scooters", "scooters"],
    "electric_vehicles": ["electric_vehicles", "electric_car"],
    "stroller": ["stroller"],
    "car_seat": ["car_seat"],
    "kids_tricycles": ["kids_tricycles"],
    "kids_push_ride_ons": ["kids_push_ride_ons"],
    "kids_pull_along_wagons": ["kids_pull_along_wagons"],
    "playard": ["playard"],
  };
  
  const expectedCategories = prefixToCategory[idPrefix];
  if (!expectedCategories) return true; // Unknown prefix, assume OK
  
  return expectedCategories.includes(categoryId);
}

type ProductCategoryMeta = {
  categoryId: string;
  slug: string;
  label: string;
  title: string;
  description: string;
};

/**
 * Canonical slug-form category pages. Slugs are kebab-case (P0-2) and mirror
 * PRODUCT_CATEGORY_URL_SLUGS in src/lib/productCategoryPaths.ts: /products/
 * balance-bikes/ etc. The kids-tricycles hub re-homes the legacy "other"
 * bucket (tricycles + push ride-ons + wagons).
 *
 * Title/description come from CATEGORY_TDK_MAP (src/lib/pageKeywords.ts) — the
 * same single source the hydrated SPA reads at src/App.tsx — so the two
 * renderers cannot drift apart again. categoryId stays prerender-internal
 * (detail-page grouping + productCategoryHref); only the slug is public.
 */
const PRODUCT_CATEGORY_PAGES: ProductCategoryMeta[] = [
  {
    categoryId: "stroller",
    slug: "strollers",
    label: "Strollers",
    title: CATEGORY_TDK_MAP.stroller.en.title,
    description: CATEGORY_TDK_MAP.stroller.en.description,
  },
  {
    categoryId: "balance_bike",
    slug: "balance-bikes",
    label: "Balance Bikes",
    title: CATEGORY_TDK_MAP.balance_bike.en.title,
    description: CATEGORY_TDK_MAP.balance_bike.en.description,
  },
  {
    categoryId: "kids_bikes",
    slug: "kids-bikes",
    label: "Kids Bikes",
    title: CATEGORY_TDK_MAP.kids_bikes.en.title,
    description: CATEGORY_TDK_MAP.kids_bikes.en.description,
  },
  {
    categoryId: "kids_scooters",
    slug: "kids-scooters",
    label: "Kids Scooters",
    title: CATEGORY_TDK_MAP.kids_scooters.en.title,
    description: CATEGORY_TDK_MAP.kids_scooters.en.description,
  },
  {
    categoryId: "electric_vehicles",
    slug: "electric-cars",
    label: "Kids Electric Cars",
    title: CATEGORY_TDK_MAP.electric_vehicles.en.title,
    description: CATEGORY_TDK_MAP.electric_vehicles.en.description,
  },
  {
    categoryId: "car_seat",
    slug: "safety-seats",
    label: "Car Seats",
    title: CATEGORY_TDK_MAP.car_seat.en.title,
    description: CATEGORY_TDK_MAP.car_seat.en.description,
  },
  {
    // New physical directories (P0-2): split the legacy "other" bucket into
    // three distinct hubs so the URL matches what the page actually lists.
    categoryId: "kids_push_ride_ons",
    slug: "kids-ride-ons",
    label: "Kids Ride-On Toys",
    title: CATEGORY_TDK_MAP.kids_push_ride_ons?.en.title || "Kids Ride-On Toys",
    description: CATEGORY_TDK_MAP.kids_push_ride_ons?.en.description || "Push cars, wiggle cars and foot-to-floor ride-on toys for toddlers.",
  },
  {
    categoryId: "kids_pull_along_wagons",
    slug: "kids-wagons",
    label: "Kids Wagons",
    title: CATEGORY_TDK_MAP.kids_pull_along_wagons?.en.title || "Kids Wagons",
    description: CATEGORY_TDK_MAP.kids_pull_along_wagons?.en.description || "Classic pull wagons and stroller wagons for ages 1+.",
  },
  {
    categoryId: "playard",
    slug: "kids-playards",
    label: "Kids Playards",
    title: CATEGORY_TDK_MAP.playard?.en.title || "Kids Playards",
    description: CATEGORY_TDK_MAP.playard?.en.description || "Portable playards, pack n play and nursery centers for travel and home.",
  },
  {
    // Legacy "other" bucket re-homed (P0-2): tricycles + push ride-ons +
    // pull-along wagons live under one kebab-case ride-on directory.
    // Now split into three physical hubs; this entry remains for true tricycles.
    categoryId: "kids_tricycles",
    slug: "kids-tricycles",
    label: "Kids Tricycles",
    title: CATEGORY_TDK_MAP.kids_tricycles.en.title,
    description: CATEGORY_TDK_MAP.kids_tricycles.en.description,
  },
];

/**
 * Category tiering — the domain is balancebiketoddler.com and ~95% of the
 * search demand against it is balance-bike related (see doc/gsc-2026-10-13-analysis_zh.md),
 * while strollers alone were 78 of 179 product pages. We are not deleting those
 * catalogues; we are promoting what queries actually ask for and demoting the
 * rest to a subordinate block. Nothing is unlinked, so nothing becomes an orphan.
 */
const PRIMARY_CATEGORY_SLUGS = new Set(["balance-bikes", "kids-bikes"]);

function isPrimaryCategorySlug(slug: string): boolean {
  return PRIMARY_CATEGORY_SLUGS.has(slug);
}

export function renderCategoryHubSections<T extends { slug: string; label: string; description?: string }>(
  metas: T[],
  countFor: (slug: string) => number,
  card: (meta: T, count: number, primary: boolean) => string,
): string {
  const primary = metas.filter((m) => isPrimaryCategorySlug(m.slug));
  const secondary = metas.filter((m) => !isPrimaryCategorySlug(m.slug));
  const primaryHtml = primary.map((m) => card(m, countFor(m.slug), true)).join("");
  if (!secondary.length) return primaryHtml;
  const secondaryHtml = secondary.map((m) => card(m, countFor(m.slug), false)).join("");
  const heading =
    `<h2 style="margin:0 0 4px;font-size:0.72rem;font-weight:800;letter-spacing:0.16em;` +
    `text-transform:uppercase;color:#94a3b8;">Other ride-on categories we also cover</h2>` +
    `<p style="margin:0 0 12px;font-size:0.82rem;color:#64748b;line-height:1.6;">` +
    `Secondary to this site&rsquo;s focus. Every category remains linked from this hub.</p>`;
  return `${primaryHtml}<div style="border-top:1px solid #e2e8f0;padding-top:20px;margin-top:4px;">${heading}${secondaryHtml}</div>`;
}

const SPEC_FIELD_LABELS: Record<string, string> = {
  recommendedAge: "Recommended age",
  weightLimit: "Weight limit",
  itemWeight: "Item weight",
  frameMaterial: "Frame material",
  dimensions: "Dimensions",
  // Added to surface the size/brake long-tail that the category pages now
  // target. These keys live on Product_Display_Fields for the great majority of
  // ride-on listings (wheelSize 23/24 and brakeSystem 22/24 on the published
  // kids-bike set); products that lack them simply skip the row, so the change
  // is additive and category-agnostic rather than kids-bike-specific.
  wheelSize: "Wheel size",
  brakeSystem: "Brake system",
  // Rider-height floor is the strongest "what size bike for N-year-old" signal,
  // but it lives in Product_Specifications.Measurements (not Product_Display_Fields).
  // resolveSpecValue falls through to that source. Coverage on the published
  // kids-bike set: 18/24 have a Minimum User Height value.
  "Minimum User Height": "Minimum user height",
};

/**
 * Raw retailer key names per resolved spec key.
 *
 * Product_Display_Fields is RE-KEYED to camelCase ("itemWeight"), while
 * Product_Specifications keeps the listing's own vocabulary ("Item Weight").
 * resolveSpecValue used to fall through to a single normalized key inside
 * Measurements only, so any product whose display fields were never generated
 * printed no spec table at all — stroller-b00ht6ea2c has an EMPTY
 * Product_Display_Fields and 40 raw spec values across six sections, and its
 * page shipped with zero <tr> rows. Aliases let the table read what is already
 * on the record instead of inventing anything.
 *
 * Only keys that mean the same thing are aliased. "Material Type" -> frame
 * material is the mapping the display-field generator already chose (its
 * source path is Product_Specifications.Materials_Care.Material Type), so this
 * matches existing semantics rather than adding a new one.
 */
const SPEC_RAW_ALIASES: Record<string, string[]> = {
  recommendedAge: ["Age Range Description", "Age Range (Description)", "Recommended Age"],
  weightLimit: ["Maximum Weight Recommendation", "Weight Capacity Maximum"],
  itemWeight: ["Item Weight"],
  frameMaterial: ["Frame Material", "Frame Material Type", "Material Type"],
  dimensions: [
    "Item Dimensions L x W x H",
    "Item Dimensions D x W x H",
    "Item Dimensions",
    "Product Dimensions",
  ],
  wheelSize: ["Wheel Size", "Wheel Diameter", "Front Wheel Diameter"],
  brakeSystem: ["Brake Type", "Brake Style", "Braking Type"],
  "Minimum User Height": ["Minimum User Height", "Minimum Height Recommendation"],
};

/**
 * Every spec value, flattened, with section order preserved (first wins).
 *
 * The age derivation and the vague-label upgrade moved to
 * src/lib/productAgeRange.ts when the SPA was found to be running its own,
 * disagreeing implementation (191/196 products). Only one copy of that rule
 * exists now; this helper stays because the brand and spec resolvers use it.
 */
function flatSpecValues(product: CmsProductFull): Record<string, string> {
  const specs = (product as unknown as {
    Product_Specifications?: Record<string, Record<string, unknown>>;
  }).Product_Specifications || {};
  const out: Record<string, string> = {};
  for (const section of Object.values(specs)) {
    if (!section || typeof section !== "object") continue;
    for (const [key, value] of Object.entries(section)) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (trimmed && !out[key]) out[key] = trimmed;
    }
  }
  return out;
}

/**
 * The brand as the listing states it, not the first word of it.
 *
 * 54 of 196 records store a truncated brand ("Radio" for Radio Flyer, "Little"
 * for Little Tikes, "Best" for Best Choice Products, "First" for First Ride On,
 * "Baby" for Baby Trend). It is wrong in the record itself — `brand`,
 * en.brandText and zh.brandText all carry the clipped value — so a reader-side
 * fix has to decide when to overrule it.
 *
 * The rule itself lives in src/lib/productBrand.ts so the SPA applies the same
 * one. It previously existed only here, which is how the static HTML and the
 * hydrated page could disagree about a product's own brand.
 */
function productBrandName(product: CmsProductFull): string {
  return resolveProductBrand(
    product as Parameters<typeof resolveProductBrand>[0],
    pickText(product.en?.brandText, product.brand),
  );
}

/**
 * Reads a spec value from the places ride-on listings store it.
 * Product_Display_Fields is primary (it backs the other rows); some attributes
 * only exist on Category_Attributes, and the rest sit under the listing's own
 * key names inside Product_Specifications. Falling through keeps the table
 * additive: a product missing the key in every source simply skips the row.
 */
function resolveSpecValue(product: CmsProductFull, key: string): string {
  const display = product.Product_Display_Fields || {};
  const fromDisplay = String(
    (display as Record<string, { value?: string } | undefined>)[key]?.value || "",
  ).trim();
  if (fromDisplay) return fromDisplay;

  const cat = product.Category_Attributes || {};
  const fromCat = String((cat as Record<string, string | undefined>)[key] || "").trim();
  if (fromCat) return fromCat;

  const specs = (product as unknown as {
    Product_Specifications?: Record<string, Record<string, unknown>>;
  }).Product_Specifications || {};
  const fromMeasurements = String(
    (specs["Measurements"] as Record<string, unknown> | undefined)?.[key] || "",
  ).trim();
  if (fromMeasurements) return fromMeasurements;

  const flat = flatSpecValues(product);
  for (const alias of SPEC_RAW_ALIASES[key] || []) {
    const value = flat[alias];
    if (value) return value;
  }
  return "";
}

function productDisplayTitle(product: CmsProductFull): string {
  const name = pickText(product.en?.name, product.name);
  return shortenCardTitle(name, 80) || name || String(product.id || "");
}

function productDescriptionParagraphs(product: CmsProductFull): string[] {
  const raw = String(product.en?.description || "").trim();
  if (!raw) return [];
  return raw
    .split(/\n{2,}|\r\n{2,}/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function productRatingValue(product: CmsProductFull): number | null {
  // Shared resolver: top-level rating first, else the explicit
  // Product_Specifications.Item_Details "Rating" field (one tricycle listing
  // carries 4.7 / 1,598 only there). The same helper feeds the SPA product
  // schema and the visible chip, so all three quote one number.
  return resolveProductRatingValue(product);
}

function productReviewCountValue(product: CmsProductFull): number | null {
  return credibleReviewCount(resolveProductReviewCount(product));
}

function productPriceValue(product: CmsProductFull): string | null {
  const price = product.price;
  if (price === null || price === undefined || price === "") return null;
  const num = Number(price);
  return Number.isFinite(num) && num > 0 ? num.toFixed(2) : null;
}

function productCategoryHref(categoryId: string): string | null {
  const meta = PRODUCT_CATEGORY_PAGES.find((item) => item.categoryId === categoryId);
  return meta ? `/products/${meta.slug}/` : null;
}

/** Kebab-case detail directory slug, mirroring productDetailUrlSlug (lib). */
function productDetailSlugDir(product: CmsProductFull): string {
  const resolved = resolveProductCategoryIdFull(product);
  return productDetailUrlSlug(resolved, String(product.id || ""));
}

/**
 * Compare-hub review pages (P1-2 internal linking): crawlable link from every
 * detail page in a mapped category to its prerendered comparison review.
 */
const PRODUCT_COMPARE_HUB_BY_SLUG: Record<string, string> = {
  "balance-bikes": "/reviews/compare/balance-bike-top-picks-compare",
  "kids-scooters": "/reviews/compare/kids-scooter-parent-picks-compare",
  "kids-bikes": "/reviews/compare/toddler-bike-parent-picks-compare",
  "strollers": "/reviews/compare/jogging-stroller-parent-compare",
  "electric-cars": "/reviews/compare/electric-cars-parent-compare",
  "safety-seats": "/reviews/compare/car-safety-seats-parent-compare",
  "kids-tricycles": "/reviews/compare/kids-tricycles-parent-compare",
};

function productCategoryHrefBySlug(slug: string): string {
  return `/products/${slug}/`;
}

function renderProductBreadcrumb(products: Array<{ name: string; href: string }>): string {
  // The last crumb is the page you are on, so it is not a link: a trail whose
  // last step points back at the page it sits on reads as a step that goes
  // somewhere, and search engines read the same way. It carries
  // aria-current="page" instead, which is the attribute that says "you are
  // here" to a reader who cannot see the trail.
  return breadcrumbTrail(products);
}

/**
 * Variant labels for product detail titles: product id -> human-readable
 * difference ("Phantom", "Beige", "12 Inch").
 *
 * Why this must be computed catalogue-wide and once: two detail pages collide
 * only if BOTH end up with the same <title>, so the decision needs every
 * sibling in hand. Doing it inside the per-product renderer would also make it
 * O(n^2) over the 36-char name shortening.
 *
 * The label is taken from the first word(s) at which two sibling names
 * diverge, which is where sellers put colourways and sizes. Anything that
 * could misrepresent the page (a half-scraped fragment, a marketing phrase) is
 * rejected wholesale for the whole group — no label is better than a wrong
 * label, and the caller then falls back to a model ID instead of inventing one.
 */
const VARIANT_LABEL_STOP_WORDS = new Set([
  "for", "to", "from", "kids", "child", "children", "girls", "boys",
  "baby", "toddler", "toddlers", "infant", "infants", "stroller", "bike",
  "bikes", "bicycle", "tricycle", "toy", "toys", "seat", "review", "reviews",
  "more", "plus", "new", "includes", "included", "pack", "set", "versus", "vs",
]);
const VARIANT_LABEL_MAX_CHARS = 24;
const VARIANT_LABEL_MAX_WORDS = 4;

function productTitleKeyCore(product: CmsProductFull): string {
  const name = pickText(product.en?.name, product.name, String(product.id || ""));
  return capSeoText(shortenCardTitle(name, 36) || productDisplayTitle(product), 36);
}

/** Shared acceptance rules for a variant label, whether it comes from the
 *  seller's own `Color` field or from the divergence between two names. */
function isUsableVariantLabel(value: string): boolean {
  const candidate = String(value || "").replace(/\s+/g, " ").trim();
  if (candidate.length < 2 || candidate.length > VARIANT_LABEL_MAX_CHARS) return false;
  if (!/[A-Za-z]/.test(candidate)) return false;
  if (!/^[A-Za-z0-9][A-Za-z0-9 .'&/+-]*$/.test(candidate)) return false;
  const parts = candidate.split(" ");
  if (parts.length > VARIANT_LABEL_MAX_WORDS) return false;
  for (const part of parts) {
    if (part.length < 2) return false;
    if (VARIANT_LABEL_STOP_WORDS.has(part.toLowerCase())) return false;
  }
  return true;
}

/** The part of one listing's name that differs from its siblings' names. */
function variantLabelCandidate(sourceName: string, commonWords: number): string | null {
  const words = sourceName.split(/\s+/).filter(Boolean);
  const rest = words.slice(commonWords).join(" ");
  if (!rest) return null;
  // Colourways usually sit right after a comma or in parentheses
  // ("Expedition Jogger, Dash Black", "Infant Swing ... Use (Beige)").
  let candidate = rest.split(/\s*(?:,|;|\||–|—|\s-\s)\s*/)[0]?.trim() || "";
  if (!candidate) {
    candidate = /\(([^)]{2,24})\)/.exec(rest)?.[1]?.trim() || "";
  }
  candidate = candidate
    .replace(/^[-–—:•.,]+\s*/, "")
    .replace(/[,;:.]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  return isUsableVariantLabel(candidate) ? candidate : null;
}

function buildProductVariantLabels(products: CmsProductFull[]): Map<string, string> {
  const groups = new Map<string, CmsProductFull[]>();
  for (const product of products) {
    const id = String(product.id || "").trim();
    if (!id) continue;
    const key = productTitleKeyCore(product).toLowerCase();
    const members = groups.get(key) || [];
    members.push(product);
    groups.set(key, members);
  }

  const labels = new Map<string, string>();
  for (const [, members] of groups) {
    if (members.length < 2) continue;
    const candidates = members.map((member) => variantLabelFor(member, members));
    // Partial assignment: where two listings genuinely carry no honest
    // difference, leaving BOTH on the model-ID fallback is the correct answer —
    // but where one does, labelling it beats leaving it stamped with an ASIN.
    const counts = new Map<string, number>();
    for (const candidate of candidates) {
      if (candidate) counts.set(candidate.toLowerCase(), (counts.get(candidate.toLowerCase()) || 0) + 1);
    }
    for (const [index, member] of members.entries()) {
      const candidate = candidates[index];
      if (!candidate) continue;
      if (counts.get(candidate.toLowerCase()) !== 1) continue;
      // A label that is a prefix of a sibling's candidate usually means one of
      // the two names was truncated mid-word while being collected
      // ("Whee" / "Wheels") — that difference describes our own data quality,
      // not the product.
      if (candidates.some((other, otherIndex) => otherIndex !== index && other && other.toLowerCase().startsWith(candidate.toLowerCase()))) {
        continue;
      }
      labels.set(String(member.id || "").trim(), candidate);
    }
  }
  return labels;
}

/** Best honest discriminator for one listing: declared colour first, then the
 *  point where its name diverges from its siblings'. */
function variantLabelFor(member: CmsProductFull, members: CmsProductFull[]): string | null {
  const attributes = member.Category_Attributes || {};
  const declared = String(attributes.Color ?? attributes.Colour ?? attributes["Color Name"] ?? "").trim();
  // Colour values carry bundle details after a comma
  // ("Jet, No organizer & cushion") — the colour itself is the leading phrase.
  const colorCandidates = [declared, declared.split(",")[0]?.trim() || ""];
  for (const candidate of colorCandidates) {
    if (isUsableVariantLabel(candidate)) return candidate.replace(/\s+/g, " ").trim();
  }
  const names = members.map((item) =>
    String(pickText(item.en?.name, item.name)).replace(/[®©™]/g, "").replace(/\s+/g, " ").trim(),
  );
  const tokenLists = names.map((value) => value.toLowerCase().split(" "));
  const shortest = Math.min(...tokenLists.map((tokens) => tokens.length));
  let commonWords = 0;
  while (commonWords < shortest && tokenLists.every((tokens) => tokens[commonWords] === tokenLists[0][commonWords])) {
    commonWords += 1;
  }
  const ownName = String(pickText(member.en?.name, member.name)).replace(/[®©™]/g, "").replace(/\s+/g, " ").trim();
  return variantLabelCandidate(ownName, commonWords);
}

function renderProductDetailPage(
  product: CmsProductFull,
  allProducts: CmsProductFull[],
  evaluations: CmsEvaluation[],
  variantLabels: Map<string, string>,
  amazonTag = "",
): RoutePage | null {
  const id = String(product.id || "").trim();
  if (!id) return null;
  const detailSlugDir = productDetailSlugDir(product);
  const route = `/products/${detailSlugDir}/${cmsRouteSegment(id)}`;
  const name = pickText(product.en?.name, product.name, id);
  const displayName = productDisplayTitle(product);
  const summary = pickText(product.en?.cardSummary);
  const paragraphs = productDescriptionParagraphs(product);
  const asin = String(id.split("-").pop() || id).toUpperCase();
  // SEO title ≤65 chars total (Semrush title-too-long), brand suffix included
  // by renderDocument. Amazon listing names are far too long — shorten to a
  // 36-char word boundary, then suffix. Two collision sources must both be
  // handled or two pages end up sharing a <title>/<h1>:
  //  - another product with the same truncated name
  //  - a CMS review page whose subject matches this product's shortened name
  //    (e.g. "Glerc Kids Bike Review" on both the product and its review page) —
  //    now settled by qualifying the review article (resolveDuplicateTitles),
  //    so the product keeps the natural title instead of absorbing an ASIN.
  const titleShort = capSeoText(shortenCardTitle(name, 36) || displayName, 36);
  const baseSeoTitle = `${titleShort} Review`;
  // Sibling listings of one model (colourways, size runs) used to be told
  // apart by appending the raw Amazon ASIN — "<title> Review: B0B7MFS2W4".
  // That is legible to nobody searching, and an ID code in a SERP title is a
  // fingerprint of machine-assembled pages. Prefer the difference the two
  // listings' own names actually carry ("Phantom" vs "Dash Black", "Beige" vs
  // "Black"), and only fall back to the ASIN when no human-readable difference
  // exists. buildProductVariantLabels() already rejected any label it could not
  // justify, so an empty string here means "no honest discriminator".
  const variantLabel = variantLabels.get(id) || "";
  const candidateTitle = variantLabel ? `${titleShort} Review (${variantLabel})` : baseSeoTitle;
  const publishedTitleOf = (other: CmsProductFull): string => {
    const otherId = String(other.id || "").trim();
    const otherName = pickText(other.en?.name, other.name, otherId);
    const otherShort = capSeoText(shortenCardTitle(otherName, 36) || productDisplayTitle(other), 36);
    const otherLabel = variantLabels.get(otherId) || "";
    return otherLabel ? `${otherShort} Review (${otherLabel})` : `${otherShort} Review`;
  };
  // Collision resolution is split by page type. A CMS review article that would
  // repeat a product page's title gets qualified instead (see
  // resolveDuplicateTitles), because the product page is where the specs,
  // pricing and internal links live. What remains here is product-vs-product,
  // compared case-insensitively: two titles differing only in "Mamazing" vs
  // "MAMAZING" are the same string as far as a results page is concerned.
  const candidate = candidateTitle.toLowerCase();
  const titleCollides = allProducts.some((other) => {
    const otherId = String(other.id || "").trim();
    if (!otherId || otherId === id) return false;
    const otherTitle = publishedTitleOf(other).toLowerCase();
    return otherTitle === candidate || otherTitle === `${baseSeoTitle.toLowerCase()}: ${asin.toLowerCase()}`;
  });
  const seoTitle = titleCollides ? `${titleShort} Review: ${asin}` : candidateTitle;

  const FALLBACK_DESCRIPTION =
    "Evidence-based review with safety score, specs, and age fit for this kids mobility product.";
  const descSource = pickText(summary, paragraphs[0], FALLBACK_DESCRIPTION);
  const baseDescription = capSeoText(descSource, DESCRIPTION_MAX_CHARS);
  // Two listings can carry an identical cardSummary (a template shared by two
  // unrelated strollers, or colour variants of one model). Truncation to 158
  // removes the only token that differed, so both pages would ship the same
  // meta description — a Semrush "duplicate meta description" warning. When
  // that happens, lead with the product's own shortened name so the snippets
  // stay unique and keyword-first.
  //
  // The prefix used to be `${titleShort} (model ${asin}) — `. The 2027-01-02
  // braking-template rewrite made two unrelated strollers collide (their
  // cardSummary had differed only in "braking is yes"), and the ASIN prefix
  // put an Amazon model code into both meta descriptions — which is exactly
  // what check:titles' `asin-in-description` rule forbids (an ID code in a
  // SERP snippet is a fingerprint of machine-assembled pages). The shortened
  // name already differs for that pair; where it does not (same-name colour
  // siblings, whose titles carry the variant label) the label is used instead.
  const sourceOf = (other: CmsProductFull): string =>
    pickText(pickText(other.en?.cardSummary), productDescriptionParagraphs(other)[0], FALLBACK_DESCRIPTION);
  const descCollides = allProducts.some((other) => {
    const otherId = String(other.id || "").trim();
    if (!otherId || otherId === id) return false;
    return capSeoText(sourceOf(other), DESCRIPTION_MAX_CHARS) === baseDescription;
  });
  const otherShortName = (other: CmsProductFull): string => {
    const otherId = String(other.id || "").trim();
    const otherName = pickText(other.en?.name, other.name, otherId);
    return capSeoText(shortenCardTitle(otherName, 36) || productDisplayTitle(other), 36);
  };
  const withLead = (shortName: string, source: string, suffix = ""): string => {
    const lead = `${shortName}${suffix} — `;
    return `${lead}${capSeoText(source, 158 - lead.length)}`;
  };
  let metaDescription = baseDescription;
  if (descCollides) {
    metaDescription = withLead(titleShort, descSource);
    const nameClash = allProducts.some((other) => {
      const otherId = String(other.id || "").trim();
      if (!otherId || otherId === id) return false;
      return withLead(otherShortName(other), sourceOf(other)) === metaDescription;
    });
    if (nameClash) {
      metaDescription = withLead(titleShort, descSource, ` (${variantLabel || asin})`);
    }
  }
  const image = toAbsoluteMediaUrl(product.imageUrl);
  // Product structured-data image: point at the first-party WebP derivative
  // when the generated map has a real one. The CMS imageUrl still lives on the
  // legacy store host, and Google's image crawler keeping a 203-URL dependency
  // on a domain that is scheduled for migration is exactly the brand residue
  // this audit flagged. The derivative is a static file on our own origin with
  // a stable hashed name; the dead inventory URLs (placeholder records) keep
  // the original URL so schema never advertises the placeholder.
  const imageRecord = responsiveImageFor(image);
  const schemaImage =
    imageRecord && imageRecord.fallback && !imageRecord.src.includes("placeholder")
      ? `${PUBLIC_SITE_BASE}${imageRecord.src}`
      : image;
  const editorialScore = Number(product.overallScore);
  const ratingValue = productRatingValue(product);
  const reviewCount = productReviewCountValue(product);
  // A listing whose raw reviewCount existed but failed the plausibility gate
  // is logged here; a listing whose count was derived from Item_Details goes
  // through the same gate silently (tricycle: 1,598 — credible).
  if (Number(product.reviewCount) > 0 && reviewCount == null) {
    suppressedReviewCounts.push(`${id} (${Number(product.reviewCount).toLocaleString("en-US")})`);
  }
  const price = productPriceValue(product);
  // The outbound "check price" link, when an Amazon Associates tracking id is
  // configured. The ASIN is already derived above (the product id ends with
  // it), and the store image URL spells it out as well.
  const amazonUrl = amazonAffiliateUrl(
    { id: product.id, imageUrl: product.imageUrl, source: (product as any).source },
    amazonTag,
  );
  const categoryHref = productCategoryHrefBySlug(detailSlugDir);
  const categoryLabel =
    PRODUCT_CATEGORY_PAGES.find((item) => item.slug === detailSlugDir)?.label || "All Products";
  const categoryBreadcrumbHref = categoryHref;

  const statsChips = [
    Number.isFinite(editorialScore) && editorialScore > 0
      ? `<span style="background:#fff7ed;border:1px solid #fed7aa;border-radius:999px;padding:4px 12px;font-weight:800;color:#c2410c;">Editorial score ${editorialScore.toFixed(1)}/10</span>`
      : "",
    ratingValue
      ? `<span style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:999px;padding:4px 12px;color:#334155;">★ ${ratingValue.toFixed(1)}/5${reviewCount ? ` · ${reviewCount.toLocaleString("en-US")} ratings` : ""}</span>`
      : "",
    price
      ? `<span style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:999px;padding:4px 12px;color:#334155;">Typical price $${price}</span>`
      : "",
  ].filter(Boolean);

  const summaryHtml = summary
    ? `<p style="margin: 0 0 16px; font-size: 1.06rem; font-weight: 700; color: #0f172a;">${escapeHtml(summary)}</p>`
    : "";
  const descriptionHtml = paragraphs.length
    ? `<section style="margin: 0 0 22px;">${paragraphs
        .map((part) => `<p style="margin: 0 0 12px; color: #334155;">${escapeHtml(part)}</p>`)
        .join("")}</section>`
    : "";

  // ENGLISH FEATURES, CJK-FILTERED. A handful of records were written with
  // Chinese feature labels in the English record ("可折叠设计", "五点式安全带") —
  // a data-entry artefact, not a translation. This renderer is the English page,
  // so a CJK-only entry is dropped here rather than printed as English content;
  // the zh record is untouched and still carries them.
  const featureList = (Array.isArray(product.en?.features) ? product.en!.features! : []).filter(
    (feature) => {
      const text = String(feature ?? "").trim();
      return text.length > 0 && !containsCjk(text);
    },
  );
  const featuresHtml = featureList.length
    ? `<section style="margin: 0 0 22px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">Key features</h2>
        <ul style="margin: 0; padding-left: 1.2rem; color: #334155;">${featureList
          .slice(0, 8)
          .map((feature) => `<li style="margin-bottom: 6px;">${escapeHtml(String(feature))}</li>`)
          .join("")}</ul>
      </section>`
    : "";

  // Pros/cons go through the listing-lead normaliser (see src/lib/visibleText.ts):
  // 306 of 591 bullets arrive with a retailer marketing tag ("FITS 4 KIDS:",
  // "【COLORFUL LIGHTING DESIGN】") and 95 more are spec fragments ("Carbon
  // Fiber"), neither of which reads as an editorial assessment.
  //
  // `en.cons` is empty on every record in the current snapshot (0/197), so
  // without a fallback the page rendered a Pros column beside a blank Cons
  // column on all 197 detail pages — a one-sided recommendation. The drawback
  // half is recovered from `customersSay` (owner feedback), which states it on
  // 100 of 186 records. See src/lib/ownerReportedCons.ts for the frames and the
  // conservatism rules; a record whose feedback reports no drawback simply gets
  // no Cons column rather than a padded one.
  const normalizedPros = normalizeListingBullets(product.en?.pros, 6);
  const pros = normalizedPros.length
    ? normalizedPros
    : (Array.isArray(product.en?.pros) ? product.en!.pros! : []).filter((item) => {
        const text = String(item ?? "").trim();
        return text.length > 0 && !containsCjk(text);
      });
  const authoredCons = normalizeListingBullets(product.en?.cons, 6);
  const cons = authoredCons.length ? authoredCons : ownerReportedCons(product, 3);
  const prosConsHtml =
    pros.length || cons.length
      ? `<section style="margin: 0 0 22px; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px;">
          ${
            pros.length
              ? `<div style="border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; background: #f0fdf4;">
                  <h2 style="margin: 0 0 8px; font-size: 1.02rem; color: #166534;">Pros</h2>
                  <ul style="margin: 0; padding-left: 1.2rem; color: #14532d;">${pros
                    .slice(0, 6)
                    .map((item) => `<li style="margin-bottom: 6px;">${escapeHtml(String(item))}</li>`)
                    .join("")}</ul>
                </div>`
              : ""
          }${
            cons.length
              ? `<div style="border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; background: #fef2f2;">
                  <h2 style="margin: 0 0 8px; font-size: 1.02rem; color: #991b1b;">Cons</h2>
                  <ul style="margin: 0; padding-left: 1.2rem; color: #7f1d1d;">${cons
                    .slice(0, 6)
                    .map((item) => `<li style="margin-bottom: 6px;">${escapeHtml(String(item))}</li>`)
                    .join("")}</ul>
                  ${
                    // Attribute the drawback when it came from owners rather than
                    // from a record the site wrote itself. The site does no
                    // hands-on testing, so an unattributed "Cons" list would imply
                    // a test bench finding — the exact claim the honesty guard
                    // exists to prevent.
                    authoredCons.length
                      ? ""
                      : `<p style="margin: 10px 0 0; font-size: 0.8rem; color: #b91c1c;">From aggregated owner feedback, not our own testing.</p>`
                  }
                </div>`
              : ""
          }
        </section>`
      : "";

  const verdict = pickText(product.en?.editorVerdict);
  const verdictHtml = verdict
    ? `<section style="margin: 0 0 22px; border-left: 4px solid #f97316; padding: 10px 16px; background: #fff7ed; border-radius: 0 12px 12px 0;">
        <h2 style="margin: 0 0 8px; font-size: 1.2rem;">Review Lab Insight</h2>
        <p style="margin: 0; color: #334155;">${escapeHtml(verdict)}</p>
      </section>`
    : "";

  const specRows = Object.entries(SPEC_FIELD_LABELS)
    .map(([key, label]) => {
      // The age row runs through the shared resolver (src/lib/productAgeRange)
      // rather than resolveSpecValue + a local upgrade rule, because the SPA
      // renders the same row and the two must not disagree: they did on 191 of
      // 196 products, and the SPA's copy printed "50+ years" on 16 strollers.
      const value = key === "recommendedAge"
        ? resolveProductAgeRange(product, "en")
        : resolveSpecValue(product, key);
      return value ? `<tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; color: #64748b;">${escapeHtml(label)}</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(value)}</td></tr>` : "";
    })
    .filter(Boolean);
  // Published-spec context paragraph (2027-01-02 audit P2, L3: 25/173 product
  // pages under 400 words). Every clause is derived from the same resolved
  // spec values shown in the Key specs table above, plus the distribution of
  // published item weights inside this product's own catalogue category. No
  // laboratory or hands-on claims, no invented compatibility statements.
  const notesParts: string[] = [];
  for (const [key, label] of [
    ["recommendedAge", "Recommended age"],
    ["itemWeight", "Item weight"],
    ["weightLimit", "Weight limit"],
    ["wheelSize", "Wheel size"],
    ["brakeSystem", "Brake system"],
    ["Minimum User Height", "Minimum user height"],
    ["frameMaterial", "Frame material"],
    ["dimensions", "Dimensions"],
  ] as const) {
    const value = key === "recommendedAge"
      ? resolveProductAgeRange(product, "en")
      : resolveSpecValue(product, key);
    if (value && value.length < 120) notesParts.push(`${label.toLowerCase()} ${value}`);
  }
  const asLb = (raw: string): number | null => {
    const m = /(?:^|[^\d])(\d+(?:\.\d+)?)\s*(kg|kilograms?|lb|lbs|pounds?)/i.exec(raw || "");
    if (!m) return null;
    const n = Number(m[1]);
    if (!Number.isFinite(n) || n <= 0 || n > 250) return null;
    return /^kg/i.test(m[2]) ? n * 2.20462 : n;
  };
  const ownWeightLb = asLb(resolveSpecValue(product, "itemWeight"));
  const categoryWeights = allProducts
    .filter((other) => String(other.category || "") === String(product.category || ""))
    .map((other) => asLb(resolveSpecValue(other, "itemWeight")))
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);
  const specNotesHtml = notesParts.length || categoryWeights.length >= 3
    ? `<section style="margin: 0 0 22px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">Published specifications and fit notes</h2>
        ${
          notesParts.length
            ? `<p style="margin: 0 0 12px; color: #334155;">The catalogue lists ${notesParts.join("; ")} for this model.</p>`
            : ""
        }
        ${
          categoryWeights.length >= 3
            ? `<p style="margin: 0 0 12px; color: #334155;">Across the ${escapeHtml(categoryLabel)} listings in this catalogue with a published item weight (${categoryWeights.length} models), values range from ${categoryWeights[0].toFixed(1)} to ${categoryWeights[categoryWeights.length - 1].toFixed(1)} lb, with a median of ${categoryWeights[Math.floor(categoryWeights.length / 2)].toFixed(1)} lb. ${
                ownWeightLb !== null
                  ? `At ${ownWeightLb.toFixed(1)} lb, this listing sits ${ownWeightLb > categoryWeights[Math.floor(categoryWeights.length / 2)] ? "above" : ownWeightLb < categoryWeights[Math.floor(categoryWeights.length / 2)] ? "below" : "at"} that median.`
                  : "This listing does not publish an item weight, so compare its listed dimensions, weight limit and brake specification instead."
              } Where a field is not published, treat it as unknown rather than assuming the feature is present, and confirm fit against the rider's measurements and the manufacturer's instructions before purchase.</p>`
            : `<p style="margin: 0 0 12px; color: #334155;">Where a specification is not published, treat it as unknown rather than assuming the feature is present, and confirm fit against the rider's measurements and the manufacturer's instructions before purchase.</p>`
        }
      </section>`
    : "";

  const specsHtml = specRows.length
    ? `<section style="margin: 0 0 22px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">Key specs</h2>
        <table style="border-collapse: collapse; font-size: 0.92rem; max-width: 560px;">${specRows.join("")}</table>
      </section>`
    : "";

  // FAQ (P1 SEO): data-driven questions mirroring the hydrated DetailedProductView
  // FAQ section, so the static HTML and rendered DOM never disagree.
  // Product_Specifications is passed so the age and weight fallbacks engage —
  // without it, 38 listings would print their seat count as a weight rating and
  // 71 more would silently lose their age question.
  const productFaqs = buildProductFaqsFromDisplayFields(
    displayName,
    product.Product_Display_Fields,
    price,
    product.Product_Specifications as
      | {
          Measurements?: Record<string, unknown>;
          Features_Specs?: Record<string, unknown>;
          Item_Details?: Record<string, unknown>;
          User_Guide?: Record<string, unknown>;
        }
      | undefined,
  );
  const faqHtml = productFaqs.length >= FAQ_MIN_QUESTIONS
    ? `<section style="margin: 0 0 22px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">Frequently asked questions</h2>
        ${productFaqs
          .map(
            (faq: ProductFaq) =>
              `<h3 style="margin: 14px 0 4px; font-size: 1.02rem; color: #0f172a;">${escapeHtml(faq.q)}</h3><p style="margin: 0; color: #334155;">${escapeHtml(faq.a)}</p>`,
          )
          .join("")}
      </section>`
    : "";

  // Related reviews: evaluations joined to this product by id.
  const relatedReviews = evaluations
    .filter((evaluation) => {
      if (evaluation.status && evaluation.status !== "published") return false;
      const ids = [String(evaluation.productId || ""), ...(evaluation.productIds || [])];
      return ids.some((value) => value.trim().toLowerCase() === id.toLowerCase());
    })
    .map((evaluation) => ({ evaluation, path: evaluationRoutePath(evaluation) }))
    .filter((item): item is { evaluation: CmsEvaluation; path: string } => Boolean(item.path))
    .slice(0, 4);
  const relatedReviewsHtml = relatedReviews.length
    ? `<section style="margin: 0 0 22px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">Related review reports</h2>
        <ul style="margin: 0; padding-left: 1.2rem; color: #334155;">${relatedReviews
          .map(
            (item) =>
              `<li style="margin-bottom: 6px;"><a href="${escapeHtml(item.path)}" style="color: #c2410c; font-weight: 700; text-decoration: none;">${escapeHtml(pickText(item.evaluation.en?.title, item.evaluation.zh?.title, item.evaluation.title))}</a></li>`,
          )
          .join("")}</ul>
      </section>`
    : "";

  // Related products: same resolved category, highest editorial score first,
  // capped at 6 — gives every detail page crawlable internal links (P1-5).
  const relatedProducts = allProducts
    .filter((candidate) => String(candidate.id || "") !== id && productDetailSlugDir(candidate) === detailSlugDir)
    .sort((a, b) => Number(b.overallScore || 0) - Number(a.overallScore || 0))
    .slice(0, 6);
  const relatedProductsHtml = relatedProducts.length
    ? `<section style="margin: 0 0 22px;">
        <h2 style="margin: 0 0 10px; font-size: 1.2rem;">More ${escapeHtml(categoryLabel.toLowerCase())} from our lab</h2>
        <ul style="margin: 0; padding-left: 1.2rem; color: #334155;">${relatedProducts
          .map(
            (candidate) =>
              `<li style="margin-bottom: 6px;"><a href="${escapeHtml(`/products/${productDetailSlugDir(candidate)}/${cmsRouteSegment(candidate.id)}`)}" style="color: #c2410c; font-weight: 700; text-decoration: none;">${escapeHtml(productDisplayTitle(candidate))}</a></li>`,
          )
          .join("")}</ul>
      </section>`
    : "";

  // The reference pages are all balance-bike specific. Pointing 78 stroller /
  // tricycle detail pages at a balance-bike size chart adds link noise to both
  // sides, so only the inventory those pages actually cover links into them.
  const referenceClusterHtml = detailSlugDir === "balance-bikes" ? clusterNavHtml("") : "";

  const backLinks = `
        <section style="padding: 16px 0 0; border-top: 1px solid #e2e8f0;">
          ${PRODUCT_COMPARE_HUB_BY_SLUG[detailSlugDir] ? `<p style="margin: 0 0 6px;"><a href="${escapeHtml(PRODUCT_COMPARE_HUB_BY_SLUG[detailSlugDir])}" style="color: #c2410c; font-weight: 700; text-decoration: none;">Cross-model compare: see this category's top picks side by side</a></p>` : ""}
          ${detailSlugDir === "balance-bikes" ? `<p style="margin: 0 0 6px;"><a href="${escapeHtml(BUYER_FEEDBACK_PATH)}" style="color: #c2410c; font-weight: 700; text-decoration: none;">What parents say about this balance bike</a></p>` : ""}
          <p style="margin: 0 0 6px;"><a href="${escapeHtml(categoryBreadcrumbHref)}" style="color: #c2410c; font-weight: 700; text-decoration: none;">Browse all ${escapeHtml(categoryLabel.toLowerCase())}</a></p>
          <p style="margin: 0;"><a href="/products" style="color: #c2410c; text-decoration: none;">All product categories</a></p>
        </section>
      `;

  const body = `
        ${renderProductBreadcrumb([
          { name: "Home", href: "/" },
          { name: "Products", href: "/products" },
          { name: categoryLabel, href: categoryBreadcrumbHref },
          { name: displayName, href: route },
        ])}
        <section style="margin: 0 0 22px; display: grid; grid-template-columns: minmax(0, 320px) 1fr; gap: 20px; align-items: start;">
          ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(displayName)}" width="800" height="800" fetchpriority="high" decoding="sync" style="width: 100%; height: auto; aspect-ratio: 1 / 1; object-fit: contain; border-radius: 14px; border: 1px solid #e2e8f0;" />` : ""}
          <div>${statsChips.length ? `<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;">${statsChips.join("")}</div>` : ""}${
            amazonUrl
              ? `<a href="${escapeHtml(amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display: inline-flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 12px; background: #f97316; color: #ffffff; font-size: 0.72rem; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; text-decoration: none;">Check price on Amazon &#8599;</a>`
              : ""
          }</div>
        </section>
        ${summaryHtml}
        ${descriptionHtml}
        ${featuresHtml}
        ${prosConsHtml}
        ${verdictHtml}
        ${specNotesHtml}
        ${specsHtml}
        ${faqHtml}
        ${relatedReviewsHtml}
        ${relatedProductsHtml}
        ${referenceClusterHtml}
        ${backLinks}
      `;

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    url: `${PUBLIC_SITE_BASE}${route}`,
    ...(schemaImage ? { image: [schemaImage] } : {}),
    ...(paragraphs.length || summary ? { description: pickText(summary, paragraphs.join(" ").slice(0, 300)) } : {}),
    brand: { "@type": "Brand", name: productBrandName(product) || "Unknown" },
    sku: id,
    ...(ratingValue && reviewCount
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(ratingValue.toFixed(2)),
            bestRating: 5,
            worstRating: 1,
            ratingCount: reviewCount,
          },
        }
      : {}),
    // No `offers` block. This is an editorial affiliate publisher with no cart,
    // checkout, or first-party inventory, so emitting a price + InStock Offer is
    // a fabricated structured-data claim (Google Product snippet policy). The
    // reference price and the "Check price on Amazon" affiliate link stay in the
    // visible body, so shoppers still see pricing — only the false in-stock
    // offer is removed. Mirrors src/App.tsx (SPA hydration) so both renderers
    // agree on what the Product node carries.
    ...(editorialScore > 0 && verdict
      ? {
          review: {
            "@type": "Review",
            author: { "@type": "Organization", name: "BalanceBikeToddler Editorial Team" },
            url: `${PUBLIC_SITE_BASE}${route}`,
            reviewRating: {
              "@type": "Rating",
              ratingValue: Math.round(editorialScore * 10) / 10,
              bestRating: 10,
              worstRating: 1,
            },
            reviewBody: verdict,
          },
        }
      : {}),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${PUBLIC_SITE_BASE}/` },
      { "@type": "ListItem", position: 2, name: "Products", item: `${PUBLIC_SITE_BASE}/products` },
      { "@type": "ListItem", position: 3, name: categoryLabel, item: `${PUBLIC_SITE_BASE}${categoryBreadcrumbHref}` },
      { "@type": "ListItem", position: 4, name: displayName, item: `${PUBLIC_SITE_BASE}${route}` },
    ],
  };

  const faqJsonLd =
    productFaqs.length >= FAQ_MIN_QUESTIONS ? faqPageSchema(productFaqs) : null;

  // A reviewed answer-first override (src/lib/productPageOverrides.ts) moves
  // only the <title> and meta description; the visible H1 keeps the product
  // name. The SPA reads the same module, so both renderers publish one string.
  const pageOverride = productPageOverride(id, "en");

  return {
    route,
    title: seoTitle,
    // The brand suffix only stays while the WHOLE title fits in the
    // 60-character budget. On the longer model names it does not fit,
    // and a searcher looking for a stroller is looking for the stroller.
    fullTitle: pageOverride?.title ?? applyBrandSuffix(seoTitle),
    description: pageOverride?.description ?? metaDescription,
    body,
    image: image || undefined,
    preloadImage: image || undefined,
    product,
    jsonLd: [productJsonLd, breadcrumbJsonLd, ...(faqJsonLd ? [faqJsonLd] : [])],
  };
}

function renderProductCategoryPage(meta: ProductCategoryMeta, categoryProducts: CmsProductFull[]): RoutePage {
  const route = `/products/${meta.slug}/`;

  // Hub card spec chips (S7 keyword alignment).
  //
  // The card summary is a generated sentence that names the frame material and
  // brake setup but never the wheel size — the single spec a buyer filters on
  // for a pedal bike. Published data carries it on 30/30 kids-bike listings
  // ("12 Inches" ×9, "14 Inches" ×8, "20 Inches" ×7, 16/18/24 ×6), yet the hub
  // text rendered "14 inch" zero times because nothing downstream of
  // cardSummary printed it. Reading the spec straight off the record puts the
  // exact long-tail phrase ("12 inch kids bike", "14 inch kids bike") on the
  // page where buyers search for it, and does so from data rather than copy.
  //
  // Chips are emitted per hub, not per category: only ride-on categories carry
  // a wheel-size attribute, so a category without it renders no chips at all
  // instead of an empty row.
  const hubSpecChipKeys: Record<string, { key: string; label: string }[]> = {
    "kids-bikes": [
      { key: "wheelSize", label: "Wheels" },
      { key: "brakeSystem", label: "Brakes" },
    ],
    "kids-scooters": [{ key: "wheelSize", label: "Wheels" }],
    "electric-cars": [{ key: "wheelSize", label: "Wheels" }],
    "kids-tricycles": [{ key: "wheelSize", label: "Wheels" }],
  };
  const chipKeys = hubSpecChipKeys[meta.slug] || [];
  const hubCardChips = (product: CmsProductFull): string => {
    if (!chipKeys.length) return "";
    const chips = chipKeys
      .map(({ key, label }) => {
        const value = resolveSpecValue(product, key);
        if (!value) return "";
        // Wheel sizes are stored as "14 Inches"; print them as a compact
        // dimension ("14\"") so the chip reads like a spec, not a sentence.
        const rendered = key === "wheelSize" ? `${value.replace(/\s*(inches|inch|in)\b.*$/i, "")}&quot;` : value;
        return `<span style="display:inline-block;background:#f8fafc;border:1px solid #e2e8f0;border-radius:999px;padding:2px 9px;font-size:0.72rem;color:#475569;margin:0 4px 4px 0;">${escapeHtml(label)}: ${rendered}</span>`;
      })
      .filter(Boolean)
      .join("");
    return chips ? `<div style="margin: 6px 0 0;">${chips}</div>` : "";
  };

  // Full product list (P0-2 crawlability fix): NO slice cap. A capped hub
  // left 57/87 stroller detail pages with zero inbound internal links
  // (sitemap-only orphans, mirroring the article-layer Discovered-not-indexed
  // root cause). The static hub must link every detail page in its directory.
  const cards = categoryProducts;
  const cardsHtml = cards
    .map(
      (product) => `
          <a href="${escapeHtml(`/products/${productDetailSlugDir(product)}/${cmsRouteSegment(product.id)}`)}" style="display: block; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; text-decoration: none; color: inherit; background: #ffffff;">
            ${
              toAbsoluteMediaUrl(product.imageUrl)
                ? `<img src="${escapeHtml(toAbsoluteMediaUrl(product.imageUrl))}" alt="${escapeHtml(productDisplayTitle(product))}" width="800" height="800" loading="lazy" style="width: 100%; height: 160px; object-fit: cover; border-radius: 10px; margin-bottom: 10px;" />`
                : ""
            }
            <h3 style="margin: 0 0 6px; font-size: 0.98rem; color: #0f172a;">${escapeHtml(productDisplayTitle(product))}</h3>
            <p style="margin: 0; font-size: 0.86rem; color: #64748b;">${escapeHtml(String(product.en?.cardSummary || "").slice(0, 140))}</p>
            ${hubCardChips(product)}
          </a>`,
    )
    .join("");

  // Hub editorial content (P1 SEO): category-level buying guidance + FAQ from
  // the shared src/lib/productHubContent.ts, mirrored by the hydrated SPA hub.
  // Placed BELOW the product cards and styled like the homepage FAQ (centered
  // header + accordion) so the static page never shows a floating content card.
  const hubContent = getHubContent(meta.slug);
  const hubIntroHtml = hubContent.intro
    .map((paragraph) => `<p style="margin: 0 0 12px; color: #475569; font-size: 0.95rem; line-height: 1.7;">${escapeHtml(paragraph)}</p>`)
    .join("");
  const hubFaqHtml = hubContent.faqs.length >= FAQ_MIN_QUESTIONS
    ? `<div style="display: grid; gap: 12px; margin-top: 20px;">
        ${hubContent.faqs
          .map(
            (faq) =>
              `<details style="border: 1px solid #e2e8f0; background: #ffffff; border-radius: 24px; overflow: hidden;">
                <summary style="cursor: pointer; list-style: none; padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; gap: 14px; font-weight: 900; color: #0f172a; font-size: 0.95rem;">${escapeHtml(faq.q)}<span style="color: #94a3b8; font-size: 1.2rem; line-height: 1; font-weight: 700;">＋</span></summary>
                <div style="padding: 0 22px 18px; color: #64748b; background: #f8fafc; border-top: 1px solid #f1f5f9; font-size: 0.92rem; line-height: 1.7;">${escapeHtml(faq.a)}</div>
              </details>`,
          )
          .join("")}
      </div>`
    : "";
  // Migrated pillar sections (S8). Only the kids-bikes hub carries these — they
  // came from the retired /kids-bike/ pillar, and rendering them per-hub keeps
  // the guidance on exactly the page that inherited the 301.
  const hubSectionsHtml = (hubContent.sections || [])
    .map(
      (section) => `
        <section style="margin-top: 26px;">
          <h3 style="margin: 0 0 10px; font-size: 1.08rem; color: #0f172a; line-height: 1.35;">${escapeHtml(section.heading)}</h3>
          ${section.paragraphs
            .map(
              (p) =>
                `<p style="margin: 0 0 10px; color: #475569; font-size: 0.95rem; line-height: 1.75;">${escapeHtml(p)}</p>`,
            )
            .join("")}
        </section>`,
    )
    .join("");
  // Hub size distribution (S7 keyword alignment).
  //
  // The hub intro names wheel sizes in prose ("12-inch wheels sit at the low
  // end … 20- and 24-inch at the school-age end") but never in the exact form
  // a buyer types. Published data carries wheelSize on 30/30 kids-bike listings,
  // so the real per-size counts can be stated verbatim: "9 of the 30 bikes here
  // publish 12 inch wheels". That turns a spec table into a scannable, unique
  // sentence per size — the "12 inch kids bike" / "14 inch kids bike" long-tail
  // lives here, and it is derived from data so it can never drift from stock.
  //
  // Emitted only for categories where wheel size is the primary sizing axis.
  const hubSizeDistributionHtml = (() => {
    if (meta.slug !== "kids-bikes") return "";
    const counts = new Map<string, number>();
    for (const product of categoryProducts) {
      const raw = resolveSpecValue(product, "wheelSize");
      const size = raw.replace(/\s*(inches|inch|in)\b.*$/i, "").trim();
      if (!size || !/^\d+(\.\d+)?$/.test(size)) continue;
      counts.set(size, (counts.get(size) || 0) + 1);
    }
    if (!counts.size) return "";
    const total = categoryProducts.length;
    const ordered = [...counts.entries()].sort((a, b) => Number(a[0]) - Number(b[0]));
    const sentence = ordered
      .map(([size, n]) => `${n} of the ${total} bikes here publish ${size} inch wheels`)
      .join("; ");
    const sizeList = ordered.map(([size]) => `${size} inch`).join(", ");
    return `
        <div style="margin: 20px 0 0; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 16px; padding: 16px 18px;">
          <h3 style="margin: 0 0 8px; font-size: 0.95rem; color: #0f172a;">Wheel sizes in this group</h3>
          <p style="margin: 0; font-size: 0.88rem; color: #475569; line-height: 1.7;">${escapeHtml(`${sentence}. Sizes stocked here run ${escapeHtml(sizeList)} — match the wheel to your child's inseam rather than their age.`)}</p>
        </div>`;
  })();

  const hubEditorialHtml = `
        <section style="max-width: 720px; margin: 36px auto 0; padding: 0 16px;">
          <p style="margin: 0; text-align: center; color: #ea580c; font-size: 0.68rem; font-weight: 900; letter-spacing: 0.2em; text-transform: uppercase;">Buying Guide</p>
          <h2 style="margin: 8px 0 0; text-align: center; font-size: 1.45rem; color: #0f172a;">${escapeHtml(meta.label)} buying guide &amp; FAQ</h2>
          <div style="margin-top: 16px;">${hubIntroHtml}</div>
          ${hubSizeDistributionHtml}
          ${hubSectionsHtml}
          ${hubFaqHtml}
        </section>`;

  const body = `
        ${renderProductBreadcrumb([
          { name: "Home", href: "/" },
          { name: "Products", href: "/products" },
          { name: meta.label, href: route },
        ])}
        <section style="margin: 0 0 22px;">
          <p style="margin: 0 0 8px; color: #334155;">${escapeHtml(meta.description)} Every model below carries a BalanceBikeToddler editorial score from our published-spec checklist, with user ratings and typical pricing where available.</p>
          <p style="margin: 0; color: #64748b; font-size: 0.92rem;">${categoryProducts.length} evidence-based ${escapeHtml(meta.label.toLowerCase())} · updated regularly from the live CMS.</p>
        </section>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px;">${cardsHtml}</div>
        ${hubEditorialHtml}
        ${hubGuidesHtml(meta.slug)}
        ${hubBuyingGuidesHtml(meta.slug)}
        <section style="padding: 16px 0 0; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0;"><a href="/products" style="color: #c2410c; text-decoration: none;">Compare every kids mobility category →</a></p>
        </section>
      `;

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: meta.title,
    numberOfItems: cards.length,
    itemListElement: cards.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: productDisplayTitle(product),
      url: `${PUBLIC_SITE_BASE}/products/${productDetailSlugDir(product)}/${cmsRouteSegment(product.id)}`,
    })),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${PUBLIC_SITE_BASE}/` },
      { "@type": "ListItem", position: 2, name: "Products", item: `${PUBLIC_SITE_BASE}/products` },
      { "@type": "ListItem", position: 3, name: meta.label, item: `${PUBLIC_SITE_BASE}${route}` },
    ],
  };

  return {
    route,
    title: meta.title,
    description: meta.description,
    body,
    image: toAbsoluteMediaUrl(categoryProducts[0]?.imageUrl) || undefined,
    jsonLd: [
      itemListJsonLd,
      breadcrumbJsonLd,
      ...(hubContent.faqs.length >= FAQ_MIN_QUESTIONS ? [faqPageSchema(hubContent.faqs)] : []),
    ],
  };
}

/**
 * Id-form alias pages were removed in the P0-2 kebab-case refactor: legacy
 * /products/<categoryId> and /products/<legacyDir>/<id> URLs now 301 to the
 * slug-form family via the generated _redirects block below.
 */


async function main() {
  const indexHtml = await readFile(path.join(distDir, "index.html"), "utf8");
  const sourceIndexHtml = await readFile(path.join(process.cwd(), "index.html"), "utf8");
  const appAssets = extractAppAssets(indexHtml, sourceIndexHtml);

  const [cmsGuidesRaw, cmsNews, cmsEvaluations, cmsProducts, cmsSettings] = await Promise.all([
    fetchPublishedGuides(),
    fetchPublishedNews(),
    fetchPublishedEvaluations(),
    fetchPublishedProducts(),
    fetchCmsSettings(),
  ]);

  // RETIRED CMS GUIDES are dropped here, at the single point every guide
  // consumer reads from — the same altitude as the stage-1 duplicate product
  // filter below. Filtering this high is what makes the retirement atomic:
  // the detail page, the /guides index card, the /guides/<topic> listing, the
  // filter pages, the homepage's recent-guides column and the sitemap all read
  // this one list, so none of them can publish a URL that 301s.
  const cmsGuides = cmsGuidesRaw.filter((guide) => !isRetiredGuideSlug(String(guide.slug || "")));
  if (cmsGuides.length !== cmsGuidesRaw.length) {
    console.log(
      `[prerender] retired guide slug(s) filtered from generation: ` +
        `${cmsGuidesRaw.length - cmsGuides.length} record(s) → 301 to their successor.`,
    );
  }

  // The affiliate tag. Until one is configured the product pages ship no
  // outbound link at all, so the site never carries a link that earns
  // nothing. Resolved here, before any page is built: the product pages
  // need it.
  const amazonTag = resolveAmazonTag(cmsSettings as any, process.env);
  if (amazonTag) {
    console.log(`[prerender] Amazon Associates tag ${amazonTag} applied to the product pages.`);
  }

  // The reference-cluster block is CMS-arranged; resolve it before any page is
  // built so the static HTML ships the same cards, in the same order, as the
  // hydrated view (which resolves the identical settings at runtime).
  referenceCluster = resolveReferenceCluster(
    (cmsSettings as { referenceCluster?: unknown } | null)?.referenceCluster,
  );

  // Deploy-safety gate: when the products collection comes back empty the
  // whole /products/ prerender layer (7 hubs + 197 detail pages) silently
  // disappears and every product route falls back to the SPA shell. A build
  // like that must NOT reach production — refetch once, then hard-fail.
  if (!cmsProducts.length) {
    console.warn("[prerender] products collection EMPTY — refetching once before failing...");
    const retry = await fetchPublishedProducts();
    (cmsProducts as unknown[]).push(...retry);
    if (!cmsProducts.length) {
      throw new Error(
        "[prerender] products CMS fetch returned 0 records after retries — aborting build so an SPA-only dist is never deployed.",
      );
    }
  }
  // Stage-1 duplicates are dropped here, at the single point every product
  // consumer reads from. Filtering this high guarantees the hubs, detail pages,
  // related-product links, reviews hub, sitemap and generated _redirects are all
  // derived from one list — nothing can link to a page we no longer publish.
  // Retired merged listings (a product URL 301'd into its review — see
  // src/data/mergedReviewPages.ts) are dropped from the same list. On
  // 2026-12-20 the Cubsala product URL was still in both live sitemaps and
  // linked from the /products/kids-bikes/ hub + ItemList even though the
  // Worker 301'd it to the review, and Google kept landing the review query
  // on it. The CMS row stays resolvable for the surviving review's structured
  // data and the comparison review that tested it, so productMap keeps it
  // (built from cmsProductsResolvable) while every page surface — hubs,
  // detail pages, related links, sitemap — reads the filtered
  // cmsProductsVisible.
  const cmsProductsResolvable = (cmsProducts as CmsProductFull[]).filter(
    (product) => !isPrunedProduct(product?.id) && hasConsistentProductCategory(product),
  );
  const cmsProductsVisible = cmsProductsResolvable.filter(
    (product) => !isMergedProductId(product?.id),
  );
  const mergedProductCount = cmsProductsResolvable.length - cmsProductsVisible.length;
  const cmsProductsFullFinal = cmsProductsVisible;
  if (cmsProductsFullFinal.length < 100) {
    console.warn(
      `[prerender] WARNING: only ${cmsProductsFullFinal.length} products fetched (expected ~179 after stage-1 de-duplication) — output may be partial.`,
    );
  }
  if (cmsProducts.length !== cmsProductsVisible.length) {
    console.log(
      `[prerender] stage-1: ${cmsProducts.length - cmsProductsResolvable.length} duplicate product listing(s) withheld` +
        (mergedProductCount ? `, ${mergedProductCount} retired merged listing(s) dropped from pages` : "") +
        ` (${cmsProductsVisible.length} published).`,
    );
  }
  const productMap = new Map<string, CmsProductLite>();
  const cmsProductsFull = cmsProductsVisible;
  for (const product of cmsProductsResolvable) {
    const id = String(product?.id || "").trim().toLowerCase();
    if (id) productMap.set(id, product);
  }

  // Product category pages (kebab-case slug form, P0-2) and the 197 product
  // detail pages. The /products hub page is rendered first in `pages` below,
  // whose rm() clears the products/ directory before these are written.
  const productCategoryPages: RoutePage[] = [];
  const productCategoryCounts: string[] = [];
  for (const meta of PRODUCT_CATEGORY_PAGES) {
    // Directory-consistent grouping (P0-2 crawlability fix): a product belongs
    // to the hub whose slug directory its detail page is written into. The
    // previous `resolveProductCategoryIdFull(product) === meta.categoryId`
    // filter leaked "other"-bucket products whose id prefix re-homes them into
    // balance-bikes/kids-bikes dirs — detail files existed but NO hub linked
    // them (sitemap-only orphans). Grouping by productDetailSlugDir guarantees
    // every prerendered detail page gets an inbound link from its own hub.
    const categoryProducts = cmsProductsFull
      .filter((product) => productDetailSlugDir(product) === meta.slug)
      .sort((a, b) => Number(b.overallScore || 0) - Number(a.overallScore || 0));
    if (!categoryProducts.length) continue;
    const slugPage = renderProductCategoryPage(meta, categoryProducts);
    productCategoryPages.push(slugPage);
    productCategoryCounts.push(`${meta.slug}: ${categoryProducts.length}`);
  }
  const productVariantLabels = buildProductVariantLabels(cmsProductsFull);
  const productDetailPages = cmsProductsFull
    .map((product) =>
      renderProductDetailPage(product, cmsProductsFull, cmsEvaluations, productVariantLabels, amazonTag),
    )
    .filter((page): page is RoutePage => page !== null);
  if (productVariantLabels.size) {
    console.log(
      `[prerender] product titles: ${productVariantLabels.size} listing(s) titled with a variant label instead of an ASIN.`,
    );
  }
  if (productDetailPages.length) {
    console.log(
      `[prerender] products: ${productCategoryPages.length} category page(s) [${productCategoryCounts.join(", ")}] + ${productDetailPages.length} detail page(s).`,
    );
  }
  const guideDetailPages = cmsGuides
    .map((guide) => renderGuideDetailPage(guide, cmsEvaluations, cmsProductsVisible))
    .filter((page): page is RoutePage => page !== null);
  const newsDetailPages = cmsNews
    .map((item) => renderNewsDetailPage(item, cmsProductsVisible))
    .filter((page): page is RoutePage => page !== null);
  // Chinese edition (/zh/...) — only for records that actually carry a
  // translated title + body, so a /zh URL never serves the English text.
  const hasZhBody = (record: { zh?: { title?: string; content?: string } }): boolean =>
    Boolean(String(record?.zh?.title || "").trim() && String(record?.zh?.content || "").trim());
  const zhGuideDetailPages = cmsGuides
    .filter(hasZhBody)
    .map((guide) => renderGuideDetailPage(guide, cmsEvaluations, cmsProductsVisible, "zh"))
    .filter((page): page is RoutePage => page !== null);
  const zhNewsDetailPages = cmsNews
    .filter(hasZhBody)
    .map((item) => renderNewsDetailPage(item, cmsProductsVisible, "zh"))
    .filter((page): page is RoutePage => page !== null);
  const zhGuidesHubPage = renderZhHub(
    "guides",
    cmsGuides.flatMap((guide) => {
      const enRoute = guideRoutePath(guide);
      if (!enRoute || !hasZhBody(guide)) return [];
      return [{
        title: pickText(guide.zh?.title, guide.id),
        summary: pickText(guide.zh?.summary, guide.seo?.zh?.description, ""),
        meta: `${ZH_ARTICLE_LABELS.topicLabels[guideTopicCategory(guide)] || guideTopicCategory(guide).replace(/_/g, " ")} · ${isoDay(guide.publishedAt) || isoDay(guide.updatedAt) || FALLBACK_PAGE_DATE}`,
        mod: isoDay(languageModifiedStamp(guide, true)) || isoDay(guide.publishedAt) || FALLBACK_PAGE_DATE,
        path: zhRoutePath(enRoute),
        image: toPublicImageUrl(pickText(guide.imageUrl)),
      }];
    }),
  );
  const zhNewsHubPage = renderZhHub(
    "news",
    cmsNews.flatMap((item) => {
      const enRoute = newsRoutePath(item);
      if (!enRoute || !hasZhBody(item)) return [];
      return [{
        title: pickText(item.zh?.title, item.id),
        summary: pickText(item.zh?.summary, item.seo?.zh?.description, ""),
        meta: `${ZH_ARTICLE_LABELS.channelLabels[String(item.category || "")] || newsCategoryLabel(item)} · ${isoDay(item.publishedAt) || isoDay(item.updatedAt) || FALLBACK_PAGE_DATE}`,
        mod: isoDay(languageModifiedStamp(item, true)) || isoDay(item.publishedAt) || FALLBACK_PAGE_DATE,
        path: zhRoutePath(enRoute),
        image: toPublicImageUrl(pickText(item.imageUrl)),
      }];
    }),
  );
  const evaluationDetailPages = cmsEvaluations
    .map((item) => renderEvaluationDetailPage(item, productMap))
    .filter((page): page is RoutePage => page !== null);
  const filterPages = renderFilterPages(cmsGuides, cmsNews, cmsEvaluations, productMap);
  // Guides category axis: /guides/<category>/ and /guides/<category>/<topic>/.
  // Deliberately NOT folded into filterPages: that array also feeds
  // workerPublishedRoutes, the "routes the Worker publishes on its own" set, and
  // no CMS row describes a category page — the Worker's D1 scan cannot see it.
  // Listed there, the 12 indexable routes would vanish from the live sitemap
  // while the dist one kept advertising them.
  const guidesCategoryPages = renderGuidesCategoryPages(cmsGuides);
  // Chinese category hubs (/zh/guides/<category>/, M4 2026-12-31): the zh
  // mirror of the five EN category pages above, built from the same records so
  // the two axes cannot disagree about which guide belongs where. Same sitemap
  // reasoning: no CMS row describes them, so they stay out of
  // workerPublishedRoutes and flow into staticNoCmsPaths, and they join the zh
  // route manifest so the SPA's hasZhVariant() recognises them.
  const zhGuidesCategoryPages = renderZhGuideCategoryPages(cmsGuides);
  const retitledReviews = resolveDuplicateTitles(productDetailPages, evaluationDetailPages);
  if (retitledReviews) {
    console.log(`[prerender] ${retitledReviews} CMS review page(s) retitled to stop sharing a <title> with a product page.`);
  }

  // Hub rich-media (backend-editable). Baked into each category-hub page's static
  // HTML so crawlers see it. Fails open to an empty map (no media) if the fetch
  // is unavailable, so the build never breaks on a transient CMS hiccup.
  const hubMediaMap = await fetchHubMediaMap();

  // Order matters: an index route (`/guides`, `/news`) is written before its detail
  // pages so the index's cleanup step can remove the whole route folder first.
  const pages: RoutePage[] = [
    renderHomePage(cmsGuides, cmsNews, cmsEvaluations),
    renderProductsPage(cmsProductsFull),
    ...productCategoryPages,
    ...productDetailPages,
    renderGuidesPage(cmsGuides),
    renderNewsPage(cmsNews),
    zhGuidesHubPage,
    zhNewsHubPage,
    renderReviewsPage(cmsEvaluations, productMap),
    ...filterPages,
    ...guidesCategoryPages,
    ...zhGuidesCategoryPages,
    renderAboutPage(),
    ...renderTransparencyPages(),
    ...renderSafetyRecallPage(),
    ...renderSizingPage(),
    ...renderKidsBikeSizingPage(),
    ...renderSafetyPage(),
    // Three kids-bike asset pages (weight, safety-standards, recalls) are built
    // from aggregate statistics only, so their tables carry no product-name
    // cell and they exported zero links to the detail layer. The other four
    // pages in this cluster already link out (by-age 19, size-chart 23,
    // price 23, stability 23), so the gap was in these three specifically
    // rather than in the cluster as a whole. Appending the shared block here
    // keeps the change out of the page builders and gives all three an
    // identical, data-derived route into the catalogue.
    ...[
      ...renderKidsBikeSafetyPage(),
      ...renderKidsBikeWeightPage(),
      ...renderKidsBikeStabilityPage(),
      ...renderKidsBuyerFeedbackPage(),
      ...renderKidsBikeRecallsPage(),
    ].map((page) =>
      [KIDS_SAFETY_PATH, KIDS_WEIGHT_PATH, KIDS_RECALLS_PATH].includes(page.route)
        ? {
            ...page,
            body: `${page.body}${relatedProductsBlockHtml({
              detailSlug: "kids-bikes",
              products: cmsProductsFull,
              limit: 12,
            })}`,
          }
        : page,
    ),
    ...renderKidsScooterPages(cmsProductsFull),
    ...renderKidsRideOnPages(cmsProductsFull),
    ...renderKidsTricyclePages(cmsProductsFull),
    ...renderKidsStrollerPages(cmsProductsFull),
    ...renderCategoryGuidePageBodies(hubMediaMap).map((p) => ({
      route: p.route,
      title: p.title,
      description: p.description,
      skipTitleH1: p.skipTitleH1,
      h1En: p.h1En,
      keywords: p.keywords,
      body: p.body,
      ogType: "website" as const,
      jsonLd: p.jsonLd,
    })),
    ...renderWeightPage(),
    ...renderStabilityPage(),
    ...renderAgePage(),
    ...renderKidsAgePage(),
    ...renderKidsBikePricePage(),
    ...renderBuyerFeedbackPage(),
    ...renderBudgetPage(),
    ...guideDetailPages,
    ...newsDetailPages,
    ...zhGuideDetailPages,
    ...zhNewsDetailPages,
    ...evaluationDetailPages,
    // /auth — SPA-booting login/register entry point. Reachable as a hard link
    // from the static homepage header. noindex + excluded from sitemap (it is a
    // functional route, not a content page). The SPA renders the auth tab from
    // this route; the static body below is only the no-JS fallback.
    {
      route: "/auth",
      title: "Sign In / 登录",
      description: "BalanceBikeToddler 会员登录与注册入口。登录后可保存对比清单、收藏选购指南与浏览记录；不登录也能完整阅读全站评测、选购指南与安全提示。",
      body: `<main class="max-w-3xl mx-auto px-4 py-16 text-center"><h2 class="text-2xl font-black text-slate-900">Sign In · 登录</h2><p class="mt-4 text-slate-600">BalanceBikeToddler 会员登录与注册入口。登录后可保存对比清单、收藏选购指南与浏览记录；不登录也能完整阅读全站评测、选购指南与安全提示。若页面未自动加载，请返回首页。</p><h3 class="text-lg font-bold text-slate-900 mt-8">为什么需要登录</h3><p class="mt-3 text-slate-600">全站评测、选购指南、召回记录与安全提示都不要求登录即可完整阅读。账户只用来把对比清单、收藏的指南和阅读进度同步到你的设备上，方便换手机或电脑后接着看。登录采用邮箱验证码，不需要设置密码，我们也不会把阅读记录用于广告投放。</p><p class="mt-3 text-slate-600">验证码邮件若未送达，请先检查垃圾邮件文件夹，再返回首页重新发起；页面长时间没有加载时可直接刷新。关于我们保存哪些数据、保存多久以及如何删除，请阅读隐私政策与使用条款。</p></main>`,
      noindex: true,
      ogType: "website" as const,
    },
  ];

  if (guideDetailPages.length || newsDetailPages.length || evaluationDetailPages.length) {
    console.log(
      `[prerender] writing ${guideDetailPages.length} guide + ${newsDetailPages.length} news + ${evaluationDetailPages.length} review detail page(s).`,
    );
  }

  // Section pages (home/products/reviews/guides/news/about) publish the
  // CMS-resolved TDK so the static HTML matches what the hydrated SPA writes.
  //
  // Analytics: the static HTML deliberately ships NO analytics snippet. The
  // prerender used to put a GA4 loader into every one of the 441 static
  // pages, which meant the tracking fired the moment the HTML was parsed -
  // before the cookie banner had been answered, and regardless of the
  // answer (R-910). The id now comes from the CMS at runtime and the script
  // is loaded by the SPA only after analytics consent is on file. Guard:
  // npm run check:tracking, and the consent probe in CI.

  const sectionSeoApplied = applyCmsSectionSeo(pages, cmsSettings);
  if (sectionSeoApplied) {
    console.log(
      `[prerender] ${sectionSeoApplied} section page(s) now publish CMS-resolved title/description (single source: src/lib/cmsSectionSeo.ts).`,
    );
  }

  if (suppressedReviewCounts.length) {
    console.log(
      `[prerender] hid ${suppressedReviewCounts.length} implausible review count(s) (>${MAX_PLAUSIBLE_REVIEW_COUNT.toLocaleString("en-US")}); star ratings kept, counts and aggregateRating dropped. Fix at source:`,
    );
    for (const entry of suppressedReviewCounts) console.log(`   - ${entry}`);
  }

  for (const page of pages) {
    // Criterion 27: rewrite published <img> to the local WebP derivatives.
    // One call here covers every template, so the SPA and the delivered HTML
    // read the same generated map and cannot drift apart.
    // Variant B: keep the prerendered first screen visible until the SPA has
    // its real content. One hook here covers every template, so no page can
    // ship without the cover and none can get it twice.
    const html = applySiteOriginToHtml(
      attachCategoryHubLinks(
        applyEntityGraphToHtml(
          applyFirstPaintToHtml(
            applyResponsiveImagesToHtml(
              sanitizeUnsupportedClaims(renderDocument(page, appAssets)),
            ),
          ),
        ),
        page.route,
      ),
    );
    const routeName = page.route.replace(/^\//, "");
    if (routeName) {
      await rm(path.join(distDir, routeName), { recursive: true, force: true });
      await rm(path.join(distDir, `${routeName}.html`), { force: true });
    }
    // Trailing-slash routes (transparency pages) are written as directory
    // index.html so Cloudflare Pages serves them at the exact canonical URL.
    const outFile = !routeName
      ? path.join(distDir, "index.html")
      : routeName.endsWith("/")
        ? path.join(distDir, routeName, "index.html")
        : path.join(distDir, `${routeName}.html`);
    await mkdir(path.dirname(outFile), { recursive: true });
    await writeFile(outFile, html, "utf8");
  }

  // public/ is copied verbatim by vite, so the one document that never passes
  // through the loop above is 404.html. It is still a page a crawler can land
  // on — and the one page served at arbitrary URLs while a reader is lost — so
  // it answers "who is this" with the same entity as everything else.
  const notFoundPath = path.join(distDir, "404.html");
  if (existsSync(notFoundPath)) {
    const before = await readFile(notFoundPath, "utf8");
    const after = applySiteOriginToHtml(applyEntityGraphToHtml(before));
    if (after !== before) await writeFile(notFoundPath, after, "utf8");
  }

  // Full sitemap.xml (R42): public/sitemap.xml was a 6-URL stub. Generate the
  // complete URL set from the pages actually rendered, with honest lastmod
  // values from CMS records. The API worker uses this Pages-hosted file as a
  // zero-D1 fallback when its D1 sitemap build fails (free-tier row limits).
  const pickLastmod = (value: unknown): string | null => {
    const raw = pickText(value as string).trim();
    if (!raw || !/^\d{4}-\d{2}-\d{2}/.test(raw)) return null;
    // Normalize to millisecond ISO-8601 Z form, mirroring the API worker's
    // pickRecordLastmod — D1 stores some seeded records with microsecond
    // precision and a +00:00 offset; emitting them raw made the two sitemap
    // builders disagree byte-for-byte on the same instant.
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  };
  const modByRoute = new Map<string, string | null>();
  // Collection-level dates (hub pages, home) deliberately stay on the
  // RECORD-level stamp. A hub lists many records, and taking the maximum over
  // per-language stamps instead could move a hub's date BACKWARD when the
  // newest write touched no body at all — a lastmod must never regress. The
  // Worker's D1 sitemap uses the record-level value for the same pages, so
  // this also keeps the two builders agreeing.
  const recordMax: Record<string, string | null> = { guides: null, news: null, evaluations: null };
  let overallMax: string | null = null;
  const trackMax = (value: string | null) => {
    if (value && (!overallMax || value > overallMax)) overallMax = value;
  };
  const trackCollection = (collection: string, value: string | null) => {
    if (value && (!recordMax[collection] || value > recordMax[collection]!)) recordMax[collection] = value;
  };
  for (const guide of cmsGuides) {
    const route = guideRoutePath(guide);
    if (!route) continue;
    const recordMod = pickLastmod(guide.updatedAt || guide.publishedAt);
    modByRoute.set(route, pickLastmod(languageModifiedStamp(guide, false) || guide.publishedAt));
    // The /zh edition gets its OWN entry. It used to fall through to the
    // English route's date in the sitemap builder below, which is how an
    // en-only batch advanced the Chinese URL's <lastmod> as well.
    modByRoute.set(zhRoutePath(route), pickLastmod(languageModifiedStamp(guide, true) || guide.publishedAt));
    trackMax(recordMod);
    trackCollection("guides", recordMod);
  }
  for (const item of cmsNews) {
    const route = newsRoutePath(item);
    if (!route) continue;
    const recordMod = pickLastmod(item.updatedAt || item.publishedAt);
    modByRoute.set(route, pickLastmod(languageModifiedStamp(item, false) || item.publishedAt));
    modByRoute.set(zhRoutePath(route), pickLastmod(languageModifiedStamp(item, true) || item.publishedAt));
    trackMax(recordMod);
    trackCollection("news", recordMod);
  }
  for (const item of cmsEvaluations) {
    const route = evaluationRoutePath(item);
    const recordMod = pickLastmod(item.updatedAt || item.publishedAt);
    if (route) modByRoute.set(route, recordMod);
    trackMax(recordMod);
    trackCollection("evaluations", recordMod);
  }
  let productsMax: string | null = null;
  const guidesMax = recordMax.guides;
  const newsMax = recordMax.news;
  const evalsMax = recordMax.evaluations;
  for (const product of cmsProductsFull) {
    const mod = pickLastmod(product.updatedAt);
    trackMax(mod);
    if (mod && (!productsMax || mod > productsMax)) productsMax = mod;
    modByRoute.set(`/products/${productDetailSlugDir(product)}/${cmsRouteSegment(product.id)}`, mod);
  }
  /**
 * Sitemap priority, tiered to match domain intent rather than inventory size.
 * Google treats <priority> as a weak hint at best — the real levers above are
 * link prominence and internal link order — but it costs nothing and documents
 * which parts of the catalogue this site actually stands behind.
 */
function sitemapPriority(route: string): number {
  if (route === "" || route === "/") return 1.0;
  const assetRoutes = [
    SIZING_PATH,
    KIDS_SIZING_PATH,
    SAFETY_PATH,
    KIDS_SAFETY_PATH,
    KIDS_WEIGHT_PATH,
    KIDS_STABILITY_PATH,
    KIDS_BUYER_FEEDBACK_PATH,
    KIDS_RECALLS_PATH,
    RECALL_SAFETY_PATH,
    WEIGHT_PATH,
    STABILITY_PATH,
    AGE_PATH,
    KIDS_AGE_PATH,
    KIDS_PRICE_PATH,
    BUYER_FEEDBACK_PATH,
    BUDGET_PATH,
    ...KIDS_SCOOTER_ASSET_PATHS,
    "/products/balance-bikes/",
  ];
  if (assetRoutes.includes(route)) return 0.9;
  if (route.startsWith("/balance-bike-") || route === "/products/kids-bikes/") return 0.8;
  if (/^\/products\/[^/]+\/[^/]+$/.test(route)) {
    // Detail pages: balance-bike ones stay above the rest, but all of them sit
    // below their own category hub.
    return route.startsWith("/products/balance-bikes/") ? 0.6 : 0.4;
  }
  return 0.6;
}

const ABOUT_PAGE_LASTMOD = "2026-09-18T00:00:00.000Z";
  // src/data/transparencyPages.ts last changed 2026-10-16; bump this constant
  // only when that source really changes — never fake it forward.
  const TRANSPARENCY_LASTMOD = "2026-10-16T00:00:00.000Z";
  const staticModByRoute = new Map<string, string | null>([
    // The home page's route key is "" (see the loc rendering below), not "/" —
    // keying it "/" left this entry dead and the homepage undated while the
    // Worker-side build dates it with the site-wide freshest edit.
    ["", overallMax],
    ["/", overallMax],
    ["/about", ABOUT_PAGE_LASTMOD],
    ["/guides", guidesMax],
    ["/news", newsMax],
    ["/reviews", evalsMax],
    ["/products", productsMax],
  ]);
  // Routes whose date this repo owns outright — a data module, a family
  // constant, a transparency source. Everything else in this map is a
  // CMS-derived date (the fresh edit across a collection) recomputed at build
  // time, and the Worker recomputes it from D1 on every request, so it must NOT
  // be baked into the generated map: that would freeze live pages at the last
  // deploy. Only this set is exported (sitemap-static-lastmod.json -> the
  // Worker's STATIC_PATH_LASTMOD).
  const staticOwnedRoutes = new Set<string>(["/about"]);
  for (const meta of PRODUCT_CATEGORY_PAGES) {
    staticModByRoute.set(`/products/${meta.slug}/`, productsMax);
  }
  // R46 filter/list pages: dated by their source collection's latest edit.
  // Topic set comes from the shared guidesTopicPages source of truth so a new
  // topic page is dated here automatically.
  for (const topic of GUIDES_TOPIC_PAGE_IDS) {
    staticModByRoute.set(`/guides/${topic}`, guidesMax);
  }
  // Guides category axis (/guides/<category>/ and /guides/<category>/<topic>/).
  // Same rule as the topic channels: dated by the guides collection's freshest
  // edit, because what the page lists is drawn from that collection. Pages the
  // builder marked noindex never reach the sitemap (filtered above), so dating
  // them here costs nothing.
  for (const category of GUIDE_CATEGORY_IDS) {
    staticModByRoute.set(`/guides/${guideCategoryRouteSlug(category)}/`, guidesMax);
    for (const topic of GUIDE_TOPIC_IDS) {
      staticModByRoute.set(`/guides/${guideCategoryRouteSlug(category)}/${topic}/`, guidesMax);
    }
  }
  for (const category of ["brand_news", "industry", "new_product", "science"]) {
    staticModByRoute.set(`/news/${category}`, newsMax);
  }
  staticModByRoute.set("/reviews/single", evalsMax);
  staticModByRoute.set("/reviews/compare", evalsMax);
  // Pages whose content is generated from a src/data module rather than the
  // CMS. They hit the hyphenated prefix rules below by accident, and the
  // prefix date is the date the *family* was introduced, not the date this
  // page changed — so a rewrite of the recall record or the size chart left
  // the sitemap advertising 2026-10-23. The table wins over the prefix rules.
  //
  // `check:staticpagelastmod` compares each declared date against the last
  // commit that touched its `sources`, so this cannot quietly go stale: edit
  // the data, forget the date, CI names the file and the date to use.
  const dataPageLastmod: Array<{ route: string; lastmod: string; sources: string[] }> = JSON.parse(
    readFileSync(path.join(process.cwd(), "scripts", "static-page-lastmod.json"), "utf8"),
  );
  for (const entry of dataPageLastmod) {
    staticModByRoute.set(entry.route, `${entry.lastmod}T00:00:00.000Z`);
    staticOwnedRoutes.add(entry.route);
  }

  // Static asset pages (the 47 cluster pages) have no CMS record, so their
  // lastmod comes from the source data file that produced them. These dates
  // are the real last-content-change dates of those files (2026-10-23 / -24);
  // bump them when the family is edited — never fake them forward. A title or
  // description edit counts: it changes what the SERP shows, and CMS pages
  // already move their date on the same kind of edit. A change to the shared
  // shell does not count — that is what `sources` is for in the declared table.
  // A page that needs its own honest date goes to scripts/static-page-lastmod.json
  // instead of dragging the whole family forward.
  const ASSET_FAMILY_LASTMOD: Array<{ prefix: string; lastmod: string }> = [
    { prefix: "/balance-bike-", lastmod: "2026-10-23T00:00:00.000Z" },
    { prefix: "/kids-bike-", lastmod: "2026-10-23T00:00:00.000Z" },
    { prefix: "/kids-scooter-", lastmod: "2026-10-23T00:00:00.000Z" },
    { prefix: "/kids-ride-on-", lastmod: "2026-10-24T00:00:00.000Z" },
    { prefix: "/kids-tricycle-", lastmod: "2026-10-24T00:00:00.000Z" },
    { prefix: "/kids-stroller-", lastmod: "2026-10-24T00:00:00.000Z" },
  ];
  // Family landing + topic pages: /balance-bike/, /kids-scooter-by-age/, etc.
  // Real last content change: the 2026-11-08 regroup into five product families.
  // Bump only when hub content really changes — never fake it forward.
  const FAMILY_HUB_LASTMOD = "2026-11-07T20:01:05.000Z";
  const FAMILY_HUB_PREFIXES = [
    "balance-bike",
    "kids-bike",
    "kids-scooter",
    "kids-stroller",
    "kids-tricycle",
    "kids-ride-on",
    "baby-stroller",
    "twin-stroller",
    "foldable-electric-scooter",
    "kids-dirt-bike",
    "kids-electric-scooter",
  ];
  for (const page of pages) {
    if (staticModByRoute.has(page.route) || modByRoute.has(page.route)) continue;
    const family = ASSET_FAMILY_LASTMOD.find((entry) => page.route.startsWith(entry.prefix));
    if (family) {
      staticModByRoute.set(page.route, family.lastmod);
      staticOwnedRoutes.add(page.route);
    } else if (FAMILY_HUB_PREFIXES.some((f) => page.route === `/${f}/` || page.route.startsWith(`/${f}`))) {
      // Family landing + topic pages (/balance-bike/, /kids-scooter-by-age/, …):
      // these are the 20 category hubs the audit found missing lastmod. Their
      // real last content change is the 2026-11-08 regroup into five product
      // families (front commit), so that date is the honest lastmod — bump it
      // only when the hub content really changes, never fake it forward.
      staticModByRoute.set(page.route, FAMILY_HUB_LASTMOD);
      staticOwnedRoutes.add(page.route);
    }
  }
  // The public recall record is generated from src/data/safetyRecallRecord.ts
  // (last changed 2026-10-24).
  staticModByRoute.set(RECALL_SAFETY_PATH, "2026-10-24T00:00:00.000Z");
  staticOwnedRoutes.add(RECALL_SAFETY_PATH);
  for (const route of [
    "/transparency/testing-methodology/",
    "/transparency/certification-lab-notes/",
    "/transparency/disclaimer/",
    "/transparency/privacy-policy/",
    "/transparency/terms/",
    "/transparency/search-data/",
    "/transparency/review-count-integrity/",
    "/transparency/editorial-team/",
  ]) {
    staticModByRoute.set(route, TRANSPARENCY_LASTMOD);
    staticOwnedRoutes.add(route);
  }
  // Content-change FLOOR for CMS-backed routes (2026-12-26).
  //
  // A CMS-backed page's lastmod comes from the row's updatedAt, which only
  // moves when someone re-saves the record. Code-rendered content that was
  // added to every page of a family by a front deploy — the 2026-12-21 review
  // FAQ + score table, the product FAQ age/weight copy fixes, the Besrey merge
  // — never touches those rows, so the sitemap kept advertising 2026-09-27 /
  // 2026-10-25 while the HTML was materially different. Google's only signal
  // for "is this worth refetching" is <lastmod>, and it said no.
  //
  // This table is a FLOOR, not a replacement: mod stays max(record, floor), so
  // a later CMS edit still moves the date forward and a date can never regress.
  // It is declared next to the files that caused the change and checked
  // against git (scripts/check-static-page-lastmod.mjs audits both tables), so
  // a stale floor fails the build's static gate instead of silently shipping.
  const contentFloorEntries: Array<{ id: string; lastmod: string; routes: string[]; sources: string[] }> = JSON.parse(
    readFileSync(path.join(process.cwd(), "scripts", "content-change-lastmod.json"), "utf8"),
  );
  const contentFloorByRoute = new Map<string, string>();
  for (const entry of contentFloorEntries) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.lastmod)) {
      throw new Error(`content-change-lastmod: ${entry.id} lastmod ${JSON.stringify(entry.lastmod)} is not YYYY-MM-DD`);
    }
    const floorIso = `${entry.lastmod}T00:00:00.000Z`;
    for (const route of entry.routes || []) {
      if (contentFloorByRoute.has(route)) {
        throw new Error(`content-change-lastmod: route ${route} is listed by more than one entry (${entry.id})`);
      }
      contentFloorByRoute.set(route, floorIso);
    }
  }
  const sitemapRouteSet = new Set<string>();
  const sitemapModByRoute = new Map<string, string | null>();
  const sitemapUrls = pages
    .filter((page) => !page.noindex)
    // Product detail pages are IN the sitemap again (goal change 2026-12-18:
    // "大量出词" — maximise the number of queries that get impressions in GSC).
    // The 2026-11-10 operator decision excluded them as "crawl noise"; the
    // 2026-12-18 audit reversed it on evidence: 83 of these pages produced 636
    // impressions in the peak week (12.4% of the page-dimension total, 17% of
    // the 487 pages with any impression) and 2 clicks even while absent from
    // the sitemap, and 55 of 140 URL-Inspection samples were "URL is unknown to
    // Google" (39%). They are ~900-word pages with their own Product schema,
    // unique titles and inbound links from the category hubs; leaving 140 of
    // them out of the index file is the single largest discovery gap on the
    // site. Category hubs keep their higher priority.
    .map((page) => {
      // A /zh page is the same document in the other language, so it inherits
      // the English route's lastmod and priority tier.
      const enRoute = page.route.startsWith("/zh/") ? page.route.slice(3) : page.route;
      const mod =
        modByRoute.get(page.route) ??
        modByRoute.get(enRoute) ??
        staticModByRoute.get(page.route) ??
        staticModByRoute.get(enRoute) ??
        null;
      // The floor applies after resolution, on purpose: a CMS row's updatedAt
      // wins over staticModByRoute, so putting a CMS-backed route in the
      // static table alone would have had no effect. max() keeps real record
      // edits moving the date forward and never lets it regress.
      const floor = contentFloorByRoute.get(page.route) ?? contentFloorByRoute.get(enRoute) ?? null;
      const modAfterFloor = floor && (!mod || mod < floor) ? floor : mod;
      sitemapModByRoute.set(page.route, modAfterFloor);
      const loc = `${PUBLIC_SITE_BASE}${page.route === "" ? "/" : page.route}`;
      sitemapRouteSet.add(new URL(loc).pathname);
      const lastmodXml = modAfterFloor ? `<lastmod>${escapeHtml(modAfterFloor)}</lastmod>` : "";
      const priorityXml = `<priority>${sitemapPriority(enRoute).toFixed(1)}</priority>`;
      // Image sitemap entry (Google Image Search reads these). The cover is the
      // same square asset the page renders and its og:image points at.
      const imageXml = page.image
        ? `<image:image><image:loc>${escapeHtml(page.image)}</image:loc><image:title>${escapeHtml(page.title)}</image:title></image:image>`
        : "";
      return `<url><loc>${escapeHtml(loc)}</loc>${lastmodXml}${priorityXml}${imageXml}</url>`;
    })
    .join("");
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${sitemapUrls}</urlset>\n`;
  // The sitemap is a second WRITE POINT that carries the site identity: its
  // <image:title> values come from page.title, which can embed the legacy brand
  // even after every HTML file is rewritten. Routing the finished XML through
  // the same rewriter keeps the two outputs from drifting (the 2026-11-27
  // migration left 10 old-brand image titles behind while all 547 HTML files
  // were clean). The media subdomain is untouched by the origin rule.
  const sitemapAfter = applySiteOriginToHtml(sitemapXml);
  await writeFile(path.join(distDir, "sitemap.xml"), sitemapAfter, "utf8");

  // public/robots.txt is copied verbatim by Vite and carries the DEFAULT origin
  // in its `Sitemap:` directive. Pages serves this static file in preference
  // to the Worker's dynamic robots handler, so rewrite it here at the same
  // origin source as the sitemap — otherwise a migrated domain advertises the
  // old domain's sitemap (and the worker's correct value never gets used).
  const robotsPath = path.join(distDir, "robots.txt");
  if (existsSync(robotsPath)) {
    const robotsBefore = await readFile(robotsPath, "utf8");
    const robotsAfter = applySiteOriginToHtml(robotsBefore);
    if (robotsAfter !== robotsBefore) await writeFile(robotsPath, robotsAfter, "utf8");
  }

  // Report what was WRITTEN, not what was considered. The old line printed
  // `pages.length`, which counts every prerendered page including the noindex
  // composites and the excluded product details — so it read 537 while the file
  // held 350, and every "sitemap gained N URLs" check that trusted the log was
  // off by the size of the noindex set. sitemapUrls is the emitted string, so
  // counting its <url> elements is the honest number.
  const sitemapCount = (sitemapUrls.match(/<url>/g) || []).length;
  console.log(`[prerender] sitemap.xml: ${sitemapCount} URL(s) written (${pages.length - sitemapCount} page(s) excluded: noindex).`);

  // Manifest of the routes that have no CMS record, so the Worker can publish
  // them (its D1 scan never sees them). The old proxy — "the entry has no
  // <lastmod>" — stopped working once the static pages got honest lastmods
  // from their source files, so the set is written explicitly here and read
  // by scripts/sync_sitemap_paths_to_worker.mjs.
  const workerPublishedRoutes = new Set<string>([
    "",
    "/products",
    "/reviews",
    "/guides",
    "/news",
    "/about",
    "/zh/guides",
    "/zh/news",
    ...PRODUCT_CATEGORY_PAGES.map((meta) => `/products/${meta.slug}/`),
    ...filterPages.map((page) => page.route),
    // The guides category axis is deliberately NOT listed here, unlike
    // filterPages above. This set means "routes the Worker publishes from its
    // own sources" (the D1 scan plus FILTER_LIST_PATHS); anything left over goes
    // into sitemap-static-paths.json so the Worker can publish it anyway, since
    // its D1 scan will never see a prerendered asset route. A category page is
    // exactly that -- no CMS row describes /guides/stroller/ -- so listing it
    // here would silently drop all 12 indexable routes out of the live sitemap
    // while the dist sitemap still advertised them. That divergence is what
    // check:workerparity exists to catch, and it did.
    ...guideDetailPages.map((page) => page.route),
    ...newsDetailPages.map((page) => page.route),
    ...zhGuideDetailPages.map((page) => page.route),
    ...zhNewsDetailPages.map((page) => page.route),
    ...evaluationDetailPages.map((page) => page.route),
    ...productDetailPages.map((page) => page.route),
  ]);
  const staticNoCmsPaths = pages
    .filter((page) => !page.noindex)
    .map((page) => page.route)
    .filter((route) => !workerPublishedRoutes.has(route));
  await writeFile(
    path.join(distDir, "sitemap-static-paths.json"),
    JSON.stringify(staticNoCmsPaths, null, 2),
    "utf8",
  );
  console.log(`[prerender] sitemap-static-paths.json: ${staticNoCmsPaths.length} route(s) without a CMS record.`);

  // The dates this build assigned to every statically-dated route. Written as
  // its own manifest because the Worker used to keep a second, hand-written
  // copy of the same dates (ASSET_FAMILY_LASTMOD / FAMILY_HUB_LASTMOD /
  // TRANSPARENCY_LASTMOD) and drifted from it silently: both copies looked
  // correct, only the shipped one was short. scripts/sync_sitemap_paths_to_worker.mjs
  // turns this map into the Worker's STATIC_PATH_LASTMOD, so the live sitemap
  // cannot date a static page differently from dist.
  const staticLastmodByRoute: Record<string, string> = {};
  for (const route of [...staticOwnedRoutes].sort()) {
    const mod = staticModByRoute.get(route);
    if (!mod) continue;
    if (!sitemapRouteSet.has(route)) {
      // A route this repo dates but the build did not publish (retired, noindex)
      // would be a claim about a URL nobody serves — say so instead of letting
      // the manifest carry it silently.
      throw new Error(`static-page-lastmod: ${route} is dated but not in this build's sitemap`);
    }
    staticLastmodByRoute[route] = mod;
  }
  await writeFile(
    path.join(distDir, "sitemap-static-lastmod.json"),
    JSON.stringify(staticLastmodByRoute, null, 2),
    "utf8",
  );
  console.log(`[prerender] sitemap-static-lastmod.json: ${Object.keys(staticLastmodByRoute).length} static route(s) dated.`);

  // The dates this build emitted after applying the content-change floor. The
  // Worker rebuilds its CMS-row lastmod from D1 (a row's updatedAt, which the
  // floor deliberately overrides), so it cannot recompute these itself and
  // must be handed the same resolved map. Written as every route the floor
  // actually moved; check:workerparity compares the two sides on these.
  const contentFloorLastmodByRoute: Record<string, string> = {};
  for (const [route, floor] of contentFloorByRoute) {
    const resolved = sitemapModByRoute.get(route);
    const unfloored = modByRoute.get(route) ?? staticModByRoute.get(route) ?? null;
    // Only routes the floor actually moved: a route whose record date is
    // already later than the floor keeps its own date and must not be exported
    // as a floor claim.
    if (resolved && floor && (!unfloored || unfloored < floor)) {
      contentFloorLastmodByRoute[route] = resolved;
    }
  }
  for (const entry of contentFloorEntries) {
    for (const route of entry.routes || []) {
      if (!sitemapRouteSet.has(route)) {
        throw new Error(`content-change-lastmod: ${route} (${entry.id}) is declared but not in this build's sitemap`);
      }
    }
  }
  await writeFile(
    path.join(distDir, "sitemap-content-floor-lastmod.json"),
    JSON.stringify(contentFloorLastmodByRoute, null, 2),
    "utf8",
  );
  console.log(`[prerender] sitemap-content-floor-lastmod.json: ${Object.keys(contentFloorLastmodByRoute).length} route(s) raised by the content-change floor.`);

  // Publish the resolved reference-cluster list alongside the build. The
  // content guard reads it instead of hardcoding the old asset-page set, so it
  // keeps checking the topology that actually shipped — including any order,
  // wording or target the CMS configured.
  await mkdir(path.join(distDir, "data"), { recursive: true });
  await writeFile(
    path.join(distDir, "data", "reference-cluster.json"),
    JSON.stringify(referenceCluster, null, 2),
    "utf8",
  );

  // Which routes actually have a /zh edition — the single source the SPA's
  // language toggle and its hreflang emitter must agree with.
  //
  // The prerender already knows: it builds a Chinese hub for both families and
  // a Chinese article only when the record carries a translated title + body
  // (hasZhBody above). The SPA used to guess from the first URL segment alone,
  // so it declared en/zh/x-default alternates for every guides/news route —
  // including topic and news CHANNEL pages, the guides category axis, and every
  // composite page, none of which has a /zh file. Those annotations pointed at
  // URLs the site never built, which is the failure that earns the entire set
  // being ignored rather than just the bad member.
  //
  // Emitting the list is what makes the two sides provably equal instead of
  // tentatively equal: scripts/sync_zh_routes_to_front.mjs turns it into
  // src/lib/zhRoutes.generated.ts, and scripts/check-hreflang.mjs compares that
  // module against dist route by route.
  const zhRoutePaths = [
    "/zh/guides",
    "/zh/news",
    // The five category hubs (M4, 2026-12-31) are listing pages, not CMS
    // records, so they are not in zhGuideDetailPages; without them here the
    // SPA's hasZhVariant() would treat a live /zh/guides/stroller/ as a
    // soft-404 and rewrite its head to the not-found document on hydration.
    ...zhGuidesCategoryPages.map((page) => page.route),
    ...zhGuideDetailPages.map((page) => page.route),
    ...zhNewsDetailPages.map((page) => page.route),
  ].sort();
  await writeFile(
    path.join(distDir, "data", "zh-routes.json"),
    JSON.stringify(zhRoutePaths, null, 2),
    "utf8",
  );
  console.log(`[prerender] zh-routes.json: ${zhRoutePaths.length} route(s) with a Chinese edition.`);

  // Legacy URL family 301s (P0-2): underscore/id-form category directories and
  // the abolished /products/other/ bucket point at the kebab-case family.
  //
  // The Worker owns these rules in production — Cloudflare caps `_redirects`,
  // the Worker's route table has no budget — but the map is still computed
  // here, from the same CMS data, and published as dist/data/legacy-redirects.json
  // so the two repos cannot drift. scripts/sync_redirects_to_worker.mjs mirrors
  // it into backend/api/worker/src/legacyRedirects.generated.ts; re-run it after
  // any catalogue change and redeploy the Worker.
  const LEGACY_CATEGORY_301S: Array<[string, string]> = [
    ["/products/balance_bike", "/products/balance-bikes/"],
    ["/products/stroller", "/products/strollers/"],
    ["/products/kids_bikes", "/products/kids-bikes/"],
    ["/products/kids_scooters", "/products/kids-scooters/"],
    ["/products/scooters", "/products/kids-scooters/"],
    ["/products/electric_vehicles", "/products/electric-cars/"],
    ["/products/electric_car", "/products/electric-cars/"],
    ["/products/car_seat", "/products/safety-seats/"],
    ["/products/safety_seat", "/products/safety-seats/"],
    ["/products/kids_tricycles", "/products/kids-tricycles/"],
    ["/products/other", "/products/"],
  ];
  // Pages that moved home rather than being retired. Exact-only by design:
  // these must not become prefix rules, because the Worker expands a prefix
  // entry into "from/* -> to/*" and there is no second page under any of these
  // paths for a wildcard to catch — a prefix rule would only widen a rule that
  // is meant to move exactly one URL.
  const REHOMED_PAGE_301S: Array<[string, string]> = [
    // 2026-12-14: cannibalisation merge — declared in src/data/mergedReviewPages.ts.
    ...MERGED_PRODUCT_REVIEW_REDIRECTS.map(([from, to]) => [from, to] as [string, string]),
    // 2026-12-21: three review titles named the wrong product (or stopped
    // mid-phrase) while the body reviewed a different listing: "Graco Ultra
    // Air" on the Graco Ready2Jet, "Jeep Alterrain" on the Jeep Cross-Country
    // Sport Plus Jogger, and a truncated "Chicco Bravo Trio stroller reviews
    // with comprehensive". The CMS titles are corrected now; the route is
    // slugged from the title, so the old URLs keep answering with exact 301s.
    // Targets are file routes (no trailing slash).
    [
      "/reviews/single/graco-ultra-air-travel-stroller-reviews",
      "/reviews/single/graco-ready2jet-travel-stroller-review",
    ],
    [
      "/reviews/single/best-jogging-stroller-review-with-jeep-alterrain",
      "/reviews/single/jeep-cross-country-jogging-stroller-review",
    ],
    [
      "/reviews/single/chicco-bravo-trio-stroller-reviews-with-comprehensive",
      "/reviews/single/chicco-bravo-trio-travel-system-review",
    ],
    // 2026-10-22: the /safety/ level is gone; the recall record now sits with
    // the other risk-topic pages. It is the thickest page on the site and the
    // whole site links to it, so the old URL has to keep answering.
    //
    // Keyed without the trailing slash even though the retired URL was a
    // directory index. sync_redirects_to_worker.mjs documents the whole table
    // as no-trailing-slash, and the Worker's resolveLegacyRedirect strips the
    // slash before lookup, so a keyed-with-slash entry can never match and the
    // old URL 404s instead of 301ing. The slash form still reaches the Worker
    // because the route pattern below is emitted for both shapes.
    [LEGACY_RECALL_SAFETY_PATH.replace(/\/+$/, ""), RECALL_SAFETY_PATH],
    // 2026-10-22: /evaluations was an alias of the reviews tab — same route
    // state, same component, same TDK, two URLs. It was never prerendered, so
    // it only answered 200 because public/_redirects carried a bare-root
    // rewrite for it. The rewrite is gone; keep the URL itself alive with a
    // 301 so anything that indexed it (or bookmarked it) still lands on the
    // reviews page.
    //
    // Target "/reviews", not "/reviews/": the reviews page is a file route, and
    // a file route's canonical URL has no trailing slash (the slash form
    // 308-redirects to it).
    ["/evaluations", "/reviews"],
    // 2026-10-27: /transparency/testing_methodology was the original
    // underscore-cased URL for the testing-methodology transparency page; the
    // canonical is now /transparency/testing-methodology/ (trailing slash, the
    // no-slash form 308-redirects to it). Keep the old underscore URL alive
    // with a 301 so anything indexed/bookmarked under it lands on canonical.
    ["/transparency/testing_methodology", "/transparency/testing-methodology/"],
    // 2026-11-13 (S8): the 20 thin category pillars (300-600 words, zero
    // product links, self-canonical) are retired into the seven directory hubs
    // that already carry the catalogue and the inbound links. Two self-canonical
    // URLs competing for one query is the cannibalisation pattern Google settles
    // by ranking neither.
    //
    // The map lives in src/data/categoryGuides.ts beside the guides themselves,
    // so the retirement is declared once and read by the prerender, the SPA and
    // the guards. Exact-only by design — same as the entries above, because a
    // prefix rule here would swallow the asset pages that must survive
    // (/kids-bike-by-age/, /kids-bike-price/, /kids-bike-size-chart/, ...).
    ...RETIRED_CATEGORY_GUIDE_REDIRECTS.map(([from, to]) => [from, to] as [string, string]),
    // 2026-11-13 (S4): the CMS stability guide duplicated /balance-bike-stability/
    // — two self-canonical URLs, ~30% vocabulary overlap, the same measurement-gap
    // framing and the same Gotrax 5.1-inch case study. GSC was crediting the
    // homepage and the category hub for "stable track balance bike" instead of
    // either stability URL. The guide's two unique sections were merged into the
    // asset page first, so the 301 hands over a superset rather than losing copy.
    //
    // Declared in src/data/balanceBikeStability.ts beside the page it feeds, so
    // the retirement is stated once and read by the prerender, the SPA and the
    // guards. Exact-only by design — /guides/scenario/ is still a live channel
    // page and a prefix rule here would swallow it.
    ...RETIRED_STABILITY_GUIDE_PATHS.map(([from, to]) => [from, to] as [string, string]),
  ];
  // 2026-10-22: pull-along wagons and playards were historically published
  // under /products/strollers/ (the live build predates the kebab-case re-home
  // that now routes them elsewhere). A rebuild would move their URLs and orphan
  // the rankings they already earned, so keep the old strollers URLs alive with
  // exact 301s to their CURRENT detail page.
  //
  // The target must be resolved, never assumed. This used to be hardcoded to
  // /products/kids-tricycles/<id> on the 2026-10 note that the re-home went to
  // kids-tricycles; when the physical catalogue later split that bucket into
  // kids-wagons / kids-playards / kids-ride-ons, the hardcoded targets stopped
  // existing. The other-bucket rule two lines below resolves its target with
  // productDetailSlugDir(), so the SAME product id got two different answers,
  // and the /products/strollers/ form — the one the old sitemap published and
  // the old domain still 301s into — landed on a 404. Measured live 2026-11-29:
  //   /products/strollers/playard-b07964sfw4 -> kids-tricycles/... -> 404
  //   /products/other/playard-b07964sfw4     -> kids-playards/...  -> 200
  // One unresolved string was the whole difference. Resolution now goes through
  // the one resolver that the detail pages themselves use.
  const STROLLER_REHOMED_ID_PREFIXES = new Set(["kids_pull_along_wagons", "playard"]);
  const strollerRehomedRedirects: Array<[string, string]> = cmsProductsFull
    .filter((product) => STROLLER_REHOMED_ID_PREFIXES.has(String(product.id || "").split("-")[0]))
    .map((product) => {
      const id = cmsRouteSegment(product.id);
      return [
        `/products/strollers/${id}`,
        `/products/${productDetailSlugDir(product)}/${id}`,
      ] as [string, string];
    });
  const legacyExactRedirects: Array<[string, string]> = [
    // Re-homed legacy "other" bucket details need per-product targets.
    ...cmsProductsFull
      .filter((product) => resolveProductCategoryIdFull(product) === "other")
      .map((product) => {
        const id = cmsRouteSegment(product.id);
        return [`/products/other/${id}`, `/products/${productDetailSlugDir(product)}/${id}`] as [string, string];
      }),
    ...strollerRehomedRedirects,
    ...LEGACY_CATEGORY_301S,
    ...REHOMED_PAGE_301S,
  ];
  // Wildcard only where id segments map 1:1; the abolished /products/other/
  // bucket deliberately has no fallback so unknown paths hit the SPA shell
  // (hydrated noindex) instead of a misleading redirect.
  const legacyPrefixRedirects = LEGACY_CATEGORY_301S.filter(([, to]) => to !== "/products/");

  // Guides category-axis rename (2026-11-25): /guides/<cms id>/ ->
  // /guides/<reader-facing slug>/. The four renamed categories are 1:1 prefix
  // families — the segment is the only thing that changed, so every composite
  // beneath it keeps its remainder. Source of truth for both sides is
  // LEGACY_GUIDE_CATEGORY_ROUTE_SLUGS in guidesCategoryTopic.ts, so the front's
  // redirect table and this one cannot disagree about which segments are old.
  //
  // Only the four RENAMED ids appear: `stroller` kept its segment, and routing
  // such a prefix into itself would make the Worker redirect a URL to the URL
  // it was already on.
  //
  // Published under their own key, NOT merged into `prefix` above, because the
  // two families do not share a URL shape and the Worker has to expand them
  // differently:
  //
  //   - product families are FILE routes — /products/<cat>/<id> has no
  //     trailing slash, and the remainder is a filename;
  //   - guide category children are DIRECTORY indexes — /guides/<cat>/<topic>/
  //     always carries the trailing slash, and that slash is the canonical URL.
  //
  // Folding both into one table means one of them gets the wrong shape, which
  // is exactly what shipped on 2026-11-25: every composite 301'd to its
  // no-slash form and then took a second 308 hop back to the slash. Hence the
  // targets here carry the trailing slash and the Worker expands this table by
  // appending one (see resolveLegacyRedirect).
  const guideCategoryPrefixRedirects: Array<[string, string]> = LEGACY_GUIDE_CATEGORY_ROUTE_SLUGS.map(
    ([from, to]) => [`/guides/${from}`, `/guides/${to}/`],
  );

  // Ladder fallback for records withheld from the catalogue (2026-11-29).
  //
  // hasConsistentProductCategory() drops a row when its categoryId disagrees
  // with its id prefix, and it sits on the ONE gate that decides which products
  // get a page. 33 published rows sat behind that gate: no detail page, no hub
  // entry, and — because nothing else knew about them — no redirect either. On
  // the old domain they answered 404 too, so the migration did not cause the
  // 404s, it just made them permanent.
  //
  // These rules are DERIVED from "which records got a detail page and which did
  // not", not hand-maintained. The moment a row becomes publishable its detail
  // page appears and the redirect for that id disappears by itself, which is
  // the only way a table like this stays honest.
  //
  // Target is the registry hub of the row's own kind (id prefix, corroborated
  // by the scrape directory its image lives in — that directory records the
  // category the scraper saw, an independent fact from the categoryId the
  // broken field carries). The destination is a hub rather than a detail page
  // precisely because no detail page exists: pointing at a guessed detail page
  // would be the same 404 with extra steps.
  const catalogueWithheldRedirects: Array<[string, string]> = [];
  {
    const emittedIds = new Set<string>();
    for (const page of productDetailPages) {
      emittedIds.add(String(page.route).split("/").pop() || "");
    }
    const hubSlugs = new Set(PRODUCT_CATEGORY_PAGES.map((meta) => meta.slug));
    const slugForCategoryId: Record<string, string> = {
      stroller: "strollers",
      strollers: "strollers",
      balance_bike: "balance-bikes",
      kids_bikes: "kids-bikes",
      kids_scooters: "kids-scooters",
      electric_vehicles: "electric-cars",
      electric_car: "electric-cars",
      car_seat: "safety-seats",
      kids_tricycles: "kids-tricycles",
      kids_push_ride_ons: "kids-ride-ons",
      kids_pull_along_wagons: "kids-wagons",
      playard: "kids-playards",
    };
    for (const product of cmsProducts as CmsProductFull[]) {
      const id = cmsRouteSegment(product.id);
      // Merged rows (product URL 301'd into a review) already have a curated
      // exact rule to that review — skip them here so one product id never
      // resolves to two destinations (the parity guard asserts one target per id).
      if (!id || emittedIds.has(id) || isPrunedProduct(product.id) || isMergedProductId(product.id)) continue;
      const idPrefix = String(product.id || "").split("-")[0].toLowerCase();
      const targetSlug = slugForCategoryId[idPrefix];
      if (!targetSlug || !hubSlugs.has(targetSlug)) continue;
      const sourceCategories = new Set(
        [idPrefix, String(product.categoryId || product.category || "").toLowerCase()].filter(Boolean),
      );
      // The scrape directory, when present, is a third independent source path.
      const scrapeDir = /scrape_store\/([a-z_]+)\//.exec(String(product.imageUrl || ""))?.[1];
      if (scrapeDir) sourceCategories.add(scrapeDir);
      for (const category of sourceCategories) {
        const dir = slugForCategoryId[category] || category.replace(/_/g, "-");
        // Only the directory that ACTUALLY serves this row may be left alone.
        // "Skip the correct-kind directory" is wrong: the row has no page
        // anywhere, and the reader-facing link that gets rendered for it points
        // at that correct-kind directory (the detail-link resolver maps the id
        // prefix first). Skipping it would leave the one URL real pages link to
        // as the only uncovered 404 in the family.
        const servedHere = emittedIds.has(id) && dir === targetSlug;
        if (servedHere) continue;
        catalogueWithheldRedirects.push([`/products/${dir}/${id}`, `/products/${targetSlug}/`]);
      }
    }
  }

  // Retired listings (2026-12-27): 53 rows that were live (23 detail pages) or
  // withheld-with-a-301 (30 rows, 60 candidate URLs) were flipped to
  // `status: unavailable` in the CMS. The snapshot only carries published rows,
  // so the loop above sees none of them and their 301s would vanish with the
  // next sync — turning every retired product URL into a 404. The committed
  // registry records the exact pairs the previous build published; it only ADDS
  // pairs for ids that are not published now (a row republished later keeps its
  // own page), and never overrides a rule the live catalogue already derived.
  {
    const retiredPath = path.resolve("scripts", "retired-product-redirects.json");
    if (existsSync(retiredPath)) {
      const retired = JSON.parse(readFileSync(retiredPath, "utf8")) as { pairs?: [string, string][] };
      const publishedIds = new Set((cmsProducts as CmsProductFull[]).map((p) => cmsRouteSegment(String(p.id || ""))));
      const existingFrom = new Set(catalogueWithheldRedirects.map(([from]) => from));
      for (const pair of retired.pairs || []) {
        const from = String(pair?.[0] || "").trim();
        const to = String(pair?.[1] || "").trim();
        const id = from.split("/").pop() || "";
        if (!from.startsWith("/products/") || !to.startsWith("/products/") || !id) continue;
        if (publishedIds.has(id) || existingFrom.has(from)) continue;
        catalogueWithheldRedirects.push([from, to]);
        existingFrom.add(from);
      }
    }
  }

  await mkdir(path.join(distDir, "data"), { recursive: true });
  await writeFile(
    path.join(distDir, "data", "legacy-redirects.json"),
    `${JSON.stringify(
      {
        exact: Object.fromEntries(legacyExactRedirects),
        // 1:1 families over FILE routes: the remainder is a filename and is
        // appended verbatim, so `/products/stroller/<id>` -> `/products/strollers/<id>`.
        prefix: legacyPrefixRedirects,
        // 1:1 families over DIRECTORY indexes: every child URL ends in a slash
        // and the slash is the canonical form, so the remainder is appended and
        // then terminated. Kept in its own key because one expansion rule
        // cannot be right for both shapes.
        prefixDir: guideCategoryPrefixRedirects,
        // Absolute per-id rules for rows the catalogue gate withheld. Kept in
        // their own key so the parity guard can tell a derived fallback from a
        // curated 1:1 family rule.
        withheld: catalogueWithheldRedirects,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  console.log(
    `[prerender] legacy-redirects.json: ${legacyExactRedirects.length} exact + ` +
      `${legacyPrefixRedirects.length} file prefix + ${guideCategoryPrefixRedirects.length} directory prefix + ` +
      `${catalogueWithheldRedirects.length} withheld-record fallback rule(s) (owned by the Worker).`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
