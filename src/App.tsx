import { useState, useEffect, useRef, FormEvent, useMemo, lazy, Suspense, type MouseEvent as ReactMouseEvent } from "react";
import { lazySection } from "./lib/lazySection";
import { isStaticDocument, STATIC_LANG_HREF } from "./lib/staticDocument";
import BrandMark from "./components/BrandMark";
import StaticHeaderNav from "./components/StaticHeaderNav";
import {
  Baby,
  ShieldCheck,
  Send,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  Globe,
  Award,
  BookOpen,
  Search,
  Scale,
  LogOut,
  Settings as SettingsIcon,
  Maximize2,
  ThumbsUp,
  ThumbsDown,
  ChevronRight,
  ChevronLeft,
  Twitter,
  Youtube,
  Music,
  X,
  ArrowUp
} from "lucide-react";
import { guideArticles } from "./data/guidesData";
import { newsArticles } from "./data/newsData";
import { ChildProfile, Product, ChatMessage, CMSSettings, Evaluation, CMSPageConfig } from "./types";

// Import translations
import { translations, translateProduct, translateNewsArticle, translateGuideArticle, getCurrencyData } from "./lib/translate";
import { formatWeight, formatHeight } from "./lib/units";
import { resolveProductImages, normalizeMediaUrl } from "./lib/productImages";
import { firstPartyMediaUrl, responsiveImageFor } from "./lib/responsiveImages";
import { getProductDisplayTitle, getProductImageAlt, getProductsPageSeoTitle } from "./lib/productSeoText";
import { productPageOverride } from "./lib/productPageOverrides";
import { productCategoryPath, productDetailPath, productCategoryUrlSlug, productDetailUrlSlug } from "./lib/productCategoryPaths";
import { buildProductFaqsFromDisplayFields, faqPageSchema, FAQ_MIN_QUESTIONS } from "./lib/productFaq";
import { ABOUT_FAQS, ABOUT_FAQS_ZH } from "./lib/pageFaq";
import { resolveProductBrand } from "./lib/productBrand";
import { getHubContent, hubClusterGroup, hubReferenceCards } from "./lib/productHubContent";
import { hubGuideCards, HUB_GUIDE_HEADINGS } from "./lib/hubGuideLinks";

/**
 * Is this the static homepage document?
 *
 * The homepage ships as a static document (src/ssr/home-entry.tsx renders
 * the REAL React homepage at build time), because that is the only shape
 * that clears audit items 23 and 24. The document has no React, so the
 * header's controls become links. See src/lib/staticDocument.ts.
 *
 * Read once at module scope: the build sets the flag before this module
 * is imported, and it never changes afterwards. In the browser bundle the
 * flag is never set, so every branch below takes the SPA path and the
 * browser build behaves exactly as it did before.
 */
const STATIC_DOCUMENT = isStaticDocument();

/** The brand mark: a div in the SPA, a link in the document. */
const LogoTag = (STATIC_DOCUMENT ? "a" : "div") as any;

/** Mirrors PRODUCT_COMPARE_HUB_BY_SLUG in scripts/prerender-pages.ts (P1-2). */
const PRODUCT_COMPARE_HUB_BY_SLUG: Record<string, string> = {
  "balance-bikes": "/reviews/compare/balance-bike-top-picks-compare",
  "kids-scooters": "/reviews/compare/kids-scooter-parent-picks-compare",
  "kids-bikes": "/reviews/compare/toddler-bike-parent-picks-compare",
};
import { evaluationSlug } from "./lib/evaluationSlug";
import { resolveProductRatingPair } from "./lib/productRating";
import { evaluationRouteSegment } from "./lib/evaluationSlug";
import { loadBatchProducts } from "./lib/loadBatchProducts";
import { loadDefaultProductsData } from "./lib/defaultProductsLoader";

import SmartImage from "./components/common/SmartImage";
import SafetyWeightCalculator from "./components/common/SafetyWeightCalculator";
import MatchingWizard from "./components/MatchingWizard";
import ProductDetailSkeleton from "./components/ProductDetailSkeleton";

const HomeSection = lazySection("./components/HomeSection", () => import("./components/HomeSection"));
const NewsSection = lazySection("./components/NewsSection", () => import("./components/NewsSection"));
const ProductsSection = lazySection("./components/ProductsSection", () => import("./components/ProductsSection"));
const EvaluationsSection = lazySection("./components/EvaluationsSection", () => import("./components/EvaluationsSection"));
const GuidesSection = lazySection("./components/GuidesSection", () => import("./components/GuidesSection"));
const AboutSection = lazySection("./components/AboutSection", () => import("./components/AboutSection"));
const AuthSection = lazySection("./components/AuthSection", () => import("./components/AuthSection"));
const DetailedProductView = lazySection("./components/DetailedProductView", () => import("./components/DetailedProductView"));
const AdminPanel = lazySection("./components/AdminPanel", () => import("./components/AdminPanel"));
const TransparencyPage = lazySection("./components/TransparencyPage", () => import("./components/TransparencyPage"));
const SafetyRecallRecord = lazySection("./components/SafetyRecallRecord", () => import("./components/SafetyRecallRecord"));
const BalanceBikeSizing = lazySection("./components/BalanceBikeSizing", () => import("./components/BalanceBikeSizing"));
const KidsBikeSizing = lazySection("./components/KidsBikeSizing", () => import("./components/KidsBikeSizing"));
const BalanceBikeSafety = lazySection("./components/BalanceBikeSafety", () => import("./components/BalanceBikeSafety"));
const BalanceBikeWeight = lazySection("./components/BalanceBikeWeight", () => import("./components/BalanceBikeWeight"));
const BalanceBikeStability = lazySection("./components/BalanceBikeStability", () => import("./components/BalanceBikeStability"));
const BalanceBikeAge = lazySection("./components/BalanceBikeAge", () => import("./components/BalanceBikeAge"));
const KidsBikeAge = lazySection("./components/KidsBikeAge", () => import("./components/KidsBikeAge"));
const KidsBikePrice = lazySection("./components/KidsBikePrice", () => import("./components/KidsBikePrice"));
const KidsBikeSafety = lazySection("./components/KidsBikeSafety", () => import("./components/KidsBikeSafety"));
const KidsBikeWeight = lazySection("./components/KidsBikeWeight", () => import("./components/KidsBikeWeight"));
const KidsBikeStability = lazySection("./components/KidsBikeStability", () => import("./components/KidsBikeStability"));
const KidsBuyerFeedback = lazySection("./components/KidsBuyerFeedback", () => import("./components/KidsBuyerFeedback"));
const KidsBikeRecalls = lazySection("./components/KidsBikeRecalls", () => import("./components/KidsBikeRecalls"));
const KidsScooterWheels = lazySection("./components/KidsScooterWheels", () => import("./components/KidsScooterWheels"));
const KidsScooterSize = lazySection("./components/KidsScooterSize", () => import("./components/KidsScooterSize"));
const KidsScooterWeight = lazySection("./components/KidsScooterWeight", () => import("./components/KidsScooterWeight"));
const KidsScooterPrice = lazySection("./components/KidsScooterPrice", () => import("./components/KidsScooterPrice"));
const KidsScooterAge = lazySection("./components/KidsScooterAge", () => import("./components/KidsScooterAge"));
const KidsScooterSafety = lazySection("./components/KidsScooterSafety", () => import("./components/KidsScooterSafety"));
const KidsScooterFeedback = lazySection("./components/KidsScooterFeedback", () => import("./components/KidsScooterFeedback"));
const KidsScooterRecalls = lazySection("./components/KidsScooterRecalls", () => import("./components/KidsScooterRecalls"));
const KidsRideOnVoltage = lazySection("./components/KidsRideOnVoltage", () => import("./components/KidsRideOnVoltage"));
const KidsRideOnWeight = lazySection("./components/KidsRideOnWeight", () => import("./components/KidsRideOnWeight"));
const KidsRideOnSize = lazySection("./components/KidsRideOnSize", () => import("./components/KidsRideOnSize"));
const KidsRideOnPrice = lazySection("./components/KidsRideOnPrice", () => import("./components/KidsRideOnPrice"));
const KidsRideOnAge = lazySection("./components/KidsRideOnAge", () => import("./components/KidsRideOnAge"));
const KidsRideOnSafety = lazySection("./components/KidsRideOnSafety", () => import("./components/KidsRideOnSafety"));
const KidsRideOnFeedback = lazySection("./components/KidsRideOnFeedback", () => import("./components/KidsRideOnFeedback"));
const KidsRideOnRecalls = lazySection("./components/KidsRideOnRecalls", () => import("./components/KidsRideOnRecalls"));
const KidsTricycleSize = lazySection("./components/KidsTricycleSize", () => import("./components/KidsTricycleSize"));
const KidsTricycleAge = lazySection("./components/KidsTricycleAge", () => import("./components/KidsTricycleAge"));
const KidsTricyclePrice = lazySection("./components/KidsTricyclePrice", () => import("./components/KidsTricyclePrice"));
const KidsTricycleWeight = lazySection("./components/KidsTricycleWeight", () => import("./components/KidsTricycleWeight"));
const KidsTricycleTypes = lazySection("./components/KidsTricycleTypes", () => import("./components/KidsTricycleTypes"));
const KidsTricycleSafety = lazySection("./components/KidsTricycleSafety", () => import("./components/KidsTricycleSafety"));
const KidsTricycleFeedback = lazySection("./components/KidsTricycleFeedback", () => import("./components/KidsTricycleFeedback"));
const KidsTricycleRecalls = lazySection("./components/KidsTricycleRecalls", () => import("./components/KidsTricycleRecalls"));
const KidsStrollerSize = lazySection("./components/KidsStrollerSize", () => import("./components/KidsStrollerSize"));
const KidsStrollerAge = lazySection("./components/KidsStrollerAge", () => import("./components/KidsStrollerAge"));
const KidsStrollerPrice = lazySection("./components/KidsStrollerPrice", () => import("./components/KidsStrollerPrice"));
const KidsStrollerWeight = lazySection("./components/KidsStrollerWeight", () => import("./components/KidsStrollerWeight"));
const KidsStrollerTypes = lazySection("./components/KidsStrollerTypes", () => import("./components/KidsStrollerTypes"));
const KidsStrollerSafety = lazySection("./components/KidsStrollerSafety", () => import("./components/KidsStrollerSafety"));
const KidsStrollerFeedback = lazySection("./components/KidsStrollerFeedback", () => import("./components/KidsStrollerFeedback"));
const KidsStrollerRecalls = lazySection("./components/KidsStrollerRecalls", () => import("./components/KidsStrollerRecalls"));
const BalanceBikeBuyerFeedback = lazySection("./components/BalanceBikeBuyerFeedback", () => import("./components/BalanceBikeBuyerFeedback"));
const BalanceBikeBudget = lazySection("./components/BalanceBikeBudget", () => import("./components/BalanceBikeBudget"));
const ComparisonDashboard = lazySection("./components/ComparisonDashboard", () => import("./components/ComparisonDashboard"));

import { getCurrentFirebaseUser, getFirebaseAuth, hasFirebaseSessionHint } from "./lib/firebase";
import {
  addBookmarkToFirestore,
  getBookmarksFromFirestore,
  getChildProfileFromFirestore,
  removeBookmarkFromFirestore,
  saveChildProfileToFirestore,
} from "./lib/firestoreService";
import { checkIsAdmin } from "./lib/cmsAuth";
import { getD1CMSSettings, getD1CMSProducts, getD1CMSEvaluations } from "./lib/cmsD1Service";
import type { ArticleSeoMeta } from "./lib/articleSeo";
import { fetchContentBundle, isScrapedContentSource } from "./lib/contentSource";
import { DEFAULT_SEO_CONFIGS, normalizeSeoConfig, SEO_TDK_LIMITS } from "./config/defaultSeo";
import { applyBrandSuffix, buildDocumentTitle, buildMetaDescription } from "./lib/documentTitle";
import { installSiteBrandRuntime } from "./lib/siteBrandRuntime";
import {
  normalizeSeoKey,
  resolveCmsRouteSeoConfig,
  publishSectionTitle,
  publishSectionDescription,
} from "./lib/cmsSectionSeo";
import {
  normalizePathname,
  normalizeCanonicalPath,
  buildCanonicalPathFromPageConfig,
  guidesCategoryCanonicalPath,
  productCategoryCanonicalPath,
  transparencyCanonicalPath,
} from "./lib/canonicalPath";
import {
  matchGuidesChannelRoute,
  guidesCompositePath,
  guidesFilterPath,
  isGuideCategoryId,
  isGuideTopicId,
  type GuideCategoryId,
} from "./lib/guidesCategoryTopic";
// Head copy for the guides category axis, shared verbatim with the prerender so
// a client-side click and a cold load cannot disagree about the same URL.
import {
  buildGuidesCategoryCopy,
  buildGuidesCompositeCopy,
} from "./lib/guidesCompositePage";
import type { GuidesTopicPageId } from "./lib/guidesTopicPages";
import {
  ZH_LANG_PREFIX,
  hasZhVariant,
  isZhPath,
  languageAlternatePath,
  stripZhPrefix,
  withZhPrefix,
} from "./lib/languageRoutes";
import { sanitizeUnsupportedClaims } from "./lib/unsupportedClaims";
import { loadGoogleAnalyticsScript, resolveGaMeasurementId, updateGoogleConsentMode } from "./lib/trackingConfig";
import {
  COOKIE_CONSENT_KEY,
  COOKIE_PREFERENCES_KEY,
  consentSignalsFor,
  readCookiePreferences,
  type CookieConsentChoice,
} from "./lib/consentState";
import { dropPrerenderedDuplicates } from "./lib/seoJsonLd";
import { normalizeEntityGraph, resolveSiteOrigin, SITE_BRAND, SITE_ORIGIN, SUPPORT_EMAIL } from "./lib/entityGraph";
import { setReferenceClusterConfig, CLUSTER_HEADINGS } from "./lib/referenceCluster";
import { buildSocialShareUrl, SOCIAL_BRAND_PATHS } from "./lib/socialShare";
import { CATEGORY_TDK_MAP, REVIEW_DETAIL_KEYWORDS, buildProductDetailKeywords } from "./lib/pageKeywords";
import { getProductSeoKeywords, getReviewSeoKeywords } from "./config/seoKeywordMap";
import { getTransparencyPageByPath, TRANSPARENCY_PAGE_PATHS, type TransparencyPageKey } from "./data/transparencyPages";
import {
  buildDatasetSchema,
  RECALL_SAFETY_PATH,
  recallSeo,
} from "./data/safetyRecallRecord";
import {
  buildSizingDatasetSchema,
  SIZING_PATH,
  sizingSeo,
} from "./data/balanceBikeSizing";
import {
  buildKidsBikeSizingDatasetSchema,
  KIDS_SIZING_PATH,
  kidsBikeSizingSeo,
} from "./data/kidsBikeSizing";
import {
  buildSafetyDatasetSchema,
  SAFETY_PATH,
  safetySeo,
} from "./data/balanceBikeSafety";
import {
  buildWeightDatasetSchema,
  WEIGHT_PATH,
  weightSeo,
} from "./data/balanceBikeWeight";
import {
  buildStabilityDatasetSchema,
  STABILITY_PATH,
  stabilitySeo,
} from "./data/balanceBikeStability";
import {
  BUDGET_PATH,
  budgetSeo,
} from "./data/balanceBikeBudget";
import {
  AGE_PATH,
  ageSeo,
  buildAgeDatasetSchema,
} from "./data/balanceBikeAge";
import {
  KIDS_AGE_PATH,
  kidsAgeSeo,
  buildKidsAgeDatasetSchema,
} from "./data/kidsBikeAge";
import {
  KIDS_PRICE_PATH,
  kidsPriceSeo,
  buildKidsPriceDatasetSchema,
} from "./data/kidsBikePrice";
import {
  KIDS_SAFETY_PATH,
  kidsSafetySeo,
  buildKidsBikeSafetyDatasetSchema,
} from "./data/kidsBikeSafety";
import {
  KIDS_WEIGHT_PATH,
  kidsWeightSeo,
  buildKidsBikeWeightDatasetSchema,
} from "./data/kidsBikeWeight";
import {
  KIDS_STABILITY_PATH,
  kidsStabilitySeo,
  buildKidsBikeStabilityDatasetSchema,
} from "./data/kidsBikeStability";
import {
  KIDS_BUYER_FEEDBACK_PATH,
  kidsBuyerFeedbackSeo,
  buildKidsBuyerFeedbackDatasetSchema,
} from "./data/kidsBuyerFeedback";
import {
  KIDS_RECALLS_PATH,
  kidsRecallsSeo,
  buildKidsRecallsDatasetSchema,
  buildKidsRecallsFaqSchema,
} from "./data/kidsBikeRecalls";
import {
  KIDS_SCOOTER_ASSET_PATHS,
  KIDS_SCOOTER_SEO_BY_PATH,
} from "./data/kidsScooterSeo";
import {
  KIDS_RIDE_ON_ASSET_PATHS,
  KIDS_RIDE_ON_SEO_BY_PATH,
} from "./data/kidsRideOnSeo";
import {
  KIDS_TRICYCLE_ASSET_PATHS,
  KIDS_TRICYCLE_SEO_BY_PATH,
} from "./data/kidsTricycleSeo";
import {
  KIDS_STROLLER_ASSET_PATHS,
  KIDS_STROLLER_SEO_BY_PATH,
} from "./data/kidsStrollerSeo";
import {
  KIDS_STROLLER_SIZE_PATH,
  kidsStrollerSizeStrings,
} from "./data/kidsStrollerSize";
import {
  BUYER_FEEDBACK_PATH,
  buyerFeedbackSeo,
  buildBuyerFeedbackDatasetSchema,
} from "./data/balanceBikeBuyerFeedback";
import CookieConsentModal from "./components/CookieConsentModal";
import {
  CATEGORY_GUIDE_PATHS_SET,
  getCategoryGuideByTab,
  isRetiredCategoryGuideRoot,
} from "./data/categoryGuides";
import { CategoryGuidePage } from "./components/CategoryGuidePage";

const DEFAULT_OG_IMAGE_PATH = "/images/og-site-icon.png";

const seoRouteMap: Record<string, string> = {
  "https://balancebiketoddler.com/reviews/balance-bikes/": "/reviews/balance-bikes/",
  "https://balancebiketoddler.com/products/kids-bikes/": "/products/kids-bikes/",
  "url?id=2": "/products/kids-scooters/",
  "https://balancebiketoddler.com/guides/sizing-buying-guide/": "/guides/",
  "https://balancebiketoddler.com/transparency/disclaimer/": "/transparency/disclaimer/",
  "https://balancebiketoddler.com/transparency/testing-methodology/": "/transparency/testing-methodology/",
  "https://balancebiketoddler.com/transparency/certification-lab-notes/": "/transparency/certification-lab-notes/",
  "https://balancebiketoddler.com/transparency/terms/": "/transparency/terms/",
  "https://balancebiketoddler.com/transparency/privacy-policy/": "/transparency/privacy-policy/",
  "https://dev.kidsmobi.pages.dev/reviews/balance-bikes/": "/reviews/balance-bikes/",
  "https://dev.kidsmobi.pages.dev/products/kids-bikes/": "/products/kids-bikes/",
  "https://dev.kidsmobi.pages.dev/guides/sizing-buying-guide/": "/guides/",
  "https://dev.kidsmobi.pages.dev/transparency/disclaimer/": "/transparency/disclaimer/",
  "https://dev.kidsmobi.pages.dev/transparency/testing-methodology/": "/transparency/testing-methodology/",
  "https://dev.kidsmobi.pages.dev/transparency/certification-lab-notes/": "/transparency/certification-lab-notes/",
  "https://dev.kidsmobi.pages.dev/transparency/terms/": "/transparency/terms/",
  "https://dev.kidsmobi.pages.dev/transparency/privacy-policy/": "/transparency/privacy-policy/",
  "/reviews/balance-bikes/": "/reviews/balance-bikes/",
  "/products/kids-bikes/": "/products/kids-bikes/",
  "/products/kids-scooters/": "/products/kids-scooters/",
  "/guides/sizing-buying-guide/": "/guides/",
  "/transparency/disclaimer/": "/transparency/disclaimer/",
  "/transparency/testing-methodology/": "/transparency/testing-methodology/",
  "/transparency/certification-lab-notes/": "/transparency/certification-lab-notes/",
  "/transparency/terms/": "/transparency/terms/",
  "/transparency/privacy-policy/": "/transparency/privacy-policy/"
};

const resolveSeoLink = (rawId: string) => seoRouteMap[rawId] || rawId;

const normalizeGuideArticleRouteId = (value: string): string => {
  return decodeURIComponent(String(value || "").trim());
};

const CURRENCY_TO_COUNTRY_CODE: Record<string, string> = {
  USD: "US",
  EUR: "DE",
  GBP: "GB",
};

const PRODUCTS_PAGE_KEYWORDS_EN = [
  "jogging stroller",
  "kids bikes",
  "balance bike",
  "kids electric scooter",
  "kids electric cars",
  "car seats",
];

const PRODUCTS_PAGE_KEYWORDS_ZH = [
  "婴儿推车",
  "儿童平衡车",
  "儿童自行车",
  "儿童滑板车",
  "儿童电动车",
  "儿童安全座椅",
];

const applyPageKeywordOverride = (seoKey: string, keywords: string[], lang: "zh" | "en", activeProductCategory = "all") => {
  if (seoKey === "products" && activeProductCategory === "all") {
    return lang === "zh" ? PRODUCTS_PAGE_KEYWORDS_ZH : PRODUCTS_PAGE_KEYWORDS_EN;
  }
  return keywords;
};

const PRODUCT_DETAIL_TITLE_LIMIT = 60;

const trimSeoText = (value: string, limit: number) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : text.slice(0, limit - 1).trimEnd();
};

const buildProductDetailTitle = (product: Product, lang: "zh" | "en") => {
  // A reviewed answer-first override (src/lib/productPageOverrides.ts) is the
  // complete <title>; the prerender reads the same module so the delivered
  // head and the hydrated tab agree.
  const pageOverride = productPageOverride(product?.id, lang);
  if (pageOverride?.title) return pageOverride.title;
  const baseTitle = getProductDisplayTitle(product, lang);
  // The brand suffix stays only while the whole title fits in the budget.
  // This used to be a hard slice at 60 characters, which cut mid-word
  // ("…Review | BalanceBikeToddl") and named the page differently from the
  // prerendered HTML.
  const review = lang === "zh" ? "评测" : "Review";
  return applyBrandSuffix(`${baseTitle} ${review}`);
};

const buildProductDetailDescription = (product: Product, lang: "zh" | "en") => {
  const pageOverride = productPageOverride(product?.id, lang);
  if (pageOverride?.description) return trimSeoText(pageOverride.description, SEO_TDK_LIMITS.description);
  const baseTitle = getProductDisplayTitle(product, lang);
  const ageRange = String(product.ageRange || "").trim();
  const desc = lang === "zh"
    ? `${baseTitle}${ageRange ? `（${ageRange}）` : ""} 参数、安全表现与优缺点速览，帮助家长快速判断是否值得购买。`
    : `Review the ${baseTitle}${ageRange ? ` for ${ageRange}` : ""} with key specs, safety notes, and pros and cons for faster buying decisions.`;
  return trimSeoText(desc, SEO_TDK_LIMITS.description);
};

const PRODUCT_NAV_OPTIONS: Array<{ id: string; zh: string; en: string }> = [
  { id: "all", zh: "全部品类", en: "All Categories" },
  { id: "stroller", zh: "婴儿推车", en: "Stroller" },
  { id: "balance_bike", zh: "平衡车", en: "Balance Bike" },
  { id: "kids_bikes", zh: "儿童自行车", en: "Kids Bike" },
  { id: "kids_scooters", zh: "儿童滑板车", en: "Kids Scooter" },
  { id: "electric_vehicles", zh: "儿童电动车", en: "Kids Electric Car" },
  { id: "car_seat", zh: "安全座椅", en: "Car Seat" },
  // New physical directories split from the legacy "other" bucket (P0-2).
  { id: "kids_push_ride_ons", zh: "儿童推行车", en: "Kids Ride-On Toys" },
  { id: "kids_pull_along_wagons", zh: "儿童拖车", en: "Kids Wagons" },
  { id: "playard", zh: "游戏床", en: "Kids Playards" },
];

const PRIMARY_PRODUCT_CATEGORY_IDS = new Set([
  "stroller",
  "balance_bike",
  "kids_bikes",
  "kids_scooters",
  "electric_vehicles",
  "car_seat",
]);
// Legacy "other" bucket categories re-homed to their own physical directories.
// These are not in the main nav but must resolve to category views.
const ADMIN_ONLY_PRODUCT_CATEGORY_IDS = new Set<string>([
  "kids_tricycles",
  "kids_push_ride_ons",
  "kids_pull_along_wagons",
  "playard",
]);

const REVIEW_NAV_OPTIONS: Array<{ id: string; zh: string; en: string }> = [
  { id: "single", zh: "单品评测", en: "Single Review" },
  { id: "compare", zh: "多品横评", en: "Cross Compare" },
  { id: "value", zh: "性价比测评", en: "Value Rank" },
  { id: "ranking", zh: "年度榜单", en: "Annual Top" },
  { id: "safety", zh: "安全专项", en: "Safety Special" },
];

const PRODUCT_ROUTE_IDS = new Set(PRODUCT_NAV_OPTIONS.map((item) => item.id));

/**
 * Canonical slug for each resolved product category. Prerendered category
 * pages live at /products/<slug>/ and the sitemap lists those URLs, so the
 * hydrated SPA must canonicalize every category variant (id-form, alias
 * slug) onto the same slug-form URL. Keep in lockstep with
 * PRODUCT_CATEGORY_PAGES in scripts/prerender-pages.ts.
 */
// Category id -> kebab-case URL slug mapping moved to
// src/lib/productCategoryPaths.ts (productCategoryUrlSlug) — single source of
// truth shared with prerender-pages.ts and the Worker sitemap.
const ROUTABLE_PRODUCT_ROUTE_IDS = new Set([
  ...Array.from(PRODUCT_ROUTE_IDS.values()),
  ...Array.from(ADMIN_ONLY_PRODUCT_CATEGORY_IDS.values()),
]);
const REVIEW_ROUTE_IDS = new Set(REVIEW_NAV_OPTIONS.map((item) => item.id));
const GUIDE_ROUTE_CATEGORY_IDS = new Set([
  "all",
  "best",
  "beginner",
  "scenario",
  "budget",
  "risk",
  "special",
  "maintenance",
]);
const NEWS_ROUTE_CATEGORY_IDS = new Set([
  "all",
  "new_product",
  "science",
  "brand_news",
  "industry",
]);
const NEWS_ROUTE_CATEGORY_ALIASES: Record<string, string> = {
  brand_trend: "brand_news",
  brand_dynamics: "brand_news",
  regulation: "science",
  regulations: "science",
  new: "new_product",
  launches: "new_product",
};
const PRODUCT_ROUTE_ALIASES: Record<string, string> = {
  scooters: "kids_scooters",
  scooter: "kids_scooters",
  "kids-scooters": "kids_scooters",
  "kids-bikes": "kids_bikes",
  "balance-bikes": "balance_bike",
  "electric-cars": "electric_vehicles",
  "safety-seats": "car_seat",
  "kids-tricycles": "kids_tricycles",
  tricycles: "kids_tricycles",
  "sizing-buying-guide": "guides",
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
  // P0 secondary category hubs: their kebab slugs are the canonical URL of
  // the /products/<slug>/ hub (PRODUCT_CATEGORY_URL_SLUGS) but were missing
  // from the route table, so the second path segment was read as a product id
  // and the hub hydrated to a soft-404 (title "Product Not Found", noindex).
  "kids-ride-ons": "kids_push_ride_ons",
  "kids-wagons": "kids_pull_along_wagons",
  "kids-playards": "playard",
};
// Categories that are genuinely out of the public catalogue. The secondary
// hubs (tricycles / ride-ons / wagons / playards) used to sit here too, which
// folded them into "other" and emptied their own hub routes; they now keep
// their real id (see resolveProductCategoryId) and are listed by their hub.
const EXCLUDED_PRODUCT_CATEGORY_IDS = new Set([
  "high_chair",
  "baby_carrier",
]);

const PRODUCT_CATEGORY_ID_ALIASES: Record<string, string> = {
  ...PRODUCT_ROUTE_ALIASES,
  strollers: "stroller",
};

const inferMisclassifiedCategoryId = (product: Product, normalizedCategoryId: string) => {
  if (normalizedCategoryId !== "stroller") return normalizedCategoryId;
  // Authoritative taxonomy: id-prefix pull-along wagons are explicitly wagons
  // in the CMS even though name/categoryId say "stroller". Route by id prefix
  // before any name signal so "Stroller Wagon" names can't keep them trapped
  // in the strollers bucket. Physical home: /products/kids-tricycles/.
  const wagonIdPrefix = String((product as any)?.id || "").split("-")[0].toLowerCase();
  if (wagonIdPrefix === "kids_pull_along_wagons") return "kids_tricycles";

  const text = [
    product.name,
    (product as any)?.title,
    product.description,
    (product as any)?.zh?.description,
    (product as any)?.en?.description,
  ]
    .map((item) => String(item || "").toLowerCase())
    .join(" ");

  const hasStrollerSignal = /(stroller|pram|pushchair|buggy|jogger|jogging|travel\s+system|umbrella\s+stroller|double\s+stroller|twin\s+stroller|推车|婴儿车|慢跑推车|双人推车)/i.test(text);
  const hasCarSeatSignal = /(\bcar\s*seat\b|\bbooster\s*seat\b|\bconvertible\s*car\s*seat\b|\binfant\s*car\s*seat\b|安全座椅|提篮座椅)/i.test(text);
  const hasHighChairSignal = /(\bhigh\s*chair\b|feeding\s*chair|餐椅)/i.test(text);
  const hasPlayardSignal = /(\bplayard\b|\bplay\s*yard\b|\bpack\s*(n|and)\s*play\b|围栏床|游戏床)/i.test(text);
  const hasCarrierSignal = /(\bbaby\s*carrier\b|carrier\s*wrap|hip\s*seat\s*carrier|\bsling\b|背带)/i.test(text);
  const hasNurserySignal = /(\bmattress\b|\bcrib\b|\bbassinet\b|\bbaby\s*swing\b|\bswings\s*for\s*infants\b|\brocker\b|\bbouncer\b|\bsoother\b|\bplaypen\b|\bdiaper\b|\bbottle\s*warmer\b|\bbreast\s*pump\b|\bnursery\b|床垫|婴儿床|摇椅|秋千|安抚椅|尿布|奶瓶加热)/i.test(text);

  if (hasCarSeatSignal && !hasStrollerSignal) return "car_seat";
  if (hasHighChairSignal && !hasStrollerSignal) return "high_chair";
  if (hasPlayardSignal && !hasStrollerSignal) return "playard";
  if (hasCarrierSignal && !hasStrollerSignal) return "baby_carrier";
  if (hasNurserySignal && !hasStrollerSignal) return "playard";

  return normalizedCategoryId;
};

const resolveProductCategoryId = (product: Product) => {
  const raw = String((product as any)?.categoryId || product?.category || "").trim().toLowerCase();
  const normalized = PRODUCT_CATEGORY_ID_ALIASES[raw] || raw;
  const inferred = inferMisclassifiedCategoryId(product, normalized);
  // Secondary hubs keep their own id so /products/kids-wagons/ (etc.) can
  // filter to their own products and the detail links keep their physical
  // directory; everything else unknown collapses to "other".
  return PRIMARY_PRODUCT_CATEGORY_IDS.has(inferred) || ADMIN_ONLY_PRODUCT_CATEGORY_IDS.has(inferred)
    ? inferred
    : "other";
};

const resolveProductMergeKey = (product: Product) => {
  const raw = String((product as any)?.productId || (product as any)?.ASIN || product.id || "").trim();
  const asinMatch = raw.match(/[A-Z0-9]{10}/i);
  if (asinMatch) {
    return asinMatch[0].toLowerCase();
  }

  const normalizedName = String(product.name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  const normalizedBrand = String(product.brand || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  const normalizedCategory = String((product as any)?.categoryId || product.category || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  const compositeKey = [normalizedBrand, normalizedName, normalizedCategory].filter(Boolean).join("|");
  return compositeKey || raw.toLowerCase();
};

const extractAsinToken = (value: string) => {
  const match = String(value || "").trim().match(/[A-Z0-9]{10}/i);
  return match ? match[0].toLowerCase() : "";
};

const matchRouteProduct = (products: Product[], routeProductId: string) => {
  const rawRouteId = decodeURIComponent(String(routeProductId || "").trim());
  if (!rawRouteId) return null;

  const normalizedRouteId = rawRouteId.toLowerCase();
  const routeAsin = extractAsinToken(rawRouteId);

  return (
    products.find((item) => {
      const itemId = String(item.id || "").trim();
      if (!itemId) return false;
      if (itemId === rawRouteId || itemId.toLowerCase() === normalizedRouteId) return true;

      const itemAsin = extractAsinToken(itemId);
      return Boolean(routeAsin && itemAsin && routeAsin === itemAsin);
    }) || null
  );
};

const chooseMoreCompleteProductName = (previous: Product, incoming: Product) => {
  const previousName = String(previous.name || "").trim();
  const incomingName = String(incoming.name || "").trim();
  if (!previousName) return incomingName;
  if (!incomingName) return previousName;

  const previousLower = previousName.toLowerCase();
  const incomingLower = incomingName.toLowerCase();
  if (previousLower.startsWith(incomingLower) && previousName.length > incomingName.length) {
    return previousName;
  }
  if (incomingLower.startsWith(previousLower) && incomingName.length > previousName.length) {
    return incomingName;
  }

  return incomingName;
};

const choosePreferredText = (...values: unknown[]) => {
  for (const value of values) {
    const text = String(value || "").trim();
    if (text) return text;
  }
  return "";
};

const mergeDuplicateProductRecords = (previous: Product, incoming: Product): Product => {
  const name = chooseMoreCompleteProductName(previous, incoming);
  const previousZh = (previous as any).zh || {};
  const previousEn = (previous as any).en || {};
  const incomingZh = (incoming as any).zh || {};
  const incomingEn = (incoming as any).en || {};
  const mergedCategoryId = choosePreferredText(
    (incoming as any)?.categoryId,
    (previous as any)?.categoryId,
    incoming.category,
    previous.category,
  ).toLowerCase();
  const mergedCategory = choosePreferredText(
    incoming.category,
    previous.category,
    (incoming as any)?.categoryId,
    (previous as any)?.categoryId,
  ).toLowerCase();

  return {
    ...incoming,
    ...previous,
    id: previous.id || incoming.id,
    categoryId: mergedCategoryId || undefined,
    category: mergedCategory as any,
    name,
    description: choosePreferredText(previous.description, previousZh.description, incoming.description, incomingZh.description),
    customers_say: choosePreferredText(previous.customers_say, previousZh.customersSay, incoming.customers_say, incomingZh.customersSay),
    editorVerdict: choosePreferredText(
      previous.editorVerdict,
      previousZh.editorVerdict,
      previousEn.editorVerdict,
      incoming.editorVerdict,
      incomingZh.editorVerdict,
      incomingEn.editorVerdict,
    ),
    zh: {
      ...incomingZh,
      ...previousZh,
      name: choosePreferredText(previousZh.name, incomingZh.name, name),
      description: choosePreferredText(previousZh.description, incomingZh.description, previous.description, incoming.description),
      customersSay: choosePreferredText(previousZh.customersSay, incomingZh.customersSay, previous.customers_say, incoming.customers_say),
      editorVerdict: choosePreferredText(previousZh.editorVerdict, incomingZh.editorVerdict, previous.editorVerdict, incoming.editorVerdict),
    },
    en: {
      ...incomingEn,
      ...previousEn,
      name: choosePreferredText(previousEn.name, incomingEn.name, name),
      description: choosePreferredText(previousEn.description, incomingEn.description, previous.description, incoming.description),
      customersSay: choosePreferredText(previousEn.customersSay, incomingEn.customersSay, previous.customers_say, incoming.customers_say),
      editorVerdict: choosePreferredText(previousEn.editorVerdict, incomingEn.editorVerdict, previous.editorVerdict, incoming.editorVerdict),
    },
  } as Product;
};

const findLatestProductMatch = (products: Product[], item: Product) => {
  const matchedById = products.find((product) => product.id === item.id);
  if (matchedById) return matchedById;

  const itemMergeKey = resolveProductMergeKey(item);
  if (!itemMergeKey) return null;

  return products.find((product) => resolveProductMergeKey(product) === itemMergeKey) || null;
};

const mergeBatchProductsIntoBase = (baseProducts: Product[], batchProducts: Product[]) => {
  if (!batchProducts.length) return baseProducts;

  const isPublishedStatus = (product: Product) => {
    return String((product as any)?.status || "").trim().toLowerCase() === "published";
  };

  const mergedById = new Map(baseProducts.map(product => [product.id, product]));
  const idByMergeKey = new Map(baseProducts.map(product => [resolveProductMergeKey(product), product.id]));
  for (const product of batchProducts) {
    const mergeKey = resolveProductMergeKey(product);
    const previousId = idByMergeKey.get(mergeKey);
    if (previousId) {
      const previousProduct = mergedById.get(previousId);
      if (previousProduct) {
        mergedById.set(previousId, mergeDuplicateProductRecords(previousProduct, product));
      } else if (isPublishedStatus(product)) {
        mergedById.set(previousId, product);
      }
      idByMergeKey.set(mergeKey, previousId);
    } else {
      if (isPublishedStatus(product)) {
        mergedById.set(product.id, product);
        idByMergeKey.set(mergeKey, product.id);
      }
    }
  }
  return Array.from(mergedById.values());
};

const filterExcludedProductCategories = (products: Product[]) => {
  return products.filter((product) => !EXCLUDED_PRODUCT_CATEGORY_IDS.has(resolveProductCategoryId(product)));
};

const isPublishedProduct = (product: Product) => {
  return String((product as any)?.status || "").trim().toLowerCase() === "published";
};

const mergeCmsWithFallbackByCategory = (cmsProducts: Product[], fallbackProducts: Product[]) => {
  const merged = [...cmsProducts];
  const seenIds = new Set(cmsProducts.map((item) => item.id));
  const mergeKeyToIndex = new Map<string, number>();

  merged.forEach((item, index) => {
    const mergeKey = resolveProductMergeKey(item);
    if (mergeKey) {
      mergeKeyToIndex.set(mergeKey, index);
    }
  });

  for (const item of fallbackProducts) {
    const mergeKey = resolveProductMergeKey(item);
    const existingIndex = mergeKey ? mergeKeyToIndex.get(mergeKey) : undefined;

    if (existingIndex !== undefined) {
      merged[existingIndex] = mergeDuplicateProductRecords(merged[existingIndex], item);
      continue;
    }

    if (seenIds.has(item.id)) {
      continue;
    }

    merged.push(item);
    seenIds.add(item.id);

    if (mergeKey) {
      mergeKeyToIndex.set(mergeKey, merged.length - 1);
    }
  }

  return merged;
};

const dedupeProductsForDisplay = (products: Product[]) => {
  const byKey = new Map<string, Product>();

  for (const item of products) {
    const key = resolveProductMergeKey(item);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      continue;
    }
    byKey.set(key, mergeDuplicateProductRecords(existing, item));
  }

  return Array.from(byKey.values());
};

const normalizeProductRouteCategory = (value: string) => {
  const normalized = String(value || "").trim().toLowerCase();
  return PRODUCT_ROUTE_ALIASES[normalized] || normalized;
};

const isSearchOrAuthPath = (path: string) => {
  return path.startsWith("/search") || path.startsWith("/auth");
};

/** First available evaluation text field (en -> zh -> flat fallback). */
const pickEvaluationSeoText = (evaluation: Record<string, any> | null | undefined, field: "title" | "verdict"): string => {
  const en = (evaluation?.en || {}) as Record<string, unknown>;
  const zh = (evaluation?.zh || {}) as Record<string, unknown>;
  return String(en[field] || zh[field] || evaluation?.[field] || "").trim();
};

const isNonProductionHostname = (hostname: string) => {
  const normalized = String(hostname || "").trim().toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1"
  );
};

const shouldNoIndexCurrentPath = (path: string, search: string, hostname?: string) => {
  const params = new URLSearchParams(search);
  if (hostname && isNonProductionHostname(hostname)) {
    return true;
  }
  if (isSearchOrAuthPath(path)) {
    return true;
  }
  const nonIndexParams = ["sort", "filter", "query", "q"];
  return nonIndexParams.some((key) => params.has(key));
};

// True when the document the crawler received is a fully prerendered product
// detail page (the prerender emits a Product JSON-LD block; the SPA shell does
// not). Captured once at module load, before any effect can remove JSON-LD.
// A genuine soft 404 (an unknown URL served through the catch-all) must still
// get noindex; only a delivered, indexable product page gets fail-open while
// its catalogue is loading.
const DELIVERED_PRODUCT_DETAIL = (() => {
  try {
    return [...document.querySelectorAll('script[type="application/ld+json"]')]
      .some((node) => /"@type"\s*:\s*"Product"/.test(node.textContent || ""));
  } catch {
    return false;
  }
})();

// The robots value and route the server actually shipped, captured ONCE at
// module load — before any effect can overwrite them.
//
// This exists because two questions can only be answered about the DELIVERED
// document, not about the live one:
//
//   1. "Is this route thin by the prerender's own threshold?" The answer is
//      computed at build time from CMS record counts and written into the
//      static HTML. Re-deriving it in the browser would mean re-implementing
//      the card filter and the threshold, and any drift between the two
//      implementations publishes a different robots value on the same URL
//      (the exact shape of bug check:hydration exists to catch). So we read
//      what the prerender decided.
//
//   2. "Am I still on the page that value describes?" A live re-read cannot
//      answer this: this file's own effects write the robots tag, so the
//      second effect run reads the first run's output. That is self-referential
//      and, once a reader client-side-navigates from a thin composite to an
//      indexable one, permanently wrong — the stale "noindex,follow" would be
//      copied forward and re-read as authoritative on every later route.
//
// Capturing the pair at load makes every later run agree with the document the
// crawler was handed. Routes reached by client-side navigation fall back to the
// generic rule, which is what they did before: a client-side jump is not a
// crawl boundary, so no crawler ever sees that value for that URL.
const DELIVERED_HEAD = (() => {
  try {
    const robots = (document.querySelector('meta[name="robots"]')?.getAttribute("content") || "").trim();
    const canonicalHref = document.querySelector("link[rel='canonical']")?.getAttribute("href") || "";
    const canonicalPath = canonicalHref
      ? new URL(canonicalHref, window.location.origin).pathname
      : "";
    // The delivered <h1>, captured at module load — before React mounts and
    // discards #root. Article routes need it: the SPA cannot know an article's
    // heading until the CMS fetch resolves, so between load and resolve it used
    // to render the guides wizard <h1> over an article body. Measured window on
    // /zh/guides/best/best-balance-bike-for-2-year-olds: correct at 200ms, wrong
    // at 600/1200/2000ms, correct at 3000ms. The prerender has always had the
    // right heading; nothing read it. Captured here for the holding render.
    const h1 = (document.querySelector("h1")?.textContent || "").trim();
    return { robots, canonicalPath, routePath: normalizePathname(window.location.pathname), h1 };
  } catch {
    return { robots: "", canonicalPath: "", routePath: "", h1: "" };
  }
})();

const safeStorageGet = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeStorageSet = (key: string, value: string): void => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage write failures to avoid runtime crashes.
  }
};

const safeStorageRemove = (key: string): void => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage remove failures to avoid runtime crashes.
  }
};

const CMS_ENTRY_SNAPSHOT_KEY = "cms_entry_snapshot_v1";

const isDevAdminBypassEnabled = (): boolean => {
  return safeStorageGet("dev_admin_bypass") === "true";
};

type RouteState = {
  activeTab: string;
  activeProductCategory: string;
  activeReviewType: string;
  activeEvaluationId: string;
  activeProductId: string;
  activeGuidesCategory?: string;
  activeGuidesArticleId?: string;
  /**
   * Guide-side product-category id carried by /guides/<category>[/<topic>].
   * "" when the route has no category segment (the unfiltered library).
   * Speaks the CMS guide vocabulary (stroller/balance/bicycle/scooter/
   * electric_car), not the product-layer one — see guidesCategoryTopic.ts.
   */
  activeGuidesProductCategory?: GuideCategoryId | "";
  activeNewsCategory?: string;
  activeNewsArticleId?: string;
  activePageIndex: number;
  currentPath: string;
  // "/zh" when the route is the Chinese edition of an English path.
  langPrefix?: "zh" | "";
  // True when no SPA route matches the request path. The catch-all Cloudflare
  // Pages redirect still serves index.html with HTTP 200, so hydrated views
  // must self-identify with robots noindex to avoid soft-404 indexing.
  isNotFound?: boolean;
};

const resolveRouteState = (pathname: string, hash: string): RouteState => {
  if (hash.startsWith("#cms") || hash === "#cm") {
    const queryIndex = hash.indexOf("?");
    const query = queryIndex >= 0 ? hash.slice(queryIndex + 1) : "";
    const params = new URLSearchParams(query);
    const cmsMenu = String(params.get("menu") || "dashboard").trim().toLowerCase();
    const guideId = String(params.get("guideId") || params.get("articleId") || "").trim();
    return {
      activeTab: "admin",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activeGuidesCategory: cmsMenu === "guides" ? "all" : "all",
      activeGuidesArticleId: guideId,
      activePageIndex: 1,
      currentPath: normalizePathname(pathname),
      langPrefix: "",
    };
  }

  const currentPath = normalizePathname(pathname);
  // /zh/<path> is the Chinese edition of <path>. Routing decisions run on the
  // path without the prefix; the prefix itself is kept on currentPath so the
  // canonical URL stays on the language variant the visitor asked for.
  const langPrefix = isZhPath(currentPath) ? ("zh" as const) : ("" as const);
  const routePath = langPrefix ? stripZhPrefix(currentPath) : currentPath;
  const segments = routePath.split("/").filter(Boolean);
  const [root, sub] = segments;
  const transparencyPage = getTransparencyPageByPath(routePath);

  // Only the translated families (guides, news) exist under /zh. A /zh URL for
  // anything else would serve the English page under a second URL — duplicate
  // content with a second canonical — so it falls through to the soft-404
  // branch below (self-canonical + robots noindex).
  if (langPrefix && !hasZhVariant(routePath)) {
    return {
      activeTab: "home",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
      langPrefix,
      isNotFound: true,
    };
  }

  if (transparencyPage) {
    return {
      activeTab: "transparency",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Public safety record built from the US CPSC recall feed. Matched before
  // the /guides branch below and before the unknown-root fallback, otherwise it
  // hydrates into the homepage shell with a homepage canonical.
  // It lives at /guides/risk/... since the /safety/ level was retired
  // (2026-10-22); RECALL_SAFETY_PATH is the single source for that route.
  if (routePath === RECALL_SAFETY_PATH || routePath === `${RECALL_SAFETY_PATH}/`) {
    return {
      activeTab: "safety",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Standalone sizing / spec comparison page (Plan-B Asset 3). Registered before
  // the unknown-root fallback so it hydrates with its own canonical, not home's.
  if (root === "balance-bike-size-chart") {
    return {
      activeTab: "sizing",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Standalone kids-bike sizing / spec comparison page (Plan-B Asset, kids-bikes
  // counterpart of balance-bike size-chart). Registered before the unknown-root
  // fallback so it hydrates with its own canonical, not home's.
  if (root === "kids-bike-size-chart") {
    return {
      activeTab: "kids-bike-sizing",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Standalone safety-standards reference (Plan-B Asset 4). Registered before the
  // unknown-root fallback so it hydrates with its own canonical, not home's.
  if (root === "balance-bike-safety-standards") {
    return {
      activeTab: "safety-standards",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Weight & build reference (Plan-B Asset 5). Registered before the
  // unknown-root fallback so it hydrates with its own canonical, not home's.
  if (root === "balance-bike-weight") {
    return {
      activeTab: "weight-build",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Balance bike by age (Plan-B Asset 7). Age is the single largest intent
  // cluster in Search Console, so the route gets its own canonical.
  if (root === "balance-bike-by-age") {
    return {
      activeTab: "by-age",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Kids bike by age (Plan-B Asset 7, kids-bikes mirror).
  if (root === "kids-bike-by-age") {
    return {
      activeTab: "kids-by-age",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Kids bike price bands (kids-bikes mirror of the balance-bike budget page).
  if (root === "kids-bike-price") {
    return {
      activeTab: "kids-bike-price",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Kids bike safety standards (kids-bikes counterpart of balance-bike
  // safety-standards). Registered before the unknown-root fallback so it
  // hydrates with its own canonical, not home's.
  if (root === "kids-bike-safety-standards") {
    return {
      activeTab: "kids-bike-safety-standards",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Kids bike weight (kids-bikes counterpart of balance-bike weight-build).
  // Registered before the unknown-root fallback so it hydrates with its own
  // canonical, not home's.
  if (root === "kids-bike-weight") {
    return {
      activeTab: "kids-bike-weight",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Kids-bike counterparts of the balance-bike reference cluster. All three are
  // registered before the unknown-root fallback so they hydrate with their own
  // canonical rather than home's.
  if (root === "kids-bike-stability") {
    return {
      activeTab: "kids-bike-stability",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  if (root === "kids-bike-what-buyers-say") {
    return {
      activeTab: "kids-bike-what-buyers-say",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  if (root === "kids-bike-recalls") {
    return {
      activeTab: "kids-bike-recalls",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // The eight kids-scooter asset pages share one dataset and one tab each.
  // Dispatched from the path list so a new scooter page cannot be added to the
  // cluster without also being routed here.
  //
  // The tab name IS the path root ("kids-scooter-size"), not a prefixed form
  // of it. Prefixing produced "kids-scooter-kids-scooter-size", which the SEO
  // effect's regex silently repaired but the JSX route keys never matched —
  // the pages shipped with an empty <main> after hydration (found 2026-10-23).
  if (KIDS_SCOOTER_ASSET_PATHS.includes(`/${root}/`)) {
    return {
      activeTab: root,
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // The eight kids-ride-on asset pages share one dataset and one tab each,
  // dispatched from the path list for the same reason as the scooter cluster.
  // Same rule as above: the tab name is the path root verbatim.
  if (KIDS_RIDE_ON_ASSET_PATHS.includes(`/${root}/`)) {
    return {
      activeTab: root,
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // The eight kids-tricycle and kids-stroller asset pages share one dataset and
  // one tab each, dispatched from the path list. Same rule as above: the tab
  // name is the path root verbatim.
  if (
    KIDS_TRICYCLE_ASSET_PATHS.includes(`/${root}/`) ||
    KIDS_STROLLER_ASSET_PATHS.includes(`/${root}/`)
  ) {
    return {
      activeTab: root,
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Stability & track width reference (Plan-B Asset 6). Answers the "stable
  // track" queries this site actually ranks for. Registered before the
  // unknown-root fallback so it hydrates with its own canonical, not home's.
  // Buyer feedback, aggregated (Plan-B Asset 2). Review-intent queries had
  // nothing on the domain; this route answers them without pretending the
  // catalogue holds verbatim reviews.
  if (root === "balance-bike-what-buyers-say") {
    return {
      activeTab: "buyer-feedback",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  if (root === "balance-bike-stability") {
    return {
      activeTab: "stability-track",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Budget & value reference (Plan-B Asset 8). Answers the "budget" / "cheap"
  // balance-bike queries the keyword scan found with no destination. Registered
  // before the unknown-root fallback so it hydrates with its own canonical.
  if (root === "balance-bike-budget") {
    return {
      activeTab: "budget-bike",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  if (!root) {
    return {
      activeTab: "home",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  if (root === "products") {
    const pageSegmentIndex = segments.indexOf("page");
    const activePageIndex = pageSegmentIndex >= 0 ? Number(segments[pageSegmentIndex + 1] || 1) : 1;
    const contentSegments = pageSegmentIndex >= 0 ? segments.slice(0, pageSegmentIndex) : segments;
    
    let activeProductCategory = "all";
    let activeProductId = "";
    
    const secondSegment = contentSegments[1];
    const normalizedCategory = secondSegment ? normalizeProductRouteCategory(secondSegment) : null;
    
    if (normalizedCategory && (ROUTABLE_PRODUCT_ROUTE_IDS.has(normalizedCategory) || normalizedCategory === "all")) {
      activeProductCategory = normalizedCategory;
      if (contentSegments[2]) {
        activeProductId = contentSegments[2];
      }
    } else if (secondSegment && contentSegments[2]) {
      // /products/<bucket>/<product-id> where the bucket is a resolved (but not
      // nav-primary) category, e.g. /products/other/kids_tricycles-b0fh23snxm
      // generated by resolveProductCategoryId. Without this branch the second
      // segment was misread as a product id and detail pages 404'd.
      activeProductCategory = normalizedCategory || "all";
      activeProductId = contentSegments[2];
    } else if (secondSegment) {
      activeProductId = secondSegment;
    }
    
    return {
      activeTab: activeProductId ? "product_detail" : "products",
      activeProductCategory,
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId,
      activePageIndex,
      currentPath,
    };
  }

  if (root === "reviews") {
    const pageSegmentIndex = segments.indexOf("page");
    const activePageIndex = pageSegmentIndex >= 0 ? Number(segments[pageSegmentIndex + 1] || 1) : 1;
    const activeReviewType = sub && REVIEW_ROUTE_IDS.has(sub) ? sub : "single";
    const activeEvaluationId = pageSegmentIndex >= 0 ? "" : (sub && REVIEW_ROUTE_IDS.has(sub) ? segments[2] : sub) || "";
    return {
      activeTab: "reviews",
      activeProductCategory: "all",
      activeReviewType,
      activeEvaluationId,
      activeProductId: "",
      activePageIndex,
      currentPath,
    };
  }

  if (root === "guides") {
    const pageSegmentIndex = segments.indexOf("page");
    const activePageIndex = pageSegmentIndex >= 0 ? Number(segments[pageSegmentIndex + 1] || 1) : 1;
    const contentSegments = pageSegmentIndex >= 0 ? segments.slice(0, pageSegmentIndex) : segments;
    
    // Category axis (2026-11-24). /guides/<category>[/<topic>] carries the
    // product-category filter in the URL instead of leaving it in React state.
    // The two segment vocabularies are disjoint (see guidesCategoryTopic.ts),
    // so the first segment alone decides the route family: a topic id keeps the
    // existing article-detail behaviour, a category id opens a category or
    // composite channel.
    const channel = matchGuidesChannelRoute(contentSegments.slice(1));

    let activeGuidesCategory = "all";
    let activeGuidesArticleId = "";
    let activeGuidesProductCategory: GuideCategoryId | "" = "";

    if (channel?.category) {
      activeGuidesProductCategory = channel.category;
      if (channel.topic) {
        // /guides/<category>/<topic>/ — both axes. The topic is the library
        // filter (selectedCategory); the category narrows it further.
        activeGuidesCategory = channel.topic;
        if (channel.articleSlug) {
          activeGuidesArticleId = normalizeGuideArticleRouteId(channel.articleSlug);
        }
      } else if (channel.articleSlug) {
        // /guides/<category>/<slug> is not a route family. Surface it as a
        // soft 404 rather than silently rendering the unfiltered library.
        return {
          activeTab: "guides",
          activeProductCategory: "all",
          activeReviewType: "all",
          activeEvaluationId: "",
          activeProductId: "",
          activeGuidesCategory: "all",
          activeGuidesArticleId: "",
          activePageIndex,
          currentPath,
          langPrefix,
          isNotFound: true,
        };
      }
    } else if (contentSegments[1]) {
      if (contentSegments[2]) {
        activeGuidesCategory = contentSegments[1];
        activeGuidesArticleId = normalizeGuideArticleRouteId(contentSegments[2]);
      } else if (GUIDE_ROUTE_CATEGORY_IDS.has(contentSegments[1])) {
        activeGuidesCategory = contentSegments[1];
      } else {
        const normalizedGuideId = normalizeGuideArticleRouteId(contentSegments[1]);
        const normalizedNoSuffix = normalizedGuideId.split(":")[0];
        const foundArt = guideArticles.find((g) => {
          const guideId = String(g.id || "");
          return guideId === normalizedGuideId || guideId.split(":")[0] === normalizedNoSuffix;
        });
        activeGuidesCategory = foundArt?.category || "all";
        activeGuidesArticleId = foundArt?.id || normalizedGuideId;
      }
    }
    
    return {
      activeTab: "guides",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activeGuidesCategory,
      activeGuidesArticleId,
      activeGuidesProductCategory,
      activePageIndex,
      currentPath,
      langPrefix,
    };
  }

  if (root === "news") {
    const pageSegmentIndex = segments.indexOf("page");
    const activePageIndex = pageSegmentIndex >= 0 ? Number(segments[pageSegmentIndex + 1] || 1) : 1;
    const contentSegments = pageSegmentIndex >= 0 ? segments.slice(0, pageSegmentIndex) : segments;
    
    let activeNewsCategory = "all";
    let activeNewsArticleId = "";
    
    if (contentSegments[1]) {
      const normalizedCategory = NEWS_ROUTE_CATEGORY_ALIASES[contentSegments[1]] || contentSegments[1];
      if (contentSegments[2]) {
        activeNewsCategory = NEWS_ROUTE_CATEGORY_IDS.has(normalizedCategory) ? normalizedCategory : "all";
        activeNewsArticleId = contentSegments[2];
      } else if (NEWS_ROUTE_CATEGORY_IDS.has(normalizedCategory)) {
        activeNewsCategory = normalizedCategory;
      } else {
        const foundArticle = newsArticles.find((item) => item.id === contentSegments[1]);
        const fallbackCategoryRaw = String(foundArticle?.category || "all");
        const fallbackCategory = NEWS_ROUTE_CATEGORY_ALIASES[fallbackCategoryRaw] || fallbackCategoryRaw;
        activeNewsCategory = NEWS_ROUTE_CATEGORY_IDS.has(fallbackCategory) ? fallbackCategory : "all";
        activeNewsArticleId = contentSegments[1];
      }
    }
    
    return {
      activeTab: "news",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activeNewsCategory,
      activeNewsArticleId,
      activePageIndex,
      currentPath,
      langPrefix,
    };
  }

  if (root === "about") {
    return {
      activeTab: "about",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  if (root === "compare") {
    return {
      activeTab: "compare",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  if (root === "auth") {
    return {
      activeTab: "auth",
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // 20 new category guide pages (pillar / cluster / comparison). Each uses its
  // own path root as the tab name, recovered verbatim in the SEO effect and the
  // JSX render — same convention as the family asset clusters. Registered before
  // the unknown-root fallback so the page hydrates with its own canonical.
  //
  // S8: retired pillars fall through to the unknown-root branch below so they
  // hydrate as a noindex soft-404 instead of a page. In production the Worker
  // answers these paths with a 301 first, so this is the no-JS/no-Worker path.
  if (CATEGORY_GUIDE_PATHS_SET.has(root) && !isRetiredCategoryGuideRoot(root)) {
    return {
      activeTab: root,
      activeProductCategory: "all",
      activeReviewType: "all",
      activeEvaluationId: "",
      activeProductId: "",
      activePageIndex: 1,
      currentPath,
    };
  }

  // Unknown root segment: keep the real path so the SEO effect can emit a
  // self-canonical + robots noindex (soft 404) instead of presenting the
  // homepage content under a foreign URL with a homepage canonical.
  return {
    activeTab: "home",
    activeProductCategory: "all",
    activeReviewType: "all",
    activeEvaluationId: "",
    activeProductId: "",
    activePageIndex: 1,
    currentPath,
    isNotFound: true,
  };
};

export default function App() {
  // The URL is the single source of truth for language. A /zh path renders
  // Chinese; every other path renders English. A stored `app_lang` value must
  // never decide the initial language: it caused the static HTML (English on
  // an EN URL) to hydrate into Chinese after a visitor had once used /zh.
  const [lang, setLang] = useState<"zh" | "en">(() =>
    typeof window !== "undefined" && isZhPath(window.location.pathname) ? "zh" : "en",
  );

  const [isBBT, setIsBBT] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const q = window.location.search.toLowerCase();
      if (q.includes("bbt=true")) {
        window.localStorage.setItem("bbt_theme", "true");
        return true;
      } else if (q.includes("bbt=false")) {
        window.localStorage.removeItem("bbt_theme");
        return false;
      }
      return (
        window.location.hostname.toLowerCase().includes("balancebiketoddler") ||
        (window.location.hostname.toLowerCase() === "localhost" && window.localStorage.getItem("bbt_theme") === "true") ||
        window.localStorage.getItem("bbt_theme") === "true"
      );
    }
    return false;
  });

  // Admin access state
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return isDevAdminBypassEnabled();
  });
  const [authLoading, setAuthLoading] = useState<boolean>(() => {
    return !isDevAdminBypassEnabled();
  });

  const [showCookieConsent, setShowCookieConsent] = useState<boolean>(() => {
    const consent = safeStorageGet(COOKIE_CONSENT_KEY);
    return consent !== "all" && consent !== "essential" && consent !== "custom";
  });

  // The analytics tag is loaded in ONE place: the SEO/meta effect below,
  // which re-runs when the CMS settings arrive and therefore knows the
  // measurement id. It loads for every reader, because the tag runs in
  // Google's Consent Mode: with analytics storage denied the reader is
  // still counted, by a cookieless ping with no cookie and no identifier,
  // and agreeing switches the same tag to full measurement. This component
  // used to carry a second, hardcoded property id and a second loader, and
  // the prerender put a third copy straight into the static HTML - three
  // ways to track a reader, and all three fired before anybody had agreed to
  // anything.

  // The build-time SSR renderer (src/ssr/home-entry.tsx) renders the app
  // outside a browser. Reading window here would throw before the first
  // render, so the read is guarded and falls back to the homepage's own
  // route - which is the route the static renderer is producing.
  const initialRouteState = resolveRouteState(
    typeof window !== "undefined" ? window.location.pathname : "/",
    typeof window !== "undefined" ? window.location.hash : "",
  );

  // 2. Active Tab Router: home, news, products, reviews, guides, about, auth
  const [activeTab, setActiveTab] = useState<string>(initialRouteState.activeTab);
  const [activeProductCategory, setActiveProductCategory] = useState<string>(initialRouteState.activeProductCategory);
  const [activeReviewType, setActiveReviewType] = useState<string>(initialRouteState.activeReviewType);
  const [activeEvaluationId, setActiveEvaluationId] = useState<string>(initialRouteState.activeEvaluationId);
  const [activeNewsCategory, setActiveNewsCategory] = useState<string>(initialRouteState.activeNewsCategory || "all");
  const [activeNewsArticleId, setActiveNewsArticleId] = useState<string>(initialRouteState.activeNewsArticleId || "");
  const [activeGuidesCategory, setActiveGuidesCategory] = useState<string>(initialRouteState.activeGuidesCategory || "all");
  // Product-category axis of the guides channel (/guides/<cat>/<topic>/).
  // Stored separately from activeGuidesCategory because the two segment
  // vocabularies are disjoint and both can be active at once.
  const [activeGuidesProductCategory, setActiveGuidesProductCategory] = useState<string>(initialRouteState.activeGuidesProductCategory || "");
  const [activeGuidesArticleId, setActiveGuidesArticleId] = useState<string>(initialRouteState.activeGuidesArticleId || "");
  const [activeGuidesSearchQuery, setActiveGuidesSearchQuery] = useState<string>("");
  const [activeProductId, setActiveProductId] = useState<string>(initialRouteState.activeProductId || "");
  const [activePageIndex, setActivePageIndex] = useState<number>(initialRouteState.activePageIndex);
  const [currentPath, setCurrentPath] = useState<string>(initialRouteState.currentPath);
  const [isRouteNotFound, setIsRouteNotFound] = useState<boolean>(Boolean(initialRouteState.isNotFound));

  useEffect(() => installSiteBrandRuntime(), []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = window.location.search.toLowerCase();
      if (q.includes("bbt=true")) {
        window.localStorage.setItem("bbt_theme", "true");
        setIsBBT(true);
      } else if (q.includes("bbt=false")) {
        window.localStorage.removeItem("bbt_theme");
        setIsBBT(false);
      }
    }
  }, [currentPath]);

  const getBundleFetchOptions = () => {
    if (typeof window === "undefined") {
      return {};
    }

    const routeState = resolveRouteState(window.location.pathname, window.location.hash);
    const queryCategoryId = normalizeProductRouteCategory(
      new URLSearchParams(window.location.search).get("catalog_category") || ""
    );
    const routeCategoryId = normalizeProductRouteCategory(routeState.activeProductCategory || "");
    const rawCategoryId = routeCategoryId && routeCategoryId !== "all" ? routeCategoryId : queryCategoryId;

    const bundleCategoryMap: Record<string, string> = {
      kids_scooters: "scooters",
      jogger_stroller: "stroller",
      jogging_stroller: "stroller",
      strollers: "stroller",
      scooters: "scooters",
      "kids-scooters": "scooters",
      "kids-bikes": "kids_bikes",
      "balance-bikes": "balance_bike",
    };

    const categoryId = bundleCategoryMap[rawCategoryId] || rawCategoryId;
    if (!categoryId || categoryId === "all" || categoryId === "other") {
      return {};
    }

    return { categoryId };
  };

  const [newsPaginationTotalPages, setNewsPaginationTotalPages] = useState<number | null>(null);
  const [guidesPaginationTotalPages, setGuidesPaginationTotalPages] = useState<number | null>(null);
  // Article-level SEO metadata reported by News/Guides sections while a detail
  // view is open; used by the global SEO effect instead of section defaults.
  const [newsArticleSeoMeta, setNewsArticleSeoMeta] = useState<ArticleSeoMeta | null>(null);
  const [guidesArticleSeoMeta, setGuidesArticleSeoMeta] = useState<ArticleSeoMeta | null>(null);
  const activeTabRef = useRef<string>(initialRouteState.activeTab);
  const batchProductsRef = useRef<Product[]>([]);
  const newsReturnViewRef = useRef<{ path: string; scrollY: number } | null>(null);
  const guidesReturnViewRef = useRef<{ path: string; scrollY: number } | null>(null);
  const productDetailReturnViewRef = useRef<{ path: string; scrollY: number } | null>(null);

  // Navigation dropdown: Products menu opens after a long press or double-click.
  const [productsMenuOpen, setProductsMenuOpen] = useState(false);

  const productsShowTimerRef = useRef<any>(null);
  const productsHideTimerRef = useRef<any>(null);
  const productsPressTimerRef = useRef<any>(null);
  const productsClickTimerRef = useRef<any>(null);
  const productsLongPressTriggeredRef = useRef(false);

  const clearProductsPressTimer = () => {
    if (productsPressTimerRef.current) {
      clearTimeout(productsPressTimerRef.current);
      productsPressTimerRef.current = null;
    }
  };

  const handleProductsMouseDown = () => {
    clearProductsPressTimer();
    productsLongPressTriggeredRef.current = false;
    productsPressTimerRef.current = setTimeout(() => {
      setProductsMenuOpen(true);
      productsLongPressTriggeredRef.current = true;
      productsPressTimerRef.current = null;
    }, 1000);
  };

  const handleProductsMouseUp = () => {
    clearProductsPressTimer();
  };

  const clearProductsClickTimer = () => {
    if (productsClickTimerRef.current) {
      clearTimeout(productsClickTimerRef.current);
      productsClickTimerRef.current = null;
    }
  };

  const handleProductsClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (productsLongPressTriggeredRef.current) {
      productsLongPressTriggeredRef.current = false;
      return;
    }

    clearProductsClickTimer();
    if (event.detail > 1) return;

    productsClickTimerRef.current = setTimeout(() => {
      openProductsCenterFromTopNav();
      productsClickTimerRef.current = null;
    }, 300);
  };

  const handleProductsDoubleClick = () => {
    clearProductsClickTimer();
    clearProductsPressTimer();
    productsLongPressTriggeredRef.current = false;
    setProductsMenuOpen(true);
  };

  const handleProductsMouseLeave = () => {
    clearProductsPressTimer();
    if (productsShowTimerRef.current) {
      clearTimeout(productsShowTimerRef.current);
      productsShowTimerRef.current = null;
    }
    if (!productsHideTimerRef.current) {
      productsHideTimerRef.current = setTimeout(() => {
        setProductsMenuOpen(false);
        productsHideTimerRef.current = null;
      }, 1000); // 1000ms 延时，彻底告别“很容易消失”
    }
  };

  const closeProductsMenuInstantly = () => {
    setProductsMenuOpen(false);
    clearProductsPressTimer();
    clearProductsClickTimer();
    productsLongPressTriggeredRef.current = false;
    if (productsShowTimerRef.current) clearTimeout(productsShowTimerRef.current);
    if (productsHideTimerRef.current) clearTimeout(productsHideTimerRef.current);
    productsShowTimerRef.current = null;
    productsHideTimerRef.current = null;
  };

  useEffect(() => {
    return () => {
      clearProductsPressTimer();
      clearProductsClickTimer();
      if (productsShowTimerRef.current) clearTimeout(productsShowTimerRef.current);
      if (productsHideTimerRef.current) clearTimeout(productsHideTimerRef.current);
    };
  }, []);

  const applyBatchProducts = (products: Product[]) => {
    return mergeBatchProductsIntoBase(products, batchProductsRef.current);
  };

  const enforcePublishedVisibility = (products: Product[]) => {
    return dedupeProductsForDisplay(filterExcludedProductCategories(products).filter(isPublishedProduct));
  };

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const syncRouteStateFromLocation = () => {
    const routeState = resolveRouteState(window.location.pathname, window.location.hash);
    setActiveTab(routeState.activeTab);
    setActiveProductCategory(routeState.activeProductCategory);
    setActiveReviewType(routeState.activeReviewType);
    setActiveEvaluationId(routeState.activeEvaluationId);
    setActiveNewsCategory(routeState.activeNewsCategory || "all");
    setActiveNewsArticleId(routeState.activeNewsArticleId || "");
    setActiveGuidesCategory(routeState.activeGuidesCategory || "all");
    setActiveGuidesProductCategory(routeState.activeGuidesProductCategory || "");
    setActiveGuidesArticleId(routeState.activeGuidesArticleId || "");
    setActiveProductId(routeState.activeProductId || "");
    setActivePageIndex(routeState.activePageIndex);
    setCurrentPath(routeState.currentPath);
    setIsRouteNotFound(Boolean(routeState.isNotFound));
  };

  const saveCmsEntrySnapshot = () => {
    const path = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (window.location.hash.startsWith("#cms")) {
      return;
    }
    safeStorageSet(
      CMS_ENTRY_SNAPSHOT_KEY,
      JSON.stringify({
        path,
        scrollY: window.scrollY,
        ts: Date.now(),
      }),
    );
  };

  const readCmsEntrySnapshot = (): { path: string; scrollY: number } | null => {
    const raw = safeStorageGet(CMS_ENTRY_SNAPSHOT_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as { path?: unknown; scrollY?: unknown };
      const path = String(parsed?.path || "").trim();
      const scrollY = Number(parsed?.scrollY || 0);
      if (!path || path.includes("#cms")) return null;
      return {
        path,
        scrollY: Number.isFinite(scrollY) && scrollY >= 0 ? scrollY : 0,
      };
    } catch {
      return null;
    }
  };

  const clearCmsEntrySnapshot = () => {
    safeStorageRemove(CMS_ENTRY_SNAPSHOT_KEY);
  };

  const restoreCmsEntrySnapshot = (snapshot: { path: string; scrollY: number }) => {
    const parsedUrl = new URL(snapshot.path, window.location.origin);
    const normalizedPath = normalizePathname(parsedUrl.pathname || "/");
    const nextUrl = `${normalizedPath}${parsedUrl.search || ""}${parsedUrl.hash || ""}`;
    window.history.replaceState(null, "", nextUrl);
    syncRouteStateFromLocation();
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: snapshot.scrollY, behavior: "auto" });
      });
    });
  };

  /**
   * Keep the /zh prefix when navigating inside a translated section. The URL
   * is the indexable language variant, so a client-side jump (category chip,
   * pagination, opening an article) must not silently drop it — otherwise
   * /zh/guides rewrote itself to /guides and the Chinese page was gone.
   */
  const langPath = (path: string): string => (isZhPath(currentPath) ? withZhPrefix(path) : path);

  const navigateToPath = (path: string, options?: { replace?: boolean; preserveScroll?: boolean }) => {    const normalizedPath = normalizePathname(path);
    const shouldReplace = options?.replace ?? false;
    const preserveScroll = options?.preserveScroll ?? false;
    const hasChanged = window.location.pathname !== normalizedPath || window.location.hash.startsWith("#cms");

    if (hasChanged) {
      if (shouldReplace) {
        window.history.replaceState(null, "", normalizedPath);
      } else {
        window.history.pushState(null, "", normalizedPath);
      }
    }

    syncRouteStateFromLocation();
    if (!preserveScroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (activeTab !== "news") {
      return;
    }
    if (currentPath !== "/news/page/1") {
      return;
    }
    navigateToPath("/news", { replace: true, preserveScroll: true });
  }, [activeTab, currentPath]);

  useEffect(() => {
    if (activeTab !== "products") {
      return;
    }
    if (currentPath !== "/products/scooters") {
      return;
    }
    navigateToPath("/products/kids_scooters", { replace: true, preserveScroll: true });
  }, [activeTab, currentPath]);

  const navigateToTab = (tabId: string) => {
    if (tabId === "admin") {
      saveCmsEntrySnapshot();
      if (window.location.hash !== "#cms") {
        window.location.hash = "cms";
      } else {
        syncRouteStateFromLocation();
      }
      return;
    }

    const tabPathMap: Record<string, string> = {
      home: "/",
      products: "/products",
      reviews: "/reviews",
      guides: "/guides",
      news: "/news",
      about: "/about",
      auth: "/auth",
    };

    // Only /zh/guides and /zh/news are translated sections. Every other tab
    // has no Chinese edition (/zh/<path> 301s back to English), so those two
    // keep the prefix and the rest deliberately land on the English URL.
    // Without this, a Chinese reader clicking 选购指南 was sent to /guides:
    // the URL decides the language, so the whole page flipped to English.
    const path = tabPathMap[tabId] || "/";
    const localized = tabId === "guides" || tabId === "news" ? langPath(path) : path;
    navigateToPath(localized);
  };

  const openAdminProductEditor = (product: Product) => {
    saveCmsEntrySnapshot();
    const productId = encodeURIComponent(String(product?.id || "").trim());
    const nextHash = productId ? `#cms?menu=products&productId=${productId}` : "#cms?menu=products";

    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      syncRouteStateFromLocation();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openAdminGuideEditor = (guideId: string) => {
    saveCmsEntrySnapshot();
    const safeGuideId = encodeURIComponent(String(guideId || "").trim());
    const nextHash = safeGuideId ? `#cms?menu=guides&guideId=${safeGuideId}` : "#cms?menu=guides";

    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      syncRouteStateFromLocation();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCloseAdminPanel = () => {
    const snapshot = readCmsEntrySnapshot();
    clearCmsEntrySnapshot();

    if (snapshot) {
      restoreCmsEntrySnapshot(snapshot);
      return;
    }

    navigateToPath("/products", { replace: true });
  };

  const rememberReturnView = (section: "news" | "guides") => {
    const snapshot = {
      path: `${window.location.pathname}${window.location.search}${window.location.hash}`,
      scrollY: window.scrollY,
    };
    if (section === "news") {
      newsReturnViewRef.current = snapshot;
    } else {
      guidesReturnViewRef.current = snapshot;
    }
  };

  const restoreReturnView = (section: "news" | "guides", fallbackPath: string) => {
    const snapshot = section === "news" ? newsReturnViewRef.current : guidesReturnViewRef.current;
    const targetPath = snapshot?.path || fallbackPath;
    const targetScrollY = snapshot?.scrollY ?? 0;

    navigateToPath(targetPath, { preserveScroll: true });

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: targetScrollY, behavior: "auto" });
      });
    });

    if (section === "news") {
      newsReturnViewRef.current = null;
    } else {
      guidesReturnViewRef.current = null;
    }
  };

  const restoreProductDetailReturnView = (allowedPathPrefix = "/products") => {
    const snapshot = productDetailReturnViewRef.current;
    if (!snapshot) return false;

    const parsedUrl = new URL(snapshot.path, window.location.origin);
    const normalizedPath = normalizePathname(parsedUrl.pathname || "/");
    const matchesProductsPath =
      normalizedPath === allowedPathPrefix || normalizedPath.startsWith(`${allowedPathPrefix}/`);

    if (!matchesProductsPath) {
      return false;
    }

    productDetailReturnViewRef.current = null;
    const nextUrl = `${normalizedPath}${parsedUrl.search || ""}${parsedUrl.hash || ""}`;
    navigateToPath(nextUrl, { preserveScroll: true });

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: snapshot.scrollY, behavior: "auto" });
      });
    });

    return true;
  };

  const openProductsCenterFromTopNav = (options?: { scrollToExpertPicks?: boolean }) => {
    const restored = activeTab === "product_detail" && restoreProductDetailReturnView("/products");
    closeProductsMenuInstantly();
    if (restored) return;

    if (options?.scrollToExpertPicks) {
      if (activeTab === "products" && activeProductCategory === "all") {
        const element = document.getElementById("expert-picks-anchor");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      } else {
        localStorage.setItem("scrollToExpertPicks", "true");
      }
    }

    navigateToPath("/products");
  };

  const openHomeFromTopNav = () => {
    const restored = activeTab === "product_detail" && restoreProductDetailReturnView("/");
    closeProductsMenuInstantly();
    if (restored) return;
    navigateToPath("/");
  };

  useEffect(() => {
    // Backward compatibility for legacy child components that still call window.setActiveTab or navigateToPath.
    (window as any).setActiveTab = navigateToTab;
    (window as any).navigateToPath = navigateToPath;
    (window as any).setActiveGuidesCategory = setActiveGuidesCategory;
    return () => {
      if ((window as any).setActiveTab === navigateToTab) {
        delete (window as any).setActiveTab;
      }
      if ((window as any).navigateToPath === navigateToPath) {
        delete (window as any).navigateToPath;
      }
      if ((window as any).setActiveGuidesCategory === setActiveGuidesCategory) {
        delete (window as any).setActiveGuidesCategory;
      }
    };
  }, [navigateToTab, navigateToPath, setActiveGuidesCategory]);

  useEffect(() => {
    const handleLocationUpdate = () => {
      if (activeTabRef.current === "product_detail") {
        setSelectedProduct(null);
      }
      syncRouteStateFromLocation();
    };

    window.addEventListener("popstate", handleLocationUpdate);
    window.addEventListener("hashchange", handleLocationUpdate);
    return () => {
      window.removeEventListener("popstate", handleLocationUpdate);
      window.removeEventListener("hashchange", handleLocationUpdate);
    };
  }, []);

  // Country & Currency State
  const [countryCode] = useState<string>(() => {
    // Guarded for the build-time SSR renderer (src/ssr/home-entry.tsx): no
    // window means no query string, and the homepage renders in US dollars.
    const params = new URLSearchParams(
      typeof window !== "undefined" ? window.location.search : "",
    );
    const requestedCurrency = String(params.get("currency") || "").trim().toUpperCase();
    const countryFromCurrency = CURRENCY_TO_COUNTRY_CODE[requestedCurrency];
    if (countryFromCurrency) {
      return countryFromCurrency;
    }

    const saved = safeStorageGet("app_country");
    const allowedCountries = ["US", "DE", "GB"];
    if (saved && allowedCountries.includes(saved)) {
      return saved;
    }
    try {
      const locale = Intl.DateTimeFormat().resolvedOptions().locale;
      const detected = locale.split("-")[1]?.toUpperCase();
      return allowedCountries.includes(detected) ? detected : "US"; // Baseline is US (USD)
    } catch {
      return "US";
    }
  });

  useEffect(() => {
    safeStorageSet("app_lang", lang);
  }, [lang]);

  // URL decides language on every path change, including a full page load.
  // /zh -> Chinese, any non-/zh path -> English. localStorage is still written
  // for the client-only toggle below, but it no longer overrides the URL.
  useEffect(() => {
    setLang(isZhPath(currentPath) ? "zh" : "en");
  }, [currentPath]);

  /**
   * Language toggle. When the current page has a translated counterpart the
   * toggle navigates to it (the URL is the indexable variant, so the path has
   * to change); otherwise it stays a client-side switch, as before.
   */
  const toggleLang = () => {
    if (hasZhVariant(currentPath)) {
      const target = languageAlternatePath(currentPath);
      safeStorageSet("app_lang", isZhPath(currentPath) ? "en" : "zh");
      setLang(isZhPath(currentPath) ? "en" : "zh");
      navigateToPath(target);
      return;
    }
    setLang((prev) => (prev === "zh" ? "en" : "zh"));
  };

  useEffect(() => {
    safeStorageSet("app_country", countryCode);
  }, [countryCode]);

  const t = translations[lang] || translations.zh;
  const currencyData = getCurrencyData(countryCode);
  const productNavOptions = PRODUCT_NAV_OPTIONS.map((item) => ({
    id: item.id,
    label: lang === "zh" ? item.zh : item.en,
  }));

  const productsMegaMenuCategories = [
    { id: "stroller", labelZh: "🛒 婴儿手推车 (STROLLER)", labelEn: "🛒 Stroller", descZh: "越野级避震与精细安全守护出行工具", descEn: "Ultra protection travel buggies & strollers" },
    { id: "balance_bike", labelZh: "🚲 儿童平衡车 (BALANCE BIKE)", labelEn: "🚲 Balance Bike", descZh: "核心力与双腿平衡锻炼物理启盟车", descEn: "Ergonomic toddler's first helper bikes" },
    { id: "kids_bikes", labelZh: "🚴 儿童自行车 (KIDS BIKES)", labelEn: "🚴 Kids Bike", descZh: "高刚度安全防护进阶变速踩踏辅轮车", descEn: "Sturdy safety frame with training tires" },
    { id: "electric_vehicles", labelZh: "⚡ 儿童电动车 (KIDS ELECTRIC CAR)", labelEn: "⚡ Kids Electric Car", descZh: "多功能安全遥控双向物理仿真驾驶座舱", descEn: "Interactive dual-drive simulated cool wheels" },
    { id: "kids_scooters", labelZh: "🛹 儿童滑板车 (KIDS SCOOTER)", labelEn: "🛹 Kids Scooter", descZh: "重力无缝双弹簧重力转向闪光滑轮", descEn: "Lean-to-steer PU dynamic flashing wheels" },
    { id: "car_seat", labelZh: "💺 安全座椅 (KIDS CAR SEATS)", labelEn: "💺 Kids Car Seat", descZh: "深空双防侧撞顶级安全包裹守护摇篮", descEn: "Impact shock-resistant newborn protection" },
  ];
  const reviewNavOptions = REVIEW_NAV_OPTIONS.map((item) => ({
    id: item.id,
    label: lang === "zh" ? item.zh : item.en,
  }));
  const productSeoHints = useMemo(
    () => getProductSeoKeywords(activeProductCategory, lang),
    [activeProductCategory, lang]
  );
  const reviewSeoHints = useMemo(
    () => getReviewSeoKeywords(activeReviewType, lang),
    [activeReviewType, lang]
  );

  const handlePrimaryTabClick = (tabId: string) => {
    navigateToTab(tabId);
  };

  const handleHomeCategorySelect = (categoryId: string) => {
    const normalizedCategoryId = normalizeProductRouteCategory(categoryId);
    safeStorageSet("scrollToExpertPicks", "true");
    navigateToPath(normalizedCategoryId === "all" ? "/products" : productCategoryPath(normalizedCategoryId));
  };

  // 1. Core child mechanics states
  const [childProfile, setChildProfileState] = useState<ChildProfile>({
    age: 4,
    height: 102,
    inseam: 38,
    weight: 16,
    experience: "beginner",
  });

  const setChildProfile = (profileOrUpdater: ChildProfile | ((prev: ChildProfile) => ChildProfile)) => {
    setChildProfileState(prev => {
      const newProfile = typeof profileOrUpdater === 'function' ? profileOrUpdater(prev) : profileOrUpdater;
      
      const currentUser = getCurrentFirebaseUser();
      const isBypass = isDevAdminBypassEnabled();
      if (currentUser && !isBypass) {
        void saveChildProfileToFirestore(currentUser.uid, newProfile);
      }
      
      return newProfile;
    });
  };

  // 3. User local bookmarks, up to 3 compares, and session login email
  const [savedProducts, setSavedProducts] = useState<Product[]>([]);
  const [compareList, setCompareList] = useState<Product[]>(() => {
    try {
      // Guarded for the build-time SSR renderer (src/ssr/home-entry.tsx):
      // there is no localStorage outside a browser, so there is no cache.
      const cached =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("unauth_compare_list")
          : null;
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      console.error("Failed to parse unauth_compare_list", e);
    }
    return [];
  });
  const [compareError, setCompareError] = useState<string | null>(null);

  const triggerCompareError = (msg: string) => {
    setCompareError(msg);
    window.setTimeout(() => {
      setCompareError(prev => prev === msg ? null : prev);
    }, 3000);
  };

  // Homepage card compare toggle — same rules as ProductsSection (max 4,
  // same-category only), without the section-local toast machinery.
  const handleHomeToggleCompare = (product: Product) => {
    const exists = compareList.find(p => p.id === product.id);
    if (exists) {
      setCompareList(compareList.filter(p => p.id !== product.id));
      return;
    }
    if (compareList.length > 0) {
      const baseCategory = String(compareList[0].category || (compareList[0] as any).categoryId || "");
      const thisCategory = String(product.category || (product as any).categoryId || "");
      if (baseCategory && thisCategory && baseCategory !== thisCategory) {
        triggerCompareError(lang === "zh" ? "只能对比同一品类的产品" : "You can only compare products within the same category");
        return;
      }
    }
    if (compareList.length >= 4) {
      triggerCompareError(lang === "zh" ? "最多同时对比 4 款产品" : "You can compare up to 4 products at a time");
      return;
    }
    setCompareList([...compareList, product]);
  };

  const [viewHistory, setViewHistory] = useState<Product[]>(() => {
    try {
      // Guarded for the build-time SSR renderer (src/ssr/home-entry.tsx):
      // there is no localStorage outside a browser, so there is no cache.
      const cached =
        typeof localStorage !== "undefined"
          ? localStorage.getItem("unauth_view_history")
          : null;
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      console.error("Failed to parse unauth_view_history", e);
    }
    return [];
  });

  const [userEmail, setUserEmail] = useState<string>(() => {
    const isBypass = isDevAdminBypassEnabled();
    return isBypass ? "hhool.student@gmail.com" : "";
  });

  // Global CMS settings, Products, and Evaluations state
  const [cmsSettings, setCmsSettings] = useState<CMSSettings | null>(null);
  // The build-time SSR renderer (src/ssr/home-entry.tsx) hands the published
  // CMS products over through this global. App.tsx's own effect fills this
  // state in the browser; under a static render that effect never runs, so
  // without this handoff the delivered homepage would ship zero product
  // cards. In the browser the global is absent and the state starts empty,
  // exactly as before.
  const [productsData, setProductsData] = useState<Product[]>(
    () => ((globalThis as any).__BBT_SSR_PRODUCTS__ as Product[] | undefined) ?? [],
  );
  const [evaluationsData, setEvaluationsData] = useState<Evaluation[]>([]);

  // Publish the CMS-arranged reference cluster to every consumer of the block
  // (the hub, product details and the six reference pages all render it).
  // Until settings arrive the shared module serves the built-in default list,
  // which is the same list the prerender ships.
  useEffect(() => {
    setReferenceClusterConfig(cmsSettings?.referenceCluster);
  }, [cmsSettings]);

  // Cache compareList and viewHistory on change and keep them fresh relative to database updates
  useEffect(() => {
    try {
      localStorage.setItem("unauth_compare_list", JSON.stringify(compareList));
    } catch (e) {
      console.error("Failed to write to unauth_compare_list", e);
    }
  }, [compareList]);

  // Load compared products from URL search query on direct access or shared URL
  useEffect(() => {
    if (productsData.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const idsParam = params.get("ids");
      if (idsParam) {
        const ids = idsParam.split(",").map(id => id.trim()).filter(Boolean);
        const matched = ids
          .map(id => productsData.find(p => p.id === id))
          .filter((p): p is Product => !!p);
        if (matched.length > 0) {
          const matchedIds = matched.map(m => m.id).join(",");
          const currentIds = compareList.map(c => c.id).join(",");
          if (matchedIds !== currentIds) {
            setCompareList(matched);
          }
        }
      }
    }
  }, [productsData, currentPath]);

  useEffect(() => {
    try {
      localStorage.setItem("unauth_view_history", JSON.stringify(viewHistory));
    } catch (e) {
      console.error("Failed to write to unauth_view_history", e);
    }
  }, [viewHistory]);

  useEffect(() => {
    if (productsData.length > 0) {
      setCompareList(prev => {
        let changed = false;
        const updated = prev.map(item => {
          const matched = findLatestProductMatch(productsData, item);
          if (matched && JSON.stringify(matched) !== JSON.stringify(item)) {
            changed = true;
            return matched;
          }
          return item;
        });
        return changed ? updated : prev;
      });

      setViewHistory(prev => {
        let changed = false;
        const updated = prev.map(item => {
          const matched = findLatestProductMatch(productsData, item);
          if (matched && JSON.stringify(matched) !== JSON.stringify(item)) {
            changed = true;
            return matched;
          }
          return item;
        });
        return changed ? updated : prev;
      });

      setSelectedProduct(prev => {
        if (!prev) return prev;
        const matched = findLatestProductMatch(productsData, prev);
        if (!matched) return prev;
        return JSON.stringify(matched) === JSON.stringify(prev) ? prev : matched;
      });
    }
  }, [productsData]);

  // Load CMS settings, Products, and Evaluations on mount / tab change
  useEffect(() => {
    let isActive = true;

    const loadCmsData = async () => {
      const s = await getD1CMSSettings();
      if (!isActive) return;
      if (s) {
        setCmsSettings(s);
      }

      const publishedProducts = await getD1CMSProducts(true);
      if (!isActive) return;
      if (publishedProducts && publishedProducts.length > 0) {
        let nextProducts = enforcePublishedVisibility(publishedProducts);
        try {
          const bundle = await fetchContentBundle(getBundleFetchOptions());
          if (!isActive) return;
          const fallbackProducts = bundle.products && bundle.products.length > 0
            ? enforcePublishedVisibility(bundle.products)
            : enforcePublishedVisibility(await loadDefaultProductsData());
          if (!isActive) return;
          nextProducts = mergeCmsWithFallbackByCategory(nextProducts, fallbackProducts);
        } catch {
          if (!isActive) return;
          const defaultProducts = await loadDefaultProductsData();
          if (!isActive) return;
          nextProducts = mergeCmsWithFallbackByCategory(
            nextProducts,
            enforcePublishedVisibility(defaultProducts)
          );
        }

        const withBatch = applyBatchProducts(nextProducts);
        const finalProducts = enforcePublishedVisibility(withBatch);
        setProductsData(finalProducts);
      } else {
        try {
          const bundle = await fetchContentBundle(getBundleFetchOptions());
          if (!isActive) return;
          if (bundle.products && bundle.products.length > 0) {
            const withBatch = applyBatchProducts(bundle.products);
            const finalProducts = enforcePublishedVisibility(withBatch);
            setProductsData(finalProducts);
          } else {
            const defaultProducts = await loadDefaultProductsData();
            if (!isActive) return;
            const withBatch = applyBatchProducts(defaultProducts);
            const finalProducts = enforcePublishedVisibility(withBatch);
            setProductsData(finalProducts);
          }
        } catch {
          if (!isActive) return;
          const defaultProducts = await loadDefaultProductsData();
          if (!isActive) return;
          const withBatch = applyBatchProducts(defaultProducts);
          const finalProducts = enforcePublishedVisibility(withBatch);
          setProductsData(finalProducts);
        }
      }

      const evs = await getD1CMSEvaluations(true);
      if (!isActive) return;
      setEvaluationsData(evs);
    };

    const fetchData = async () => {
      if (!isScrapedContentSource()) {
        try {
          await loadCmsData();
        } catch (err) {
          console.error("Failed to load CMS data:", err);
          try {
            const bundle = await fetchContentBundle(getBundleFetchOptions());
            if (!isActive) return;
            if (bundle.settings) {
              setCmsSettings(bundle.settings);
            }
            if (bundle.products && bundle.products.length > 0) {
              const withBatch = applyBatchProducts(bundle.products);
              const finalProducts = enforcePublishedVisibility(withBatch);
              setProductsData(finalProducts);
            }
            if (bundle.evaluations && bundle.evaluations.length > 0) {
              setEvaluationsData(bundle.evaluations);
            }
          } catch (bundleErr) {
            console.error("Fallback content bundle load failed:", bundleErr);
          }
        }
        return;
      }

      try {
        const bundle = await fetchContentBundle(getBundleFetchOptions());
        if (!isActive) return;

        if (bundle.settings && bundle.products.length > 0 && bundle.evaluations.length > 0) {
          setCmsSettings(bundle.settings);
          const withBatch = applyBatchProducts(bundle.products);
          const finalProducts = enforcePublishedVisibility(withBatch);
          setProductsData(finalProducts);
          setEvaluationsData(bundle.evaluations);
          return;
        }

        throw new Error("Content bundle is incomplete.");
      } catch (err) {
        console.warn("Failed to load content bundle, falling back to CMS data:", err);
        try {
          await loadCmsData();
        } catch (fallbackErr) {
          console.error("Failed to load CMS fallback data:", fallbackErr);
        }
      }
    };
    fetchData();
    return () => {
      isActive = false;
    };
  }, [activeTab]);

  // Load batch products from report files to supplement CMS data
  useEffect(() => {
    let isActive = true;

    const { categoryId } = getBundleFetchOptions() as { categoryId?: string };
    const shouldLoadBatchData = (activeTab === "products" || activeTab === "product_detail") && Boolean(categoryId);

    if (!shouldLoadBatchData || !categoryId) {
      batchProductsRef.current = [];
      return () => {
        isActive = false;
      };
    }

    const loadBatchData = async () => {
      try {
        console.log(`Loading batch products from reports for category: ${categoryId}`);
        const batchProducts = await loadBatchProducts([categoryId]);
        if (!isActive) return;
        
        if (batchProducts && batchProducts.length > 0) {
          console.log(`Loaded ${batchProducts.length} batch products, merging with existing data`);
          batchProductsRef.current = batchProducts;
          // Merge batch products with existing data, preferring batch if duplicate IDs exist
          setProductsData(prev => {
            const merged = mergeBatchProductsIntoBase(prev, batchProducts);
            const finalProducts = enforcePublishedVisibility(merged);
            return finalProducts;
          });
        }
      } catch (err) {
        console.error("Failed to load batch products:", err);
      }
    };

    // Delay batch load slightly to let CMS data load first
    const timer = setTimeout(() => {
      loadBatchData();
    }, 1000);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [activeTab, currentPath]);

  // Synchronize bookmarked products whenever productsData or login state changes
  useEffect(() => {
    const syncBookmarks = async () => {
      const currentUser = getCurrentFirebaseUser();
      if (currentUser && productsData.length > 0) {
        try {
          const bookmarkedIds = await getBookmarksFromFirestore(currentUser.uid);
          const mappedProducts = productsData.filter((p) => bookmarkedIds.includes(p.id));
          setSavedProducts(mappedProducts);
        } catch (error) {
          console.error("加载云端收藏夹失败:", error);
        }
      } else {
        const isBypass = isDevAdminBypassEnabled();
        if (!currentUser && !isBypass) {
          setSavedProducts([]);
        }
      }
    };
    syncBookmarks();
  }, [productsData, userEmail]);

  // Listen to Firebase Auth state — ONLY on the surfaces that can use it.
  //
  // Audit H2 (2026-12-31): this effect used to subscribe unconditionally, which
  // made the Firebase auth SDK (and the ~96 KB __/auth/iframe.js frame it
  // fetches) part of every page load, guide pages included. The SDK now loads
  // on demand (src/lib/firebase.ts) and this subscription is created only
  // when the reader can possibly be signing in, or already is:
  //   - /auth (the sign-in page) and /search, which share its noindex surface;
  //   - the admin panel (activeTab "admin", hash #cms);
  //   - a browser that already carries a Firebase session
  //     (localStorage `firebase:authUser:*`), so a returning signed-in reader
  //     is still restored on whatever page they land on.
  // Everywhere else authLoading is released immediately and nothing is fetched;
  // navigating to /auth later re-runs this effect through its deps.
  useEffect(() => {
    const isBypass = isDevAdminBypassEnabled();
    if (isBypass) {
      setUserEmail("hhool.student@gmail.com");
      setIsAdmin(true);
      setAuthLoading(false);
      return;
    }

    const needsAuth =
      activeTab === "auth" ||
      activeTab === "admin" ||
      isSearchOrAuthPath(currentPath) ||
      hasFirebaseSessionHint();
    if (!needsAuth) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    setAuthLoading(true);
    void getFirebaseAuth()
      .then((auth) => {
        if (cancelled) return;
        unsubscribe = auth.onAuthStateChanged(async (user) => {
          if (cancelled) return;
          if (user) {
            setUserEmail(user.email || "");

            // Admin verification logic
            try {
              const adminStatus = await checkIsAdmin(user.uid, user);
              if (!cancelled) setIsAdmin(adminStatus);
            } catch (error) {
              console.error("Admin check failed:", error);
              if (!cancelled) setIsAdmin(false);
            }

            // Fetch user's child profile
            try {
              const profile = await getChildProfileFromFirestore(user.uid);
              if (profile && !cancelled) {
                setChildProfileState(profile); // Bypass the save logic since we just fetched it
              }
            } catch (err) {
              console.error("Failed to load child profile:", err);
            }
          } else {
            setUserEmail("");
            setIsAdmin(false);
          }
          if (!cancelled) setAuthLoading(false);
        });
      })
      .catch((error) => {
        console.error("Firebase auth init failed:", error);
        if (!cancelled) setAuthLoading(false);
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [activeTab, currentPath]);

  // Interceptor wrapper to synchronize bookmark additions/removals with Firebase
  const updateSavedProductsAndFirestore = async (newProducts: Product[]) => {
    const currentUser = getCurrentFirebaseUser();
    if (currentUser) {
      const currentIds = savedProducts.map(p => p.id);
      const newIds = newProducts.map(p => p.id);
      
      // Check which items were added
      const added = newProducts.filter(p => !currentIds.includes(p.id));
      for (const item of added) {
        await addBookmarkToFirestore(currentUser.uid, item.id);
      }
      
      // Check which items were removed
      const removed = savedProducts.filter(p => !newIds.includes(p.id));
      for (const item of removed) {
        await removeBookmarkFromFirestore(currentUser.uid, item.id);
      }
    }
    setSavedProducts(newProducts);
  };

  // 4. Detail view state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeStandardDimension, setActiveStandardDimension] = useState<string | null>(null);
  const [previousTab, setPreviousTab] = useState<string>("home");

  // Synchronize URL-derived activeProductId to selectedProduct state
  useEffect(() => {
    if (productsData.length > 0) {
      if (activeProductId) {
        const found = matchRouteProduct(productsData, activeProductId);
        if (found) {
          setSelectedProduct(found);
          setActiveTab("product_detail");
        } else {
          setSelectedProduct(null);
          if (activeTab === "product_detail") {
            // Unknown product id: fold the URL onto /products (replace) so the
            // hub canonical owns the request instead of an indexable soft 404.
            navigateToPath("/products", { replace: true, preserveScroll: true });
          }
        }
      } else if (activeTab === "product_detail") {
        setSelectedProduct(null);
        setActiveTab("products");
      }
    }
  }, [activeProductId, productsData]);

  useEffect(() => {
    if (authLoading) return;
    if (activeProductCategory !== "other") return;

    // The "other" category is hidden from frontend navigation for all users.
    navigateToPath("/products", { replace: true, preserveScroll: true });
  }, [authLoading, activeProductCategory]);

  // Helper inside App to update/inject dynamic meta tags
  const updateMetaTag = (name: string, content: string) => {
    let element = document.querySelector(`meta[name="${name}"]`);
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute("name", name);
      document.head.appendChild(element);
    }
    // Single write gate for hydrated <meta>: normalize the legacy brand token
    // so CMS/default SEO strings carrying the old name cannot reach the DOM.
    // Idempotent for values that never mention a brand (robots, theme-color…).
    const localized = content.split("BalanceBikeToddler").join(SITE_BRAND);
    element.setAttribute("content", localized);
  };

  const removeMetaTag = (name: string) => {
    document.querySelectorAll(`meta[name="${name}"]`).forEach((node) => node.remove());
  };

  const updateMetaProperty = (property: string, content: string) => {
    let element = document.querySelector(`meta[property="${property}"]`);
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute("property", property);
      document.head.appendChild(element);
    }
    element.setAttribute("content", content);
  };

  const updateCanonicalLink = (href: string) => {
    let link = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      document.head.appendChild(link);
    }
    link.setAttribute("href", href);
  };

  const resolveOgImageUrl = (overrideImageUrl?: string) => {
    const origin = resolveSiteOrigin(cmsSettings);

    const source = String(overrideImageUrl || DEFAULT_OG_IMAGE_PATH).trim();
    if (!source) {
      return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
    }
    if (/^https?:\/\//i.test(source)) {
      const mapped = firstPartyMediaUrl(source);
      return mapped.startsWith("/") ? `${origin}${mapped}` : mapped;
    }
    return `${origin}${source.startsWith("/") ? source : `/${source}`}`;
  };

  const updateSocialMeta = (title: string, description: string, imageUrl?: string, type: "website" | "article" = "website") => {
    const siteName = SITE_BRAND;
    const resolvedTitle = String(title || siteName).trim() || siteName;
    const resolvedDescription = String(description || "").trim();
    const resolvedImageUrl = resolveOgImageUrl(imageUrl);
    const locale = lang === "zh" ? "zh-CN" : "en-US";

    updateMetaProperty("og:site_name", siteName);
    updateMetaProperty("og:locale", locale);
    updateMetaProperty("og:type", type);
    updateMetaProperty("og:title", resolvedTitle);
    updateMetaProperty("og:description", resolvedDescription || resolvedTitle);
    updateMetaProperty("og:image", resolvedImageUrl);
    updateMetaProperty("og:image:secure_url", resolvedImageUrl);
    updateMetaProperty("og:image:alt", resolvedTitle);
    updateMetaTag("twitter:card", "summary_large_image");
    updateMetaTag("twitter:site", "@bbtreviews");
    updateMetaTag("twitter:title", resolvedTitle);
    updateMetaTag("twitter:description", resolvedDescription || resolvedTitle);
    updateMetaTag("twitter:image", resolvedImageUrl);
  };

  const updateHreflangLinks = (links: Array<{ hreflang: string; href: string }>) => {
    // Remove the PRERENDERED alternates too, not just the ones a previous run
    // of this function added.
    //
    // The old selector only matched nodes carrying data-kidsmobi-hreflang,
    // which the prerender does not write (it emits plain
    // <link rel="alternate" hreflang=... href=...>). So on every route that
    // shipped alternates, hydrating APPENDED a second identical set and the
    // document ended up advertising each pair twice — measured on /guides and
    // on /guides/beginner/balance-bike-by-age, 6 tags for 3 pairs. Duplicate
    // hreflang for the same language is an error Google reports, and the copies
    // disagreed about the origin (the prerender wrote the build origin, the
    // SPA wrote window.location.origin), so the two sets also pointed at
    // different hosts.
    //
    // Every rel="alternate" this site emits is an hreflang pair — verified
    // across the whole build: 156 tags, all of them carrying hreflang, none of
    // any other alternate type (RSS, print, AMP). Matching on rel="alternate"
    // alone would therefore be safe, but scoping it to hreflang as well keeps
    // the selector honest if another alternate type is ever added.
    //
    // On a route with no translation this now correctly REMOVES the previous
    // page's alternates, which the old code also failed to do; a client-side
    // jump from a translated article into /guides/<category>/ left the stale
    // pair behind.
    document
      .querySelectorAll("link[rel='alternate'][hreflang], link[data-kidsmobi-hreflang='true']")
      .forEach((node) => node.remove());
    links.forEach(({ hreflang, href }) => {
      const link = document.createElement("link");
      link.setAttribute("rel", "alternate");
      link.setAttribute("hreflang", hreflang);
      link.setAttribute("href", href);
      link.setAttribute("data-kidsmobi-hreflang", "true");
      document.head.appendChild(link);
    });
  };

  const removeJsonLdScripts = () => {
    document.querySelectorAll("script[data-seo-jsonld='true']").forEach((node) => node.remove());
  };

  const injectJsonLd = (schemas: Record<string, unknown>[]) => {
    removeJsonLdScripts();
    // Whatever the prerendered HTML for this URL already describes is
    // authoritative — it is what crawlers that never run JavaScript see — so
    // only the nodes it does not carry get emitted. dropPrerenderedDuplicates
    // also retires blocks left stale by client-side navigation, so the DOM
    // keeps exactly one node per @type on every page in every render order.
    for (const schema of dropPrerenderedDuplicates(schemas)) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-seo-jsonld", "true");
      // Same canonical entity as the prerendered document: a route the
      // prerender does not know must not file the site under a second name.
      script.text = JSON.stringify(normalizeEntityGraph(schema));
      document.head.appendChild(script);
    }
  };

  const buildWebsiteSchema = (origin: string, description: string) => ({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_BRAND,
    url: `${origin}/`,
    description,
    inLanguage: lang,
    publisher: {
      "@type": "Organization",
      name: SITE_BRAND,
      url: `${origin}/`,
      logo: `${origin}/favicon-512x512.png`,
      sameAs: [
        "https://x.com/bbtreviews"
      ],
    },
    // No potentialAction: the /products?search= URL is not a parameterised
    // search endpoint (ProductsSection reads only age/type/size/power), so a
    // SearchAction here would advertise a sitelinks search box the site cannot
    // serve — audit M13. Add it back only together with a real ?q= consumer.
  });

  useEffect(() => {
    const canonicalOrigin =
      resolveSiteOrigin(cmsSettings);

    // Language alternates for the translated families (guides, news). Both
    // editions are self-canonical and cross-linked, so Google can pair them
    // instead of treating the Chinese page as a duplicate of the English one.
    if (hasZhVariant(currentPath)) {
      const enPath = stripZhPrefix(currentPath);
      const zhPath = withZhPrefix(currentPath);
      // Hub-style routes (the EN + zh guides category pages, /guides/<cat>/
      // and /zh/guides/<cat>/) are directory indexes and keep their trailing
      // slash in the canonical URL. normalizeCanonicalPath strips it, so the
      // hydrated alternates used to publish /guides/stroller while the
      // prerendered tags — and the <link rel="canonical"> — said
      // /guides/stroller/. Same-slash on both sides is what makes hreflang
      // targets identical to the self-canonical URL, which is the condition
      // Google checks before honouring the pair.
      const canonicalFor = (p: string) => guidesCategoryCanonicalPath(p) ?? normalizeCanonicalPath(p);
      updateHreflangLinks([
        { hreflang: "en", href: `${canonicalOrigin}${canonicalFor(enPath)}` },
        { hreflang: "zh", href: `${canonicalOrigin}${canonicalFor(zhPath)}` },
        { hreflang: "x-default", href: `${canonicalOrigin}${canonicalFor(enPath)}` },
      ]);
      return;
    }

    // Alternates exist exactly where a real translated edition exists (the
    // guides/news families, handled above). The homepage has no language
    // edition, and its currency views (?currency=USD|GBP|EUR) are the same
    // HTML whose canonical points back at "/" — pointing hreflang at URLs
    // that canonicalize elsewhere is the anti-pattern Google ignores, so the
    // homepage declares no alternates at all.
    updateHreflangLinks([]);
  }, [cmsSettings, currentPath]);

  // Dynamic SEO Page Meta Configuration (Title, Keywords, Description)
  useEffect(() => {
    const gscVerification = String(cmsSettings?.seoGlobal?.googleSiteVerification || "").trim();
    if (gscVerification) {
      updateMetaTag("google-site-verification", gscVerification);
    } else {
      removeMetaTag("google-site-verification");
    }

    // Analytics. The id comes from the CMS (so the owner can set it from the
    // admin panel and have it live without a redeploy) with an environment
    // variable as the build-time default.
    //
    // This is the only place the site can load GA4. The static HTML ships no
    // analytics script at all, so the load happens here, after hydration and
    // with the measurement id the CMS hands out.
    //
    // The tag loads for every reader, but the consent state decides what it
    // may do (R-910). The default is "denied", which still counts the visit
    // as a cookieless ping - no analytics cookie, no identifier - and a
    // decision the reader already made is applied before the tag configures
    // itself, so a returning reader who agreed gets a full pageview.
    const gaMeasurementId = resolveGaMeasurementId(cmsSettings as any, import.meta.env as any);
    if (gaMeasurementId) {
      loadGoogleAnalyticsScript(gaMeasurementId, consentSignalsFor(readCookiePreferences()));
    }

    const defaultRobotsIndex = String(
      cmsSettings?.seoGlobal?.defaultRobots || "index,follow,max-image-preview:large"
    ).trim() || "index,follow,max-image-preview:large";

    // Soft-404 handling: the Pages catch-all serves index.html with HTTP 200
    // for every unmatched path. Once hydrated, emit a self-canonical and a
    // robots noindex so crawlers that execute JS drop the URL instead of
    // treating it as a duplicate of the homepage.
    if (isRouteNotFound) {
      const notFoundCanonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const notFoundTitle = lang === "zh"
        ? `页面未找到 (404) | ${SITE_BRAND}`
        : `Page Not Found (404) | ${SITE_BRAND}`;
      const notFoundDesc = lang === "zh"
        ? "您访问的页面不存在。欢迎浏览我们的平衡车评测、选购指南与安全资讯。"
        : "The page you requested could not be found. Browse our balance bike reviews, buying guides, and safety news instead.";
      document.title = notFoundTitle;
      updateMetaTag("description", notFoundDesc);
      updateMetaTag("robots", "noindex,nofollow");
      updateCanonicalLink(`${notFoundCanonicalOrigin}${normalizeCanonicalPath(currentPath)}`);
      updateMetaProperty("og:title", notFoundTitle);
      updateMetaProperty("og:description", notFoundDesc);
      updateMetaProperty("og:type", "website");
      removeJsonLdScripts();
      return;
    }

    // Determine active tab database key
    let seoKey = activeTab;
    if (activeTab === "product_detail") {
      if (selectedProduct) {
        const dedupedDisplayTitle = getProductDisplayTitle(selectedProduct, lang);
        const title = buildProductDetailTitle(selectedProduct, lang);
        const desc = buildProductDetailDescription(selectedProduct, lang);

        const kws = buildProductDetailKeywords(selectedProduct, lang, resolveProductCategoryId(selectedProduct));

        document.title = title;
        updateMetaTag("description", desc);
        updateMetaTag("keywords", kws.join(", "));
        const canonicalPath = normalizeCanonicalPath(currentPath);
        const canonicalOrigin =
          resolveSiteOrigin(cmsSettings);
        const canonicalUrl = `${canonicalOrigin}${canonicalPath}`;
        const noIndex = shouldNoIndexCurrentPath(canonicalPath, window.location.search, window.location.hostname);
        updateCanonicalLink(canonicalUrl);
        updateMetaProperty("og:url", canonicalUrl);
        updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);

        const websiteSchema = buildWebsiteSchema(canonicalOrigin, desc);

        // Product images live on the store media host; resolve to an absolute
        // URL so og:image / JSON-LD do not emit site-relative "scrape_store/" paths.
        const productCoverUrl = normalizeMediaUrl(selectedProduct.imageUrl);
        // JSON-LD image and social cover point at the first-party WebP
        // derivative when the generated map has a real one (same rule as the
        // prerender): a static file on our own origin instead of the legacy
        // store host. Dead inventory URLs keep the original URL.
        const productCoverRecord = responsiveImageFor(productCoverUrl);
        const productCoverDerived =
          productCoverRecord && productCoverRecord.fallback && !productCoverRecord.src.includes("placeholder")
            ? `${canonicalOrigin}${productCoverRecord.src}`
            : "";
        const productSchemaImage = productCoverDerived || productCoverUrl;

        const productSchema: Record<string, unknown> = {
          "@context": "https://schema.org",
          "@type": "Product",
          name: dedupedDisplayTitle,
          brand: {
            "@type": "Brand",
            // Shared resolver: 54 records store a brand clipped to its first
            // word, and this value lands in structured data. The prerender calls
            // the same function, so both renderers publish one brand name.
            name: resolveProductBrand(
              selectedProduct as Parameters<typeof resolveProductBrand>[0],
              String(selectedProduct.brand || "").trim(),
            ) || dedupedDisplayTitle,
          },
          ...(productSchemaImage ? { image: [productSchemaImage] } : {}),
          url: canonicalUrl,
          description: desc,
        };
        // No `offers` block: this is an editorial affiliate publisher with no
        // cart, checkout, or first-party inventory, so a price + InStock Offer
        // would be a fabricated structured-data claim. The reference price and
        // the "Check price on Amazon" affiliate link stay in the visible body.
        // Mirrors scripts/prerender-pages.ts (delivered HTML) so both renderers
        // agree.
        // Only emit aggregateRating when the count survives the plausibility
        // gate: a fabricated-looking ratingCount is a structured-data
        // violation and is worse than having no rich result at all.
        // Rating + count come from the shared resolver (top-level fields,
        // else Product_Specifications.Item_Details "Rating"/"Review Count")
        // — the same pair the prerender and the visible product chip use.
        const { ratingValue: schemaRatingValue, ratingCount: schemaRatingCount } =
          resolveProductRatingPair(selectedProduct);
        if (schemaRatingValue && schemaRatingCount != null) {
          productSchema.aggregateRating = {
            "@type": "AggregateRating",
            ratingValue: Number(schemaRatingValue.toFixed(2)),
            reviewCount: schemaRatingCount,
            bestRating: 5,
            worstRating: 1,
          };
        }
        // Editorial review tied to the on-page Overall Score. Emit only when the
        // verdict is present, so the Review always carries a reviewBody — a
        // Rating with no body is a fabricated-looking structured-data claim.
        const editorVerdict = String(selectedProduct.editorVerdict || "").trim();
        if (Number(selectedProduct.overallScore) > 0 && editorVerdict) {
          productSchema.review = {
            "@type": "Review",
            author: { "@type": "Organization", name: `${SITE_BRAND} Editorial Team` },
            url: canonicalUrl,
            reviewRating: {
              "@type": "Rating",
              ratingValue: Math.round(Number(selectedProduct.overallScore) * 10) / 10,
              bestRating: 10,
              worstRating: 1,
            },
            reviewBody: editorVerdict,
          };
        }

        // FAQ parity with the prerendered static HTML (P1 SEO): same shared
        // builder as DetailedProductView, so schema always matches visible DOM.
        const productFaqs = buildProductFaqsFromDisplayFields(
          dedupedDisplayTitle,
          (selectedProduct as Product & { Product_Display_Fields?: Record<string, { value?: unknown }> }).Product_Display_Fields,
          Number(selectedProduct.price) > 0 ? Number(selectedProduct.price) : null,
          (selectedProduct as Product & {
            Product_Specifications?: {
              Measurements?: Record<string, unknown>;
              Features_Specs?: Record<string, unknown>;
              Item_Details?: Record<string, unknown>;
              User_Guide?: Record<string, unknown>;
            };
          }).Product_Specifications,
        );

        // The prerendered detail page already carries its own trail
        // (Home > Products > category > product). On hydration keep that
        // one instead of injecting a second, shorter trail — two
        // BreadcrumbLists for one URL is what Search Console reported as
        // duplicate breadcrumb items.
        const productBreadcrumbSchema = {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: `${window.location.origin}/`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Products",
              item: `${window.location.origin}/products`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: dedupedDisplayTitle,
              item: canonicalUrl,
            },
          ],
        };
        injectJsonLd([
          productBreadcrumbSchema,
          websiteSchema,
          productSchema,
          ...(productFaqs.length >= FAQ_MIN_QUESTIONS ? [faqPageSchema(productFaqs)] : []),
        ]);
        updateSocialMeta(
          title,
          desc,
          productSchemaImage || DEFAULT_OG_IMAGE_PATH,
          "article",
        );
      } else {
        // The delivered HTML already ships a complete, indexable product page.
        // During hydration productsData is still empty while the CMS catalogue
        // is in flight; treating that as "unknown product" wrote noindex,nofollow
        // into the rendered DOM for 10+ seconds, and GSC's live test snapshotted
        // exactly that state (measured 2026-11-07: title "Product Not Found",
        // robots noindex,nofollow from 2.2s to 12.8s after navigation).
        // Only a settled, non-empty catalogue can prove an id is genuinely absent.
        // Until then leave the delivered head untouched: a failed/slow fetch must
        // never downgrade an indexable page to a soft 404.
        if (productsData.length === 0 && DELIVERED_PRODUCT_DETAIL) return;
        // Fail-open beyond the catalogue-loading window: if the document we
        // were served for THIS exact path already carried an indexable robots
        // directive and a self-canonical, then the prerender published a real
        // product page here. A settled-but-partial client catalogue (one
        // filtered/paginated fetch, a stale snapshot) must never contradict
        // that delivered head and turn an indexed URL into a soft 404.
        const deliveredIndexable =
          /^\s*index\b/i.test(DELIVERED_HEAD.robots) &&
          DELIVERED_HEAD.routePath === DELIVERED_HEAD.canonicalPath &&
          DELIVERED_HEAD.routePath === normalizePathname(currentPath);
        if (deliveredIndexable) return;
        // Unknown product id under /products/<id>: self-canonical + noindex
        // so the empty detail view is not indexed as thin/duplicate content.
        const missingCanonicalOrigin =
          resolveSiteOrigin(cmsSettings);
        const missingTitle = lang === "zh"
          ? `产品未找到 (404) | ${SITE_BRAND}`
          : `Product Not Found (404) | ${SITE_BRAND}`;
        document.title = missingTitle;
        updateMetaTag("robots", "noindex,nofollow");
        updateCanonicalLink(`${missingCanonicalOrigin}${normalizeCanonicalPath(currentPath)}`);
        removeJsonLdScripts();
      }
      return;
    }

    if (activeTab === "compare") {
      const productNames = compareList.map(p => getProductsPageSeoTitle(p) || p.name);
      const joinedNames = productNames.join(" vs ");
      const joinedNamesZh = productNames.join(" 对比 ");

      const title = lang === "zh"
        ? (compareList.length > 0 
           ? `${joinedNamesZh} - 独家指标参数横评 | ${SITE_BRAND}` 
           : `产品指标技术对比看板 | ${SITE_BRAND}`)
        : (compareList.length > 0 
           ? `Comparing ${joinedNames} - Side-by-side Specifications | ${SITE_BRAND}` 
           : `Product Technical Comparison Dashboard | ${SITE_BRAND}`);

      const desc = lang === "zh"
        ? (compareList.length > 0 
           ? `一键横向对比 ${productNames.slice(0, 3).join("、")} 等多款童车的力学参数与物理规格。包含安全指数、尺寸、重量、轮组及刹车，为您提供极佳科学导购。` 
           : `${SITE_BRAND} 产品参数横向比对工具，支持多款车型力学参数同台竞争比对。`)
        : (compareList.length > 0
           ? `See side-by-side spec and rating comparisons for ${joinedNames}. Compare safety score, weight, price, brakes, and tires to make the best choice.`
           : "Compare technical parameters, safety ratings, frame materials, and testing scores for multiple kids mobility products.");

      const kws = lang === "zh"
        ? [...compareList.map(p => `${p.name}对比`), "童车对比报告", SITE_BRAND]
        : [...compareList.map(p => `${p.name} comparison`), "kids mobility compare", SITE_BRAND];

      document.title = title;
      updateMetaTag("description", desc);
      updateMetaTag("keywords", kws.join(", "));
      const canonicalPath = normalizeCanonicalPath(currentPath);
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${canonicalPath}${window.location.search}`;

      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(title, desc, DEFAULT_OG_IMAGE_PATH, "article");
      const noIndex = compareList.length === 0;
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);

      const websiteSchema = buildWebsiteSchema(canonicalOrigin, desc);

      const compareBreadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${window.location.origin}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Products",
            item: `${window.location.origin}/products`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: lang === "zh" ? "科学横向评测对比" : "Comparative Analysis",
            item: canonicalUrl,
          },
        ],
      };
      injectJsonLd([
        compareBreadcrumbSchema,
        websiteSchema,
        ...(compareList.length > 0 ? [
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: title,
            url: canonicalUrl,
            description: desc,
          }
        ] : [])
      ]);
      return;
    }

    if (activeTab === "transparency") {
      const transparencyPage = getTransparencyPageByPath(currentPath);
      if (transparencyPage) {
        const localizedPage = transparencyPage[lang];
        const normalizedSEO = normalizeSeoConfig(localizedPage.seo);
        // Verbatim configured path: these paths carry a trailing slash that
        // Pages 308-normalizes onto, so stripping it (normalizeCanonicalPath)
        // pointed the hydrated canonical at a redirecting URL — the 2026-10-19
        // "Alternate page" entry for /transparency/privacy-policy/.
        const canonicalPath = transparencyCanonicalPath(localizedPage.path);
        const canonicalOrigin =
          resolveSiteOrigin(cmsSettings);
        const canonicalUrl = `${canonicalOrigin}${canonicalPath}`;
        const noIndex = shouldNoIndexCurrentPath(canonicalPath, window.location.search, window.location.hostname);

        // Same builder the prerender used (src/lib/documentTitle.ts): the brand
        // suffix is part of the title here too, so a hydrated visit and a crawl
        // of the same URL report the same name. normalizeSeoConfig() also caps
        // at 72 by hard slice, which can cut a word in half — buildDocumentTitle
        // caps at 65 on a word boundary and never drops the brand.
        const pageTitle = buildDocumentTitle(normalizedSEO.title);
        const pageDescription = buildMetaDescription(normalizedSEO.description, sanitizeUnsupportedClaims);

        document.title = pageTitle;
        updateMetaTag("description", pageDescription);
        updateMetaTag("keywords", normalizedSEO.keywords.join(", "));
        updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
        updateCanonicalLink(canonicalUrl);
        updateMetaProperty("og:url", canonicalUrl);
        updateSocialMeta(pageTitle, pageDescription, DEFAULT_OG_IMAGE_PATH, "article");

        const websiteSchema = buildWebsiteSchema(canonicalOrigin, normalizedSEO.description);

        const transparencyBreadcrumbSchema = {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: `${window.location.origin}/`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: localizedPage.navLabel,
              item: canonicalUrl,
            },
          ],
        };
        injectJsonLd([
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: SITE_BRAND,
            url: `${window.location.origin}/`,
            logo: `${window.location.origin}/favicon-512x512.png`,
          },
          websiteSchema,
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: normalizedSEO.title,
            url: canonicalUrl,
            description: normalizedSEO.description,
            inLanguage: lang,
          },
          transparencyBreadcrumbSchema,
        ]);
      }
      return;
    }

    // Safety recall record: its own title/canonical pair so hydration keeps the
    // prerendered metadata instead of falling back to the homepage SEO block.
    if (activeTab === "safety") {
      const safetySeo = recallSeo[lang] || recallSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${RECALL_SAFETY_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(RECALL_SAFETY_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(safetySeo.title);
      updateMetaTag("description", buildMetaDescription(safetySeo.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", safetySeo.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(safetySeo.title), buildMetaDescription(safetySeo.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(safetySeo.title),
          url: canonicalUrl,
          description: safetySeo.description,
          inLanguage: lang,
          about: {
            "@type": "Thing",
            name: "Children's bicycle and balance bike recall record",
          },
        },
        buildDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    // Sizing / spec comparison page (Plan-B Asset 3): its own title/canonical so
    // hydration keeps the prerendered metadata instead of the homepage block.
    if (activeTab === "sizing") {
      const sizingSeoData = sizingSeo[lang] || sizingSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${SIZING_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(SIZING_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(sizingSeoData.title);
      updateMetaTag("description", buildMetaDescription(sizingSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", sizingSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(sizingSeoData.title), buildMetaDescription(sizingSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(sizingSeoData.title),
          url: canonicalUrl,
          description: sizingSeoData.description,
          inLanguage: lang,
        },
        buildSizingDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    // Kids-bike sizing / spec comparison page (Plan-B Asset): its own title/canonical.
    if (activeTab === "kids-bike-sizing") {
      const sizingSeoData = kidsBikeSizingSeo[lang] || kidsBikeSizingSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_SIZING_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_SIZING_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(sizingSeoData.title);
      updateMetaTag("description", buildMetaDescription(sizingSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", sizingSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(sizingSeoData.title), buildMetaDescription(sizingSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(sizingSeoData.title),
          url: canonicalUrl,
          description: sizingSeoData.description,
          inLanguage: lang,
        },
        buildKidsBikeSizingDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    // Safety-standards reference (Plan-B Asset 4): its own title/canonical so
    // hydration keeps the prerendered metadata instead of the homepage block.
    if (activeTab === "safety-standards") {
      const safetySeoData = safetySeo[lang] || safetySeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${SAFETY_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(SAFETY_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(safetySeoData.title);
      updateMetaTag("description", buildMetaDescription(safetySeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", safetySeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(safetySeoData.title), buildMetaDescription(safetySeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(safetySeoData.title),
          url: canonicalUrl,
          description: safetySeoData.description,
          inLanguage: lang,
        },
        buildSafetyDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    // Kids-bike safety-standards reference (Plan-B Asset 4, kids-bikes
    // counterpart): its own title/canonical so hydration keeps the prerendered
    // metadata instead of the homepage block.
    if (activeTab === "kids-bike-safety-standards") {
      const kidsSafetySeoData = kidsSafetySeo[lang] || kidsSafetySeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_SAFETY_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_SAFETY_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(kidsSafetySeoData.title);
      updateMetaTag("description", buildMetaDescription(kidsSafetySeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", kidsSafetySeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(kidsSafetySeoData.title), buildMetaDescription(kidsSafetySeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(kidsSafetySeoData.title),
          url: canonicalUrl,
          description: kidsSafetySeoData.description,
          inLanguage: lang,
        },
        buildKidsBikeSafetyDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    // Kids-bike weight reference (Plan-B Asset 5, kids-bikes counterpart): its
    // own title/canonical so hydration keeps the prerendered metadata.
    if (activeTab === "kids-bike-weight") {
      const kidsWeightSeoData = kidsWeightSeo[lang] || kidsWeightSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_WEIGHT_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_WEIGHT_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(kidsWeightSeoData.title);
      updateMetaTag("description", buildMetaDescription(kidsWeightSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", kidsWeightSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(kidsWeightSeoData.title), buildMetaDescription(kidsWeightSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(kidsWeightSeoData.title),
          url: canonicalUrl,
          description: kidsWeightSeoData.description,
          inLanguage: lang,
        },
        buildKidsBikeWeightDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "kids-bike-stability") {
      const kidsStabilitySeoData = kidsStabilitySeo[lang] || kidsStabilitySeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_STABILITY_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_STABILITY_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(kidsStabilitySeoData.title);
      updateMetaTag("description", buildMetaDescription(kidsStabilitySeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", kidsStabilitySeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(kidsStabilitySeoData.title), buildMetaDescription(kidsStabilitySeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(kidsStabilitySeoData.title),
          url: canonicalUrl,
          description: kidsStabilitySeoData.description,
          inLanguage: lang,
        },
        buildKidsBikeStabilityDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "kids-bike-what-buyers-say") {
      const kidsBuyerSeoData = kidsBuyerFeedbackSeo[lang] || kidsBuyerFeedbackSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_BUYER_FEEDBACK_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_BUYER_FEEDBACK_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(kidsBuyerSeoData.title);
      updateMetaTag("description", buildMetaDescription(kidsBuyerSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", kidsBuyerSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(kidsBuyerSeoData.title), buildMetaDescription(kidsBuyerSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(kidsBuyerSeoData.title),
          url: canonicalUrl,
          description: kidsBuyerSeoData.description,
          inLanguage: lang,
        },
        buildKidsBuyerFeedbackDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "kids-bike-recalls") {
      const kidsRecallsSeoData = kidsRecallsSeo[lang] || kidsRecallsSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_RECALLS_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_RECALLS_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(kidsRecallsSeoData.title);
      updateMetaTag("description", buildMetaDescription(kidsRecallsSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", kidsRecallsSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(kidsRecallsSeoData.title), buildMetaDescription(kidsRecallsSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(kidsRecallsSeoData.title),
          url: canonicalUrl,
          description: kidsRecallsSeoData.description,
          inLanguage: lang,
        },
        buildKidsRecallsDatasetSchema(canonicalUrl),
        buildKidsRecallsFaqSchema(canonicalUrl, lang),
      ]);
      return;
    }

    // One effect for all eight kids-scooter asset pages. Each has its own SEO
    // block in data/kidsScooterSeo.ts, keyed by path. The tab name IS the path
    // root ("kids-scooter-size"), so the path is recovered verbatim — do NOT
    // strip a prefix here (that was the bug that shipped the empty <main>).
    if (activeTab.startsWith("kids-scooter-")) {
      const scooterPath = `/${activeTab}/`;
      const scooterSeo = KIDS_SCOOTER_SEO_BY_PATH[scooterPath];
      if (scooterSeo) {
        const seoData = scooterSeo[lang] || scooterSeo.en;
        const canonicalOrigin =
          resolveSiteOrigin(cmsSettings);
        const canonicalUrl = `${canonicalOrigin}${scooterPath}`;
        const noIndex = shouldNoIndexCurrentPath(scooterPath, window.location.search, window.location.hostname);
        const docTitle = buildDocumentTitle(seoData.title);
        const metaDesc = buildMetaDescription(seoData.description, sanitizeUnsupportedClaims);

        document.title = docTitle;
        updateMetaTag("description", metaDesc);
        updateMetaTag("keywords", seoData.keywords.join(", "));
        updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
        updateCanonicalLink(canonicalUrl);
        updateMetaProperty("og:url", canonicalUrl);
        updateSocialMeta(docTitle, metaDesc, DEFAULT_OG_IMAGE_PATH, "website");

        injectJsonLd([
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: docTitle,
            url: canonicalUrl,
            description: seoData.description,
            inLanguage: lang,
          },
        ]);
        return;
      }
    }

    // One effect for all eight kids-ride-on asset pages. Each has its own SEO
    // block in data/kidsRideOnSeo.ts, keyed by path. Same rule as the scooter
    // cluster: the tab name is the path root, so the path is recovered verbatim.
    if (activeTab.startsWith("kids-ride-on-")) {
      const rideOnPath = `/${activeTab}/`;
      const rideOnSeo = KIDS_RIDE_ON_SEO_BY_PATH[rideOnPath];
      if (rideOnSeo) {
        const seoData = rideOnSeo[lang] || rideOnSeo.en;
        const canonicalOrigin =
          resolveSiteOrigin(cmsSettings);
        const canonicalUrl = `${canonicalOrigin}${rideOnPath}`;
        const noIndex = shouldNoIndexCurrentPath(rideOnPath, window.location.search, window.location.hostname);
        const docTitle = buildDocumentTitle(seoData.title);
        const metaDesc = buildMetaDescription(seoData.description, sanitizeUnsupportedClaims);

        document.title = docTitle;
        updateMetaTag("description", metaDesc);
        updateMetaTag("keywords", seoData.keywords.join(", "));
        updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
        updateCanonicalLink(canonicalUrl);
        updateMetaProperty("og:url", canonicalUrl);
        updateSocialMeta(docTitle, metaDesc, DEFAULT_OG_IMAGE_PATH, "website");

        injectJsonLd([
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: docTitle,
            url: canonicalUrl,
            description: seoData.description,
            inLanguage: lang,
          },
        ]);
        return;
      }
    }

    // One effect for the kids-tricycle and kids-stroller asset pages. Each has
    // its own SEO block in data/kidsTricycleSeo.ts / data/kidsStrollerSeo.ts,
    // keyed by path. Same rule as the ride-on cluster: the tab name is the path
    // root, so the path is recovered verbatim.
    if (activeTab.startsWith("kids-tricycle-") || activeTab.startsWith("kids-stroller-")) {
      const clusterPath = `/${activeTab}/`;
      const clusterSeo =
        KIDS_TRICYCLE_SEO_BY_PATH[clusterPath] || KIDS_STROLLER_SEO_BY_PATH[clusterPath];
      if (clusterSeo) {
        const seoData = clusterSeo[lang] || clusterSeo.en;
        const canonicalOrigin =
          resolveSiteOrigin(cmsSettings);
        const canonicalUrl = `${canonicalOrigin}${clusterPath}`;
        const noIndex = shouldNoIndexCurrentPath(clusterPath, window.location.search, window.location.hostname);
        const docTitle = buildDocumentTitle(seoData.title);
        const metaDesc = buildMetaDescription(seoData.description, sanitizeUnsupportedClaims);

        document.title = docTitle;
        updateMetaTag("description", metaDesc);
        updateMetaTag("keywords", seoData.keywords.join(", "));
        updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
        updateCanonicalLink(canonicalUrl);
        updateMetaProperty("og:url", canonicalUrl);
        updateSocialMeta(docTitle, metaDesc, DEFAULT_OG_IMAGE_PATH, "website");

        // The size-chart asset page carries a visible FAQ (dimensions, doorway
        // fit, folded size, missing folded data). Its FAQPage node hydrates
        // from the same pairs the prerender emits, mirroring the static HTML.
        const clusterSchemas: Array<Record<string, unknown>> = [
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: docTitle,
            url: canonicalUrl,
            description: seoData.description,
            inLanguage: lang,
          },
        ];
        if (clusterPath === KIDS_STROLLER_SIZE_PATH) {
          clusterSchemas.push(faqPageSchema(kidsStrollerSizeStrings[lang].faq));
        }
        injectJsonLd(clusterSchemas);
        return;
      }
    }

    // 20 new category guide pages. Each guide has its own SEO block in
    // data/categoryGuides.ts, keyed by path; the tab name is the path root, so
    // the path is recovered verbatim (do NOT strip a prefix here).
    if (CATEGORY_GUIDE_PATHS_SET.has(activeTab)) {
      const guidePath = `/${activeTab}/`;
      const guide = getCategoryGuideByTab(activeTab);
      if (guide) {
        const canonicalOrigin =
          resolveSiteOrigin(cmsSettings);
        const canonicalUrl = `${canonicalOrigin}${guidePath}`;
        const noIndex = shouldNoIndexCurrentPath(guidePath, window.location.search, window.location.hostname);
        const docTitle = buildDocumentTitle(guide.title);
        const metaDesc = buildMetaDescription(guide.description, sanitizeUnsupportedClaims);

        document.title = docTitle;
        updateMetaTag("description", metaDesc);
        updateMetaTag("keywords", guide.keywords.join(", "));
        updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
        updateCanonicalLink(canonicalUrl);
        updateMetaProperty("og:url", canonicalUrl);
        updateSocialMeta(docTitle, metaDesc, DEFAULT_OG_IMAGE_PATH, "website");

        injectJsonLd([
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: docTitle,
            url: canonicalUrl,
            description: guide.description,
            inLanguage: lang,
          },
        ]);
        return;
      }
    }

    if (activeTab === "weight-build") {
      const weightSeoData = weightSeo[lang] || weightSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${WEIGHT_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(WEIGHT_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(weightSeoData.title);
      updateMetaTag("description", buildMetaDescription(weightSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", weightSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(weightSeoData.title), buildMetaDescription(weightSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(weightSeoData.title),
          url: canonicalUrl,
          description: weightSeoData.description,
          inLanguage: lang,
        },
        buildWeightDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "by-age") {
      const ageSeoData = ageSeo[lang] || ageSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${AGE_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(AGE_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(ageSeoData.title);
      updateMetaTag("description", buildMetaDescription(ageSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", ageSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(ageSeoData.title), buildMetaDescription(ageSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(ageSeoData.title),
          url: canonicalUrl,
          description: ageSeoData.description,
          inLanguage: lang,
        },
        buildAgeDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "kids-by-age") {
      const kidsAgeSeoData = kidsAgeSeo[lang] || kidsAgeSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_AGE_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_AGE_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(kidsAgeSeoData.title);
      updateMetaTag("description", buildMetaDescription(kidsAgeSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", kidsAgeSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(kidsAgeSeoData.title), buildMetaDescription(kidsAgeSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(kidsAgeSeoData.title),
          url: canonicalUrl,
          description: kidsAgeSeoData.description,
          inLanguage: lang,
        },
        buildKidsAgeDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "kids-bike-price") {
      const kidsPriceSeoData = kidsPriceSeo[lang] || kidsPriceSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${KIDS_PRICE_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(KIDS_PRICE_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(kidsPriceSeoData.title);
      updateMetaTag("description", buildMetaDescription(kidsPriceSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", kidsPriceSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(kidsPriceSeoData.title), buildMetaDescription(kidsPriceSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(kidsPriceSeoData.title),
          url: canonicalUrl,
          description: kidsPriceSeoData.description,
          inLanguage: lang,
        },
        buildKidsPriceDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "buyer-feedback") {
      const buyerFeedbackSeoData = buyerFeedbackSeo[lang] || buyerFeedbackSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${BUYER_FEEDBACK_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(BUYER_FEEDBACK_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(buyerFeedbackSeoData.title);
      updateMetaTag("description", buildMetaDescription(buyerFeedbackSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", buyerFeedbackSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(buyerFeedbackSeoData.title), buildMetaDescription(buyerFeedbackSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(buyerFeedbackSeoData.title),
          url: canonicalUrl,
          description: buyerFeedbackSeoData.description,
          inLanguage: lang,
        },
        buildBuyerFeedbackDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "stability-track") {
      const stabilitySeoData = stabilitySeo[lang] || stabilitySeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${STABILITY_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(STABILITY_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(stabilitySeoData.title);
      updateMetaTag("description", buildMetaDescription(stabilitySeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", stabilitySeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(stabilitySeoData.title), buildMetaDescription(stabilitySeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(stabilitySeoData.title),
          url: canonicalUrl,
          description: stabilitySeoData.description,
          inLanguage: lang,
        },
        buildStabilityDatasetSchema(canonicalUrl),
      ]);
      return;
    }

    if (activeTab === "budget-bike") {
      const budgetSeoData = budgetSeo[lang] || budgetSeo.en;
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${BUDGET_PATH}`;
      const noIndex = shouldNoIndexCurrentPath(BUDGET_PATH, window.location.search, window.location.hostname);

      document.title = buildDocumentTitle(budgetSeoData.title);
      updateMetaTag("description", buildMetaDescription(budgetSeoData.description, sanitizeUnsupportedClaims));
      updateMetaTag("keywords", budgetSeoData.keywords.join(", "));
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateSocialMeta(buildDocumentTitle(budgetSeoData.title), buildMetaDescription(budgetSeoData.description, sanitizeUnsupportedClaims), DEFAULT_OG_IMAGE_PATH, "website");

      injectJsonLd([
        {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: buildDocumentTitle(budgetSeoData.title),
          url: canonicalUrl,
          description: budgetSeoData.description,
          inLanguage: lang,
        },
      ]);
      return;
    }

    // Default to mapped key if valid, fallback to 'home'
    const validKeys = ["home", "news", "products", "reviews", "guides", "about"];
    if (!validKeys.includes(seoKey)) {
      seoKey = "home";
    }
    seoKey = normalizeSeoKey(seoKey);

    // Guides/News detail view: the section reports the active article's SEO
    // metadata once its CMS data resolves. Apply it instead of the section
    // defaults so hydration does not overwrite the prerendered detail-page
    // <title>/canonical with the section-homepage values.
    const articleSeoMeta =
      seoKey === "guides" ? guidesArticleSeoMeta
      : seoKey === "news" ? newsArticleSeoMeta
      : null;
    const articleCanonicalPath = articleSeoMeta ? normalizeCanonicalPath(articleSeoMeta.canonicalPath) : "";
    if (articleSeoMeta && articleCanonicalPath && articleCanonicalPath === normalizeCanonicalPath(currentPath)) {
      const canonicalOrigin =
        resolveSiteOrigin(cmsSettings);
      const canonicalUrl = `${canonicalOrigin}${articleCanonicalPath}`;
      const noIndex = shouldNoIndexCurrentPath(articleCanonicalPath, window.location.search, window.location.hostname);

      document.title = articleSeoMeta.title;
      updateMetaTag("description", articleSeoMeta.description);
      // Only overwrite when the section actually reported a set: an empty join
      // used to blank the prerendered keywords meta on hydration (guides and
      // news detail pages reported no keywords until 2026-10-22).
      if (articleSeoMeta.keywords && articleSeoMeta.keywords.length > 0) {
        updateMetaTag("keywords", articleSeoMeta.keywords.join(", "));
      }
      updateMetaTag("robots", noIndex ? "noindex,follow,max-image-preview:large" : defaultRobotsIndex);
      updateCanonicalLink(canonicalUrl);
      updateMetaProperty("og:url", canonicalUrl);
      updateMetaProperty("og:type", "article");
      updateSocialMeta(articleSeoMeta.title, articleSeoMeta.description, articleSeoMeta.image || DEFAULT_OG_IMAGE_PATH, "article");
      // Static detail pages already carry Article + BreadcrumbList JSON-LD in
      // an unmarked block that injectJsonLd keeps, so only the generic WebSite
      // schema is emitted here. injectJsonLd's dedup pass also retires the
      // prerendered block when it belongs to a previous route, so a
      // client-side navigation replaces the stale trail with this page's own.
      injectJsonLd([buildWebsiteSchema(canonicalOrigin, articleSeoMeta.description)]);
      return;
    }

    // Channel pages — /news/<channel>, /guides/<category>, /reviews/<type> —
    // ship as prerendered files with their own curated title/description/
    // keywords and a self-canonical. Running them through the section block
    // below overwrote every one of those values with the section-homepage
    // ones; the canonical half of that bug is what Search Console reported as
    // "Alternate page with proper canonical tag" on 2026-10-19
    // (/news/new_product, /news/brand_news, /transparency/privacy-policy/).
    //
    // When the untouched static canonical still matches this exact path, we
    // are looking at the page that canonical was written for (hydration), so
    // keep its prerendered TDK. Client-side navigation into a channel leaves
    // the previous path's canonical behind, which does not match — those keep
    // the section values as before.
    // The /zh edition of a route has the same shape as its English
    // counterpart, so the prerendered Chinese TDK survives hydration instead
    // of being overwritten with the English section copy.
    const routePathForMatch = isZhPath(currentPath) ? stripZhPrefix(currentPath) : currentPath;
    const isReviewsSubIndexRoute = /^\/reviews\/(?:single|compare|value|ranking|safety)\/?$/.test(routePathForMatch);
    // The guides category axis (/guides/<category>[/<topic>]) is a channel
    // route too. It was not, because this test only looked at the TOPIC axis:
    // /guides/stroller/ has activeGuidesCategory === "all" (no topic filter),
    // so it fell through to the section block and the SPA overwrote the
    // prerendered category TDK with the /guides hub's. Same failure mode
    // Search Console reported on 2026-10-19 for /news/new_product.
    const isGuidesCategoryRoute =
      seoKey === "guides" && Boolean(activeGuidesProductCategory) && !activeGuidesArticleId;
    const isChannelRoute =
      (seoKey === "news" && activeNewsCategory !== "all" && !activeNewsArticleId) ||
      (seoKey === "guides" && activeGuidesCategory !== "all" && !activeGuidesArticleId) ||
      isGuidesCategoryRoute ||
      (seoKey === "reviews" && isReviewsSubIndexRoute);
    // Article detail routes — /guides/<topic>/<slug>, /news/<channel>/<slug>,
    // /reviews/<type>/<slug> — ship prerendered with their own curated TDK.
    // The section block below overwrites them with the section-homepage copy
    // whenever the article-level meta has not resolved yet, and that meta is
    // fed by the section component's onActiveArticleMeta after the browser-side
    // CMS fetch — which is slower than this effect. Which value survived
    // therefore depended on network timing: check:hydration reported the same
    // build passing one run and failing the next, on different routes each
    // time. Client-side navigation into an article leaves the previous path's
    // canonical behind, which does not match — those keep the section values.
    const isArticleDetailRoute =
      (seoKey === "guides" && /^\/guides\/[^/]+\/[^/]+\/?$/.test(routePathForMatch)) ||
      (seoKey === "news" && /^\/news\/[^/]+\/[^/]+\/?$/.test(routePathForMatch)) ||
      (seoKey === "reviews" && /^\/reviews\/(?:single|compare|value|ranking|safety)\/[^/]+\/?$/.test(routePathForMatch));
    if (isChannelRoute || isArticleDetailRoute) {
      // Compare PATHS, normalized on both sides, not a string suffix of the
      // absolute URL. Two separate mistakes were hiding in the old suffix test
      // (`staticCanonical.endsWith(selfPath)`):
      //
      // 1. It cannot match a directory route. normalizeCanonicalPath() strips
      //    the trailing slash, so selfPath is "/guides/stroller" while the
      //    delivered canonical is "https://balancebiketoddler.com/guides/stroller/"
      //    — no suffix match, the early return never fired, and the section
      //    block below rewrote every /guides/<category>/ and
      //    /guides/<category>/<topic>/ title with the /guides hub copy. The
      //    <h1> stayed correct because it comes from the component, which is
      //    why this presented as a component bug.
      // 2. A suffix test also matches the WRONG page: a canonical of
      //    "/foo/guides/stroller" ends with "/guides/stroller". Whole-path
      //    equality cannot.
      //
      // Read the DELIVERED canonical (captured at module load), not the live
      // one. The live value is written by this very effect, so a second run —
      // and this effect does run again once cmsSettings resolves — would read
      // back its own output instead of what the server sent. That made the
      // winner depend on network timing: the same build passed
      // check:hydration one run and failed the next, on different routes.
      const selfPath = normalizeCanonicalPath(currentPath);
      const deliveredPath = normalizeCanonicalPath(DELIVERED_HEAD.canonicalPath);
      if (selfPath !== "/" && deliveredPath === selfPath) {
        return; // hydrated onto this page's own prerendered HTML — keep its TDK
      }
    }

    const { seo: resolvedSEO, pageConfig } = resolveCmsRouteSeoConfig(cmsSettings, seoKey, lang);
    const normalizedSEO = normalizeSeoConfig(resolvedSEO);
    let titleStr = normalizedSEO.title;
    let descStr = normalizedSEO.description;
    let keywordsArr = normalizedSEO.keywords;

    // Category-hub hydration TDK: /products/:category resolves its TDK from
    // CATEGORY_TDK_MAP (src/lib/pageKeywords.ts) — the same single source the
    // prerender derives PRODUCT_CATEGORY_PAGES from — so hydration cannot
    // overwrite a hub with the generic products-hub copy. Applied BEFORE the
    // pagination suffix below so page-2+ hubs keep their " - Page N" marker.
    // kids_tricycles is covered by the map too (P0-2 re-homed "other" bucket).
    if (seoKey === "products" && activeProductCategory !== "all") {
      const customTdk = CATEGORY_TDK_MAP[activeProductCategory]?.[lang];
      if (customTdk) {
        titleStr = customTdk.title;
        descStr = customTdk.description;
        keywordsArr = customTdk.keywords;
      }
    }

    if (activePageIndex > 1 && ["products", "reviews", "guides", "news"].includes(seoKey)) {
      titleStr = lang === "zh" ? `${titleStr} - 第 ${activePageIndex} 页` : `${titleStr} - Page ${activePageIndex}`;
      descStr = lang === "zh"
        ? `${descStr} 当前为第 ${activePageIndex} 页分页内容。`
        : `${descStr} This is paginated page ${activePageIndex}.`;
    }

    // Guides category axis TDK: /guides/<category>/ and
    // /guides/<category>/<topic>/.
    //
    // These pages are the only guides routes that resolve their TDK from
    // src/lib/guidesCompositePage.ts, and the prerender uses that same module,
    // so both renderers agree by construction. Without this branch a CLIENT-SIDE
    // click into the axis published the /guides section title ("Bikes, Strollers
    // & Scooters Guides") over a page whose visible <h1> said "Baby Stroller
    // Beginner Guides" — measured on the live site after the 2026-11-24 deploy.
    // A refresh fixed it because hydration took the channel early-return path and
    // kept the prerendered head, so the same URL answered differently depending
    // on how the reader arrived.
    //
    // Ordering matters: this must come AFTER the own-page early return above and
    // BEFORE the reviews overrides, and it must not touch anything when an
    // article is open — activeGuidesArticleId set means the URL is
    // /guides/<topic>/<slug> on the topic axis, which has its own TDK on the
    // article-detail path.
    if (seoKey === "guides" && activeGuidesProductCategory && !activeGuidesArticleId) {
      if (isGuideCategoryId(activeGuidesProductCategory)) {
        if (isGuideTopicId(activeGuidesCategory)) {
          const compositeCopy = buildGuidesCompositeCopy(activeGuidesProductCategory, activeGuidesCategory, lang);
          titleStr = compositeCopy.fullTitle;
          descStr = compositeCopy.description;
        } else if (activeGuidesCategory === "all") {
          const categoryCopy = buildGuidesCategoryCopy(activeGuidesProductCategory, lang);
          titleStr = categoryCopy.fullTitle;
          descStr = categoryCopy.description;
        }
      }
    }

    const isReviewsIndexPath = /^\/reviews(?:\/page\/\d+)?\/?$/.test(currentPath);
    const isReviewDetailPath = /^\/reviews\/(?:single|compare|value|ranking|safety)\/[^/]+\/?$/.test(currentPath);

    if (seoKey === "reviews" && activeReviewType !== "all" && !isReviewsIndexPath) {
      const selectedReview = reviewNavOptions.find((item) => item.id === activeReviewType)?.label || activeReviewType;
      titleStr = lang === "zh"
        ? `${selectedReview} 专题评测 | ${SITE_BRAND} Reviews`
        : `${selectedReview} Review Reports | ${SITE_BRAND} Reviews`;
      descStr = lang === "zh"
        ? `查看 ${selectedReview} 相关分析数据，覆盖安全、结构稳定与真实场景表现等关键评测维度。`
        : `Explore ${selectedReview} reviews spanning safety, structural stability, and real-world usability benchmarks.`;
      keywordsArr = Array.from(new Set([...keywordsArr, selectedReview, ...getReviewSeoKeywords(activeReviewType, lang)]));
    }

    if (seoKey === "reviews" && isReviewDetailPath) {
      // Review detail pages share one template across all product families,
      // so publish ONLY the family-neutral set — same constant the prerender
      // writes via resolveRouteKeywords. Replace (not append) the reviews-hub
      // / review-type terms added above: those are stroller/dirt-bike words
      // that mislabelled bike/scooter/car-seat details (found 2026-12-14).
      keywordsArr = [...REVIEW_DETAIL_KEYWORDS[lang]];

      // Review detail view: override the section TDK with the evaluation's own
      // title/verdict so hydration does not overwrite the prerendered detail
      // <title>/description with the reviews-hub values. Match by id OR slug
      // (same chain as the sitemap/prerender: en -> zh -> slug -> title).
      const reviewSegment = currentPath.split("/").filter(Boolean)[2] || "";
      if (reviewSegment) {
        const matchedEvaluation = (evaluationsData as any[]).find((evaluation) => {
          if (String(evaluation?.status || "published") !== "published") return false;
          if (String(evaluation?.id) === reviewSegment) return true;
          return evaluationSlug(evaluation) === reviewSegment;
        });
        if (matchedEvaluation) {
          const evalTitle = pickEvaluationSeoText(matchedEvaluation, "title");
          const evalVerdict = pickEvaluationSeoText(matchedEvaluation, "verdict");
          if (evalTitle) {
            titleStr = lang === "zh" ? `${evalTitle} | ${SITE_BRAND}` : `${evalTitle} | ${SITE_BRAND} Reviews`;
            descStr = evalVerdict || descStr;
          }
        }
      }
    }

   // keywordsArr = applyPageKeywordOverride(seoKey, keywordsArr, lang, activeProductCategory);

    const finalSEO = normalizeSeoConfig({ title: titleStr, description: descStr, keywords: keywordsArr });
    titleStr = finalSEO.title;
    descStr = finalSEO.description;
    keywordsArr = finalSEO.keywords;

    // 3. Set values
    const resolvePaginationTotalPages = (): number | null => {
      if (seoKey === "products") {
        const routeProducts = activeProductCategory === "all"
          ? productsData
          : productsData.filter((product) => {
              const categoryId = String((product as any)?.categoryId || product?.category || "").trim().toLowerCase();
              return normalizeProductRouteCategory(categoryId) === activeProductCategory;
            });
        return Math.max(1, Math.ceil(routeProducts.length / 9));
      }

      if (seoKey === "news") {
        return newsPaginationTotalPages;
      }

      if (seoKey === "guides") {
        return guidesPaginationTotalPages;
      }

      return null;
    };

    // Publish through the exact pipeline the prerender uses for this same URL
    // (claim scrub + shared description builder, see src/lib/cmsSectionSeo.ts)
    // so hydration can never overwrite the static <title>/description with a
    // different value. scripts/check-spa-titles.ts proves the two agree.
    titleStr = publishSectionTitle(titleStr);
    descStr = publishSectionDescription(descStr, { seoKey, lang });

    document.title = titleStr;
    updateMetaTag("description", descStr);
    updateMetaTag("keywords", keywordsArr.join(", "));
    // Category pages canonicalize onto the prerendered slug-form URL
    // (/products/<slug>/) so id-form and alias variants share one canonical
    // with the static HTML and the sitemap. Every other route self-canonicalizes
    // via the shared resolver (see src/lib/canonicalPath.ts) — applying the
    // section pageSlug to deeper routes is what Search Console reported as
    // "Alternate page with proper canonical tag" on 2026-10-19.
    const canonicalPath =
      (seoKey === "products" ? productCategoryCanonicalPath(activeProductCategory) : undefined) ??
      // Guides category axis keeps its trailing slash: the pages ship as
      // directory indexes and Pages 308s the bare form onto the slash form, so
      // normalizing it away would point the canonical at a redirect.
      guidesCategoryCanonicalPath(currentPath) ??
      buildCanonicalPathFromPageConfig(pageConfig, currentPath, activePageIndex);
    // <html lang> follows the resolved route, not the SPA shell's static
    // default. The prerender now emits lang="zh" for /zh routes, but a
    // client-side jump from an English page into a Chinese one leaves the
    // document element claiming English — screen readers then pick an English
    // voice for Chinese prose, and translation prompts misfire.
    const documentLang = canonicalPath === "/zh" || canonicalPath.startsWith("/zh/") ? "zh" : "en";
    if (document.documentElement.lang !== documentLang) {
      document.documentElement.lang = documentLang;
    }

    const totalPages = resolvePaginationTotalPages();
    const isOutOfRangePagination = totalPages !== null && activePageIndex > totalPages;
    const noIndex =
      shouldNoIndexCurrentPath(canonicalPath, window.location.search, window.location.hostname) ||
      isOutOfRangePagination ||
      pageConfig?.indexingPolicy === "noindex";
    // Thin composite guides pages are noindex by design (below the article
    // threshold), and the prerender marks them noindex,follow. The section
    // indexability rules above know nothing about the composite threshold, so
    // without this the hydrated SPA would publish index,follow over a document
    // the static HTML told Google to drop — the exact two-answers-one-URL shape
    // check:hydration exists to catch. Keys off the same two segments the route
    // parser uses, and only when an article is not open.
    const isThinCompositeRoute =
      seoKey === "guides" &&
      Boolean(activeGuidesProductCategory) &&
      activeGuidesCategory !== "all" &&
      !activeGuidesArticleId &&
      // Mirror COMPOSITE_INDEX_THRESHOLD without re-deriving the counts here:
      // the prerender already decided, and it wrote the answer into the
      // delivered document. Re-read it rather than duplicating the rule.
      //
      // Only trustworthy while we are still on the route that document was
      // built for. After a client-side navigation the captured value describes
      // the PREVIOUS page, so it is ignored — see DELIVERED_HEAD.
      //
      // Ignoring it fails OPEN (index,follow), which is the right direction.
      // There is no build-time answer available in the browser once we have
      // navigated: the card count lives in the CMS fetch that GuidesSection
      // owns, and feeding it back through a callback would make the value
      // depend on network timing — the exact class of bug that made
      // check:hydration pass one run and fail the next. A crawler never sees
      // this state anyway: it fetches /guides/<cat>/<topic>/ directly, gets the
      // prerendered noindex,follow, and the early return above keeps it. Only a
      // clicking reader ever renders the fail-open value, and they are not the
      // one being indexed. Same philosophy as DELIVERED_PRODUCT_DETAIL: never
      // downgrade a page you cannot prove is thin.
      DELIVERED_HEAD.routePath !== "" &&
      normalizePathname(currentPath) === DELIVERED_HEAD.routePath &&
      DELIVERED_HEAD.robots.startsWith("noindex");
    updateMetaTag(
      "robots",
      isThinCompositeRoute
        ? "noindex,follow"
        : noIndex
          ? "noindex,follow,max-image-preview:large"
          : defaultRobotsIndex,
    );

    const canonicalOrigin =
      resolveSiteOrigin(cmsSettings);
    const canonicalUrl = `${canonicalOrigin}${canonicalPath}`;
    updateCanonicalLink(canonicalUrl);
    updateMetaProperty("og:url", canonicalUrl);
    updateMetaProperty("og:type", "website");
    updateSocialMeta(titleStr, descStr, DEFAULT_OG_IMAGE_PATH);

    const orgSchema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_BRAND,
      url: `${window.location.origin}/`,
      logo: `${window.location.origin}/favicon-512x512.png`,
      sameAs: [
        "https://x.com/bbtreviews",
      ],
    };

    const websiteSchema = buildWebsiteSchema(canonicalOrigin, descStr);
    const aboutSchema = seoKey === "about"
      ? {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: titleStr,
          url: canonicalUrl,
          description: descStr,
          inLanguage: lang,
          author: {
            "@type": "Organization",
            name: `${SITE_BRAND} Editorial Team`,
          },
          datePublished: "2026-08-15",
          dateModified: "2026-08-15",
          publisher: {
            "@type": "Organization",
            name: SITE_BRAND,
            url: `${window.location.origin}/`,
          },
        }
      : null;

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: canonicalPath === "/"
        ? [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: `${window.location.origin}/`,
            },
          ]
        : [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: `${window.location.origin}/`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: titleStr,
              item: canonicalUrl,
            },
          ],
    };

    const itemListItems = (() => {
      const getPagedSlice = <T,>(items: T[], pageSize: number) => {
        const page = Math.max(1, activePageIndex);
        const start = (page - 1) * pageSize;
        return items.slice(start, start + pageSize);
      };

      if (seoKey === "guides") {
        return getPagedSlice(guideArticles, 8).map((article, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: translateGuideArticle(article, lang).title,
          url: canonicalUrl,
        }));
      }
      if (seoKey === "news") {
        return getPagedSlice(newsArticles, 8).map((article, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: translateNewsArticle(article, lang).title,
          url: canonicalUrl,
        }));
      }
      if (seoKey === "products") {
        return getPagedSlice(productsData as Product[], 9).map((product: Product, index) => {
          const detailCategory = resolveProductCategoryId(product) || "all";
          return {
            "@type": "ListItem",
            position: index + 1,
            name: translateProduct(product, lang).name,
            // productDetailPath maps secondary ids (playard, kids_pull_along_wagons, …)
            // to their physical kebab directory; the raw id would emit
            // /products/playard/<id>, which the prerender never wrote.
            url: `${canonicalOrigin}${productDetailPath(detailCategory, product.id)}`,
          };
        });
      }
      return [] as Array<Record<string, unknown>>;
    })();

    const isCollectionSeoKey = ["guides", "news", "products"].includes(seoKey);
    const collectionSchema = isCollectionSeoKey
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: titleStr,
          numberOfItems: itemListItems.length,
          url: canonicalUrl,
          itemListElement: itemListItems,
        }
      : null;

    const webPageSchema = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: titleStr,
      url: canonicalUrl,
      description: descStr,
      inLanguage: lang,
    };

    // Built from the same pairs AboutSection renders visibly (src/lib/pageFaq.ts).
    // This was a fourth hand-written copy of the /about questions, phrased
    // slightly differently from the module ("Why include dates…" vs the same
    // question worded for the page). AboutSection already reads the module, so
    // the schema and the visible list could disagree without anything failing.
    const aboutFaqSchema = seoKey === "about"
      ? faqPageSchema(lang === "zh" ? ABOUT_FAQS_ZH : ABOUT_FAQS)
      : null;

    // Hub FAQ (P1 SEO): category-hub routes mirror the prerendered hub's
    // FAQPage schema so the hydrated DOM never drops it.
    const hubFaqSchema = seoKey === "products" && activeProductCategory !== "all"
      ? (() => {
          const hub = getHubContent(productCategoryUrlSlug(activeProductCategory), lang);
          return hub.faqs.length >= FAQ_MIN_QUESTIONS ? faqPageSchema(hub.faqs) : null;
        })()
      : null;

    // One node per @type on every page type: dropPrerenderedDuplicates keeps
    // the trail a category hub ships in its static HTML (Home > Products >
    // label) and skips the title-keyed one this effect would otherwise add,
    // while section indexes without a static trail still get one.
    injectJsonLd([
      orgSchema,
      websiteSchema,
      webPageSchema,
      ...(aboutSchema ? [aboutSchema] : []),
      ...(aboutFaqSchema ? [aboutFaqSchema] : []),
      ...(hubFaqSchema ? [hubFaqSchema] : []),
      breadcrumbSchema,
      ...(collectionSchema ? [collectionSchema] : []),
    ]);

  }, [activeTab, lang, cmsSettings, selectedProduct, activeProductCategory, activeReviewType, activePageIndex, productNavOptions, reviewNavOptions, productsData, evaluationsData, currentPath, newsPaginationTotalPages, guidesPaginationTotalPages, newsArticleSeoMeta, guidesArticleSeoMeta, isRouteNotFound]);

  const handleSelectProduct = (product: Product | null) => {
    if (product) {
      productDetailReturnViewRef.current = {
        path: `${window.location.pathname}${window.location.search}${window.location.hash}`,
        scrollY: window.scrollY,
      };
      setPreviousTab(activeTab);
      setSelectedProduct(product);

      const targetCategory = resolveProductCategoryId(product) || "all";
      navigateToPath(productDetailPath(targetCategory, product.id));
      
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Update browsing records automatically
      setViewHistory(prev => {
        const filtered = prev.filter(p => p.id !== product.id);
        return [product, ...filtered].slice(0, 12); // Keep last 12 items for memory safety
      });
    } else {
      setSelectedProduct(null);
      const detailReturnSnapshot = productDetailReturnViewRef.current;
      if (detailReturnSnapshot) {
        productDetailReturnViewRef.current = null;
        navigateToPath(detailReturnSnapshot.path, { preserveScroll: true });
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            window.scrollTo({ top: detailReturnSnapshot.scrollY, behavior: "auto" });
          });
        });
        return;
      }
      if (previousTab === "products" || previousTab === "home") {
        navigateToPath(activeProductCategory === "all" ? "/products" :           productCategoryPath(activeProductCategory));
      } else {
        const tabPathMap: Record<string, string> = {
          home: "/",
          products: "/products",
          reviews: "/reviews",
          guides: "/guides",
          news: "/news",
          about: "/about",
          auth: "/auth",
        };
        navigateToPath(tabPathMap[previousTab] || "/");
      }
    }
  };

  const handleAxisLabelClick = (key: string) => {
    if (!key) return;
    setActiveStandardDimension(key);
    setTimeout(() => {
      const element = document.getElementById(`std-accordion-${key}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
  };

  // 5. Drawer AI consultation controls
  const [showAiDrawer, setShowAiDrawer] = useState<boolean>(false);
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState<string>("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [expertNotice, setExpertNotice] = useState<string>("");
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Scroll to Top state
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);
  const [showWeightCalc, setShowWeightCalc] = useState<boolean>(false);
  // Match wizard opened from the "Find Matching Rides" button in the
  // safety weight calculator — presented as an anchored panel right
  // below the button (above the navi header) instead of a modal.
  const [calcWizardOpen, setCalcWizardOpen] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > window.innerHeight);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Update suggestions based on search term
  useEffect(() => {
    if (globalSearchTerm.trim().length > 0) {
      const term = globalSearchTerm.toLowerCase();
      const filtered = productsData.filter(p => 
        p.name.toLowerCase().includes(term) ||
        p.brand.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term)
      ).slice(0, 5);
      setSuggestions(filtered);
      setHighlightedIndex(-1);
    } else {
      setSuggestions([]);
      setHighlightedIndex(-1);
    }
  }, [globalSearchTerm]);

  // Handle suggestion click
  const handleSuggestionClick = (product: Product) => {
    setGlobalSearchTerm(product.name);
    setSuggestions([]);
    setIsSearchFocused(false);
    handleSelectProduct(product);
  };

  // Initialize consultation chat with standard introduction
  useEffect(() => {
    if (lang === "zh") {
      setChatMessages([
        {
          id: "wel_1",
          role: "assistant",
          content: `您好呀！我是您的专属育儿选车顾问。😊

我正在查看宝宝的小档案：
- **宝宝年龄**：${childProfile.age} 岁
- **宝宝身高**：${formatHeight(childProfile.height, countryCode)}
- **腿长/跨高**：${childProfile.inseam ? formatHeight(childProfile.inseam, countryCode) : "还没测？没关系~"}
- **宝宝体重**：${formatWeight(childProfile.weight, countryCode)}

作为家长的贴心帮手，我特别给您两个建议：
1. **轻便最重要**：车重最好控制在 **${formatWeight(childProfile.weight * 0.3, countryCode)}** 以內。这样宝宝摔倒容易自立，推行也不费劲。
2. **刹车要好捏**：3岁以上的孩子手劲小，我会帮您盯着那些“短间距刹把”的车，让宝宝更有掌控感。

您是想了解 Woom、迪卡侬还是闪电的对比，还是想让我直接推荐最适合现在的车型？`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    } else {
      setChatMessages([
        {
          id: "wel_1",
          role: "assistant",
          content: `Hi there! I'm your friendly kids' bike expert. 😊

I'm looking at your little one's profile:
- **Age**: ${childProfile.age} years
- **Height**: ${formatHeight(childProfile.height, countryCode)}
- **Inseam**: ${childProfile.inseam ? formatHeight(childProfile.inseam, countryCode) : "Not measured yet"}
- **Weight**: ${formatWeight(childProfile.weight, countryCode)}

Here are my top "parent-to-parent" tips:
1. **Lightweight is Best**: Aim for a bike under **${formatWeight(childProfile.weight * 0.3, countryCode)}**. It's much safer and easier for them to handle.
2. **Small Hands, Easy Brakes**: I'll help you find bikes with "short-reach" levers so your child can stop safely and confidently.

Would you like to compare brands like Woom, Specialized, or Decathlon, or should I just show you the best fits?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    }
  }, [childProfile.age, childProfile.height, childProfile.inseam, childProfile.weight, lang, countryCode]);

  // Auto scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Call API for backend consultation
  const triggerAiResponse = async (messagesHistory: any[]) => {
    setIsAiLoading(true);
    setExpertNotice("");
    try {
      const cleanedMessagesForApi = messagesHistory.map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: cleanedMessagesForApi,
          childProfile: childProfile,
          lang: lang
        })
      });

      if (!res.ok) {
        throw new Error(lang === "en" ? "Model response failed. Service unavailable." : "模型响应失败，服务暂时不可用。");
      }

      const data = await res.json();
      setChatMessages(prev => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          role: "assistant",
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    } catch (err: any) {
      console.error(err);
      if (lang === "en") {
        setExpertNotice("Failed to reach the analysis service. Activating offline fallback.");
        const safeLimit = (childProfile.weight * 0.3).toFixed(1);
        setChatMessages(prev => [
          ...prev,
          {
            id: `ai_fallback_${Date.now()}`,
            role: "assistant",
            content: `⚠️ [Local Backup Engaged] Connection offline. Offline fallback active:

**Custom safety guidelines for your child:**
*   **Max Dead Weight**: Vehicle must be strictly limited under **${safeLimit} kg**! Do not purchase heavy carbon steel frames.
*   **Short Reach Lever**: Choose dual hand V-brakes or discs with reaches of approx. **48mm**, instead of Coaster rear-pedal hub brakes brakes.
*   **Pneumatic Tires**: Pressure dampening on air-elastic tires is 80% more efficient than solid PVC/EVA foam tires. Protects the delicate spine & inner vestibular nerves of young toddlers.

*Cloud AI endpoint is currently disabled. Core recommendations remain available in local fallback mode.*`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
        ]);
      } else {
        setExpertNotice("未能连上数据服务，正在使用本地规格数据。");
        const safeLimit = (childProfile.weight * 0.3).toFixed(1);
        setChatMessages(prev => [
          ...prev,
          {
            id: `ai_fallback_${Date.now()}`,
            role: "assistant",
            content: `⚠️【检测到本地安全备份】连线受阻，${SITE_BRAND} 启动脱机算力为您解答：

**结合宝宝特征的专属规约：**
*   **极限配重**：车辆必须限制在 **${safeLimit} kg** 以内，请勿网购过重的大铁架车。
*   **短距刹把**：选择手刹连杆在 **40mm 左右**的手拉V刹，而非Coaster脚倒刹。
*   **气橡胶胎**：橡胶轮胎因富弹性，泄压缓冲比PVC发泡胎好80%以上，更利于支撑小屁股并降低前庭震荡。

*当前已关闭 Google AI 接口，系统继续提供本地安全建议兜底能力。*`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
        ]);
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isAiLoading) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: "user",
      content: userInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    setUserInput("");

    await triggerAiResponse(updatedMessages);
  };

  const clearSavedBookmarks = async () => {
    const currentUser = getCurrentFirebaseUser();
    if (currentUser) {
      try {
        for (const item of savedProducts) {
          await removeBookmarkFromFirestore(currentUser.uid, item.id);
        }
      } catch (error) {
        console.error("清除云端收藏夹失败:", error);
      }
    }
    setSavedProducts([]);
  };

  const persistCookieConsent = (choice: CookieConsentChoice, preferences?: { analytics: boolean; functional: boolean }) => {
    safeStorageSet(COOKIE_CONSENT_KEY, choice);
    safeStorageSet(
      COOKIE_PREFERENCES_KEY,
      JSON.stringify({
        essential: true,
        analytics: preferences?.analytics ?? (choice === "all"),
        functional: preferences?.functional ?? (choice !== "essential"),
        consentChoice: choice,
        updatedAt: new Date().toISOString(),
      }),
    );
    setShowCookieConsent(false);
    // The decision reaches the tag straight away: granted means the rest of
    // this visit is measured in full, denied means it stays a cookieless
    // ping. If the tag is not on the page yet - no id yet, or the CMS
    // settings have not landed - the SEO effect above loads it with the
    // stored decision as soon as they arrive.
    updateGoogleConsentMode(
      consentSignalsFor({ analytics: preferences?.analytics ?? (choice === "all") }),
    );
  };

  return (
    <>
    {/* The cookie banner is a SIBLING of #decision_core, not a child.
        As a child it entered the page's content column; on the zh hubs its
        hydrated paragraph (25,112 px^2) was bigger than the static cover's
        first-paint candidate, so Chrome promoted it to LCP at hydration
        (audit 2027-01-02 H1). The fragment keeps #decision_core exactly as
        it was for every selector, while the fixed banner lives outside it. */}
    <div id="decision_core" className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900 font-sans selection:bg-orange-200 selection:text-slate-900 flex flex-col justify-between">
      
      {/* 2026 Consumer Safe Notice banner */}
      <div id="alert_banner" className="bg-orange-500 text-white shadow-sm">
        <button
          onClick={() => setShowWeightCalc((v) => !v)}
          className="w-full px-4 py-2 text-center text-[12px] font-bold tracking-normal flex items-center justify-center gap-2 cursor-pointer hover:bg-orange-600 transition-colors"
          aria-expanded={showWeightCalc}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{lang === "zh" ? "宝宝安全红线：车重请务必控制在体重的 30% 以内哦！" : "Safety Tip: Keep bike weight under 30% of your child's body weight!"}</span>
          <span className="text-[10px] font-black uppercase tracking-widest opacity-80">
            {showWeightCalc ? (lang === "zh" ? "收起 ▲" : "Hide ▲") : lang === "zh" ? "算一算 ▼" : "Calculate ▼"}
          </span>
        </button>
        {showWeightCalc && (
          <SafetyWeightCalculator
            lang={lang}
            onOpenWizard={() => {
              navigateToTab("home");
              setCalcWizardOpen(true);
            }}
          />
        )}
        {/* Anchored match wizard: renders directly below the "Find Matching
            Rides" button and above the sticky navi header. In-flow on all
            breakpoints, so mobile simply scrolls — no centered overlay. */}
        {showWeightCalc && calcWizardOpen && (
          <MatchingWizard
            variant="anchor"
            isOpen
            onClose={() => setCalcWizardOpen(false)}
            productsData={productsData}
            onSelectProduct={(p) => {
              setCalcWizardOpen(false);
              setShowWeightCalc(false);
              handleSelectProduct(p);
            }}
            lang={lang}
            currencyData={currencyData}
          />
        )}
      </div>

      {/* Main sticky navigation header bar (B2C Refined) */}
      <header id="core_header" className="border-b border-slate-200 bg-white/95 backdrop-blur-xl sticky top-0 z-30 shadow-sm">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row justify-between items-center gap-4">
          
          <div className="flex w-full md:w-auto items-center justify-between">
            {/* Brand Logo and custom version stamp */}
            <LogoTag
              className="flex items-center gap-3 cursor-pointer select-none shrink-0"
              {...(STATIC_DOCUMENT ? { href: "/" } : { onClick: openHomeFromTopNav })}
            >
              <div className="bg-orange-500 p-2 sm:p-2.5 rounded-2xl shadow-lg shadow-orange-500/20">
                <Baby className="w-4 h-4 sm:w-5 sm:h-5 text-white stroke-[2.5]" />
              </div>
              <div className="text-left">
                <div className="text-lg sm:text-xl font-display font-black tracking-tight text-slate-900 flex items-center gap-2">
                  {isBBT ? (t as any).bbtBrandTitle : t.brandTitle}
                </div>
                <p className="hidden sm:block text-[11px] text-slate-500 font-medium tracking-normal">
                  {isBBT ? (t as any).bbtSubTitle : t.subTitle}
                </p>
              </div>
            </LogoTag>

            {/* Mobile Actions */}
            <div className="flex md:hidden items-center gap-2 shrink-0">
              {STATIC_DOCUMENT ? (
                <>
                  <a
                    href={STATIC_LANG_HREF}
                    className="flex items-center gap-1 px-2.5 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-600 font-bold border border-slate-200 active:scale-95 transition-all text-xs"
                    title={lang === "zh" ? "Switch to English" : "切换至中文"}
                    aria-label={lang === "zh" ? "Switch to English" : "切换至中文"}
                  >
                    <Globe className="w-4 h-4" aria-hidden="true" />
                    <span>{lang === "zh" ? "EN" : "中文"}</span>
                  </a>
                  <a
                    href="/auth"
                    rel="nofollow"
                    className="flex items-center gap-1 px-2.5 py-2 rounded-xl text-slate-500 border border-slate-200 hover:text-slate-900 bg-white font-bold transition-all text-xs"
                    title={lang === "zh" ? "登录" : "Sign In"}
                    aria-label={lang === "zh" ? "登录" : "Sign In"}
                  >
                    <Award className="w-4 h-4" aria-hidden="true" />
                    <span>{lang === "zh" ? "登录" : "Sign In"}</span>
                  </a>
                </>
              ) : (
                <>

              <button 
                onClick={toggleLang} 
                className="p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-600 font-bold border border-slate-200 active:scale-95 transition-all flex items-center justify-center w-10 h-10"
                title={lang === "zh" ? "Switch to English" : "切换至中文"}
                aria-label={lang === "zh" ? "Switch to English" : "切换至中文"}
              >
                <Globe className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                onClick={() => navigateToTab("auth")}
                className={`p-2 rounded-xl transition-all border w-10 h-10 flex items-center justify-center ${
                  activeTab === "auth" 
                    ? "bg-orange-500 text-white border-orange-400" 
                    : userEmail 
                      ? "text-emerald-600 border-emerald-100 bg-emerald-50"
                      : "text-slate-500 border-slate-200 hover:text-slate-900 bg-white"
                }`}
                title={userEmail ? (lang === "zh" ? "我的收藏" : "My Space") : (lang === "zh" ? "登录" : "Sign In")}
                aria-label={userEmail ? (lang === "zh" ? "我的收藏" : "My Space") : (lang === "zh" ? "登录" : "Sign In")}
              >
                <Award className="w-5 h-5" />
              </button>
            
                </>
              )}
            </div>
          </div>

          {/* Navigation Tabs & Desktop Actions */}
          <div className="flex items-center gap-4 lg:gap-6 w-full md:w-auto overflow-x-auto md:overflow-visible no-scrollbar pb-1 md:pb-0 justify-start md:justify-end relative">
            <div className="relative w-full md:w-auto">
              <nav className="flex items-center bg-slate-100 p-1 rounded-2xl gap-1 text-xs shrink-0 whitespace-nowrap overflow-x-auto md:overflow-visible mx-auto md:mx-0">
                {STATIC_DOCUMENT ? (
                  <StaticHeaderNav lang={lang} />
                ) : (
                <>
                <button
                  onClick={() => {
                    openHomeFromTopNav();
                  }}
                  className={`px-3 py-2 rounded-xl font-bold transition-all ${
                    activeTab === "home" ? "bg-white text-orange-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <span>{t.navHome}</span>
                </button>


                <div
                  className="relative group"
                  onMouseLeave={handleProductsMouseLeave}
                >
                  <button
                    onMouseDown={handleProductsMouseDown}
                    onMouseUp={handleProductsMouseUp}
                    onClick={handleProductsClick}
                    onDoubleClick={handleProductsDoubleClick}
                    aria-expanded={productsMenuOpen}
                    aria-controls="products_dropdown_menu"
                    className={`px-3 py-2 rounded-xl font-bold transition-all flex items-center gap-1 ${
                      activeTab === "products" || activeTab === "product_detail" ? "bg-white text-orange-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    <span>{t.navProducts}</span>
                    <span className="text-[10px] text-slate-400">▾</span>
                  </button>
                  {productsMenuOpen && (
                    <div 
                      id="products_dropdown_menu" 
                      className="fixed inset-x-4 top-20 md:absolute md:top-full md:left-0 md:inset-x-auto md:w-[380px] mt-3 bg-white/98 backdrop-blur-2xl border border-slate-200/80 rounded-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.15)] ring-1 ring-slate-900/5 p-6 z-[99] animate-in fade-in slide-in-from-top-3 duration-300 ease-out zoom-in-95 text-slate-800 max-h-[75vh] overflow-y-auto md:max-h-none md:overflow-visible no-scrollbar"
                    >
                      {/* Decorative atmospheric top pointer arrow */}
                      <div className="hidden md:block absolute -top-1.5 left-10 w-3 h-3 bg-white border-t border-l border-slate-200/80 rotate-45"></div>

                      <div className="space-y-5 relative">
                        {/* 二级菜单: All Products */}
                        <div className="group/sub">
                          <button
                            onClick={() => {
                              openProductsCenterFromTopNav({ scrollToExpertPicks: true });
                            }}
                            className="w-full text-left py-3.5 px-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl font-extrabold text-xs shadow-md shadow-orange-500/20 hover:shadow-lg hover:shadow-orange-500/35 transition-all flex items-center justify-between group/total"
                          >
                            <span className="flex items-center gap-3">
                              <span className="text-base bg-white/20 w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-sm shadow-inner">📂</span> 
                              <div className="flex flex-col text-left">
                                <span className="font-extrabold text-[12px] text-white">{lang === "en" ? "Explore All Products" : "全系列儿童产品中心"}</span>
                                <span className="text-[10px] text-orange-100/90 font-normal mt-0.5">{lang === "en" ? "Review center & smart category filtering" : "汇聚婴儿推车、平衡车与安全座椅综合评测"}</span>
                              </div>
                            </span>
                            <span className="text-sm transition-transform group-hover/total:translate-x-1.5">➔</span>
                          </button>

                          {/* 三级菜单: Categories List */}
                          <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                            <span className="text-[12px] font-black text-slate-400 block uppercase tracking-wider pl-1 font-display">
                              {lang === "en" ? "🏆 Premium Categories" : "🏆 品类总览"}
                            </span>
                            
                            <div className="flex flex-col gap-1 pr-1">
                              {productsMegaMenuCategories.map((cat) => (
                                <button
                                  key={cat.id}
                                  onClick={() => {
                                    handlePrimaryTabClick("products");
                                    if (activeTab === "products" && activeProductCategory === cat.id) {
                                      const element = document.getElementById("expert-picks-anchor");
                                      if (element) {
                                        element.scrollIntoView({ behavior: "smooth", block: "start" });
                                      }
                                    } else {
                                      localStorage.setItem("scrollToExpertPicks", "true");
                                    }
                                    navigateToPath(productCategoryPath(cat.id));
                                    closeProductsMenuInstantly();
                                  }}
                                  className="w-full text-left py-2 px-2.5 rounded-xl hover:bg-slate-50 transition-all flex items-center justify-between group/cat border border-transparent hover:border-slate-100/70 hover:shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
                                >
                                  <div className="flex flex-col text-left">
                                    <span className="text-slate-800 font-extrabold text-[11px] group-hover/cat:text-orange-500 transition-colors">
                                      {lang === "en" ? cat.labelEn : cat.labelZh}
                                    </span>
                                    <span className="text-slate-400 text-[9px] font-medium mt-0.5 leading-tight">
                                      {lang === "en" ? cat.descEn : cat.descZh}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-300 group-hover/cat:text-orange-500 group-hover/cat:translate-x-0.5 transition-all">➔</span>
                                </button>
                              ))}
                            </div>
                          </div>

                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => {
                    handlePrimaryTabClick("reviews");
                    navigateToPath("/reviews");
                  }}
                  className={`px-3 py-2 rounded-xl font-bold transition-all ${
                    activeTab === "reviews" ? "bg-white text-orange-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <span>{t.navEvaluations}</span>
                </button>

                <button
                  onClick={() => {
                    handlePrimaryTabClick("guides");
                    // The tab handler already navigates; repeating the same
                    // localised path is a no-op (navigateToPath skips an
                    // unchanged pathname) but keeps the header's intent
                    // explicit. /zh/guides is the Chinese edition.
                    navigateToPath(langPath("/guides"));
                  }}
                  className={`px-3 py-2 rounded-xl font-bold transition-all ${
                    activeTab === "guides" ? "bg-white text-orange-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <span>{t.navGuides}</span>
                </button>


                <button
                  onClick={() => {
                    handlePrimaryTabClick("news");
                    // /news is the canonical, prerendered index. The old
                    // /news/page/1 was never a route: a hard load answered a
                    // genuine 404 (noindex,nofollow), so it only survived
                    // because an effect below replaceState'd it to /news.
                    // Push the real URL directly — no dead stop in history.
                    // On /zh pages langPath() keeps the Chinese /zh/news hub.
                    navigateToPath(langPath("/news"));
                  }}
                  className={`px-3 py-2 rounded-xl font-bold transition-all ${
                    activeTab === "news" ? "bg-white text-orange-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <span>{t.navNews}</span>
                </button>


                <button
                  onClick={() => handlePrimaryTabClick("about")}
                  className={`px-3 py-2 rounded-xl font-bold transition-all ${
                    activeTab === "about" ? "bg-white text-orange-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {t.navAbout}
                </button>

                {isAdmin && (
                  <button
                    onClick={() => handlePrimaryTabClick("admin")}
                    title={lang === "zh" ? "进入管理后台" : "Open admin"}
                    className={`px-3 py-2 rounded-xl font-bold transition-all ${
                      activeTab === "admin"
                        ? "bg-white text-orange-700 shadow-sm"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {lang === "zh" ? "管理后台" : "Admin"}
                  </button>
                )}
                </>
                )}
              </nav>
            </div>

            {/* Header Search & Auth & Lang (Desktop) */}
            <div className="hidden md:flex items-center gap-3 shrink-0">
              {STATIC_DOCUMENT ? (
                <>
                  <a
                    href={STATIC_LANG_HREF}
                    className="flex items-center gap-1 px-3 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-600 font-bold border border-slate-200 active:scale-95 transition-all text-xs"
                    title={lang === "zh" ? "Switch to English" : "切换至中文"}
                    aria-label={lang === "zh" ? "Switch to English" : "切换至中文"}
                  >
                    <Globe className="w-4 h-4" aria-hidden="true" />
                    <span>{lang === "zh" ? "EN" : "中文"}</span>
                  </a>
                  <a
                    href="/auth"
                    rel="nofollow"
                    className="flex items-center gap-1 px-3 py-2 rounded-xl text-slate-500 border border-slate-200 hover:text-slate-900 bg-white font-bold transition-all text-xs"
                    title={lang === "zh" ? "登录" : "Sign In"}
                    aria-label={lang === "zh" ? "登录" : "Sign In"}
                  >
                    <Award className="w-4 h-4" aria-hidden="true" />
                    <span>{lang === "zh" ? "登录" : "Sign In"}</span>
                  </a>
                </>
              ) : (
                <>

              <div className="relative group hidden md:block">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors z-10 pointer-events-none ${isSearchFocused ? "text-orange-500" : "text-slate-400"}`} />
                <input 
                  type="text" 
                  aria-label={lang === "zh" ? "搜索产品、评测与指南" : "Search products, reviews and guides"}
                  value={globalSearchTerm}
                  onChange={(e) => setGlobalSearchTerm(e.target.value)}
                  placeholder={isSearchFocused ? (lang === "zh" ? "搜索" : "Search") : ""}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                  className={`pl-10 pr-0 py-2 bg-slate-100 border-transparent transition-all duration-500 ease-out focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 rounded-xl text-xs font-medium outline-none cursor-pointer focus:cursor-text focus:pr-4 ${isSearchFocused ? "w-64" : "w-10"}`}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      setHighlightedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
                    } else if (e.key === "ArrowUp") {
                      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : -1));
                    } else if (e.key === "Enter") {
                      if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
                        handleSuggestionClick(suggestions[highlightedIndex]);
                      } else {
                          navigateToTab("products");
                        setIsSearchFocused(false);
                      }
                    } else if (e.key === "Escape") {
                      setIsSearchFocused(false);
                    }
                  }}
                />
                
                {/* Autocomplete Dropdown */}
                {isSearchFocused && suggestions.length > 0 && (
                  <div className="absolute top-full mt-2 left-0 w-64 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    {suggestions.map((p, idx) => (
                      <button
                        key={p.id}
                        onClick={() => handleSuggestionClick(p)}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        className={`w-full px-4 py-3 text-left flex items-center gap-3 transition-colors border-b border-slate-50 last:border-0 ${highlightedIndex === idx ? "bg-orange-50" : "hover:bg-slate-50"}`}
                      >
                        <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center shrink-0">
                          <SmartImage
                            src={resolveProductImages(p).coverUrl || undefined}
                            alt={getProductImageAlt(p)}
                            className="w-6 h-6 object-contain"
                            wrapperClassName="w-6 h-6"
                            width={24}
                            height={24}
                          />
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-[11px] font-black text-slate-900 truncate uppercase">{translateProduct(p, lang).brand}</p>
                          <p className="text-[10px] text-slate-500 truncate">{translateProduct(p, lang).name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={toggleLang} 
                  className="p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-600 font-bold border border-slate-200 active:scale-95 transition-all flex items-center justify-center w-10 h-10"
                  title={lang === "zh" ? "Switch to English" : "切换至中文"}
                  aria-label={lang === "zh" ? "Switch to English" : "切换至中文"}
                >
                    <Globe className="w-4 h-4" aria-hidden="true" />
                </button>
                
                <button
                  onClick={() => navigateToTab("auth")}
                  className={`p-2 rounded-xl font-bold transition-all border ${
                    activeTab === "auth" 
                      ? "bg-orange-500 text-white border-orange-400" 
                      : userEmail 
                        ? "text-emerald-600 border-emerald-100 bg-emerald-50"
                        : "text-slate-500 border-slate-200 hover:text-slate-900 bg-white"
                  }`}
                  title={userEmail ? (lang === "zh" ? "我的收藏" : "My Space") : (lang === "zh" ? "登录" : "Sign In")}
                >
                  <Award className="w-5 h-5" />
                </button>

              </div>
            
                </>
              )}
            </div>
          </div>


        </div>
      </header>

      {/* Primary content area container */}
      <main id="primary_tab_viewport" className="flex-1 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full relative">
        <Suspense fallback={activeTab === "product_detail" ? <ProductDetailSkeleton lang={lang} /> : <div data-route-fallback className="min-h-80 rounded-3xl border border-slate-100 bg-white/80 p-8 text-center text-sm font-bold text-slate-500 shadow-sm">Loading {SITE_BRAND}</div>}>

        {isRouteNotFound && (
          <section className="rounded-3xl border border-slate-100 bg-white/90 p-12 text-center shadow-sm">
            <p className="text-5xl font-black tracking-tight text-orange-500">404</p>
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              {lang === "zh" ? "页面未找到" : "Page Not Found"}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              {lang === "zh"
                ? "您访问的地址不存在或已下线。可以去首页看看最新的平衡车与童车评测。"
                : "The address you visited does not exist or has been retired. Head back home for our latest balance bike and kids ride-on reviews."}
            </p>
            <button
              type="button"
              onClick={() => navigateToTab("home")}
              className="mt-6 inline-flex items-center justify-center rounded-full bg-orange-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
            >
              {lang === "zh" ? "返回首页" : "Back to Home"}
            </button>
          </section>
        )}

        {activeTab === "home" && !isRouteNotFound && (
          <HomeSection 
            productsData={productsData} 
            onSelectProduct={handleSelectProduct} 
            setActiveTab={navigateToTab}
            childProfile={childProfile}
            setChildProfile={setChildProfile}
            onSelectCategory={handleHomeCategorySelect}
            lang={lang}
            currencyData={currencyData}
            isBBTTheme={isBBT}
            compareList={compareList}
            onToggleCompare={handleHomeToggleCompare}
          />
        )}

        {activeTab === "news" && (
          <NewsSection
            lang={lang}
            currentPage={activePageIndex}
            activeCategory={activeNewsCategory}
            activeArticleId={activeNewsArticleId}
            productsData={productsData}
            onCategoryChange={(cat) => navigateToPath(langPath(cat === "all" ? "/news" : `/news/${cat}`), { preserveScroll: true })}
            onArticleOpen={(cat, articleId) => {
              rememberReturnView("news");
              navigateToPath(langPath(`/news/${cat}/${articleId}`), { preserveScroll: true });
            }}
            onArticleClose={() => restoreReturnView("news", langPath(activeNewsCategory === "all" ? "/news" : `/news/${activeNewsCategory}`))}
            onPageChange={(page) => {
              const newsPath = langPath(activeNewsCategory === "all" ? "/news" : `/news/${activeNewsCategory}`);
              navigateToPath(page <= 1 ? newsPath : `${newsPath}/page/${page}`, { preserveScroll: true });
            }}
            onPaginationMetaChange={(meta) => setNewsPaginationTotalPages(meta.totalPages)}
            onActiveArticleMeta={setNewsArticleSeoMeta}
          />
        )}

        {activeTab === "products" && (
          <ProductsSection
            productsData={productsData}
            onSelectProduct={handleSelectProduct}
            compareList={compareList}
            setCompareList={setCompareList}
            savedProducts={savedProducts}
            setSavedProducts={updateSavedProductsAndFirestore}
            childProfile={childProfile}
            userEmail={userEmail}
            isAdmin={isAdmin}
            onOpenAdminProductEditor={openAdminProductEditor}
            lang={lang}
            currencyData={currencyData}
            viewHistory={viewHistory}
            initialCategory="all"
            activeCategory={activeProductCategory}
            onCategoryChange={(categoryId) => navigateToPath(categoryId === "all" ? "/products" : productCategoryPath(categoryId), { preserveScroll: false })}
            seoKeywordHints={productSeoHints}
            currentPage={activePageIndex}
            onCompareOpen={(ids) => navigateToPath(`/compare?ids=${ids.join(",")}`)}
            onPageChange={(page) => {
              const categoryPath = activeProductCategory === "all" ? "/products" : productCategoryPath(activeProductCategory);
              navigateToPath(page <= 1 ? categoryPath : `${categoryPath}/page/${page}`, { preserveScroll: false });
            }}
          />
        )}

        {/* Category-hub editorial guide: mirrors the prerendered hub page
            (src/lib/productHubContent.ts) so the hydrated DOM keeps the same
            buying-guidance copy and FAQ the crawler first saw (P1 SEO).
            Placed BELOW the product grid and styled like the homepage FAQ
            (centered header + accordion) so it never interrupts browsing. */}
        {activeTab === "products" && activeProductCategory !== "all" &&
          (() => {
            const hub = getHubContent(productCategoryUrlSlug(activeProductCategory), lang);
            if (hub.intro.length === 0) return null;
            const slug = productCategoryUrlSlug(activeProductCategory);
            // Exactly the meta.label of each PRODUCT_CATEGORY_PAGES entry, so
            // the hydrated hub heading reads the same as the static one.
            const hubLabels: Record<string, { en: string; zh: string }> = {
              strollers: { en: "Strollers", zh: "婴儿推车" },
              "balance-bikes": { en: "Balance Bikes", zh: "平衡车" },
              "kids-bikes": { en: "Kids Bikes", zh: "儿童自行车" },
              "kids-scooters": { en: "Kids Scooters", zh: "儿童滑板车" },
              "electric-cars": { en: "Kids Electric Cars", zh: "电动汽车" },
              "safety-seats": { en: "Car Seats", zh: "安全座椅" },
              "kids-tricycles": { en: "Kids Tricycles", zh: "儿童三轮车" },
              "kids-wagons": { en: "Kids Wagons", zh: "儿童拖车" },
              "kids-playards": { en: "Kids Playards", zh: "儿童游戏床" },
              "kids-ride-ons": { en: "Kids Ride-On Toys", zh: "儿童推行车" },
            };
            const label = hubLabels[slug]?.[lang] || slug;
            return (
              <section className="max-w-4xl mx-auto px-6 py-12 space-y-8">
                <div className="text-center space-y-2">
                  <span className="text-[10px] text-orange-500 font-black uppercase tracking-[0.2em]">
                    {lang === "en" ? "Buying Guide" : "选购指南"}
                  </span>
                  <h2 className="km-section-title text-slate-900">
                    {lang === "en" ? `${label} buying guide & FAQ` : `${label}选购指南与常见问题`}
                  </h2>
                </div>
                <div className="space-y-3 text-sm text-slate-600 font-medium leading-relaxed">
                  {hub.intro.map((paragraph, index) => (
                    <p key={`hub-intro-${index}`}>{paragraph}</p>
                  ))}
                </div>
                {/* Migrated pillar sections (S8): mirrors hubSectionsHtml in
                    prerender-pages.ts. Without this the createRoot() hydration
                    drops the buying guidance the crawler first saw on the hub
                    that inherited the retired /kids-bike/ 301. */}
                {(hub.sections || []).map((section) => (
                  <section key={`hub-section-${section.heading}`} className="pt-2">
                    <h3 className="text-base font-black text-slate-800 mb-2">
                      {section.heading}
                    </h3>
                    {section.paragraphs.map((paragraph, index) => (
                      <p
                        key={`hub-section-${section.heading}-${index}`}
                        className="text-sm text-slate-600 font-medium leading-relaxed mb-2"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </section>
                ))}
                {hub.faqs.length >= 2 && (
                  <div className="space-y-4">
                    {hub.faqs.map((faq, index) => (
                      <details
                        key={`hub-faq-${index}`}
                        className="group border border-slate-100 bg-white rounded-3xl overflow-hidden transition-all hover:border-slate-200"
                      >
                        <summary className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                          <h3 className="font-black text-slate-800 text-sm md:text-base flex-1">{faq.q}</h3>
                          <span className="text-xl inline-block text-slate-400 group-open:rotate-45 group-open:text-orange-500 font-bold transition-transform duration-300">＋</span>
                        </summary>
                        <div className="p-6 text-sm text-slate-500 font-medium leading-relaxed bg-slate-50/50 border-t border-slate-50">
                          {faq.a}
                        </div>
                      </details>
                    ))}
                  </div>
                )}
                {/* Mirrors the prerendered hub's hubGuidesHtml (prerender-pages.ts
                    hub body). Without this the createRoot() hydration wipes the
                    static HTML's in-content links from the hub to its cluster's
                    reference pages. Renders for every cluster hub; safety-seats
                    has no cluster so it returns nothing. */}
                {(() => {
                  const cards = hubReferenceCards(slug);
                  if (!cards.length) return null;
                  const group = hubClusterGroup(slug) as keyof typeof CLUSTER_HEADINGS;
                  return (
                    <section className="mt-12 pt-6 border-t border-slate-100">
                      <h2 className="km-section-title text-slate-900 mb-4">
                        {lang === "zh" ? CLUSTER_HEADINGS[group].zh : CLUSTER_HEADINGS[group].en}
                      </h2>
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {cards.map((card) => (
                          <li
                            key={card.id}
                            className="bg-slate-50 border border-slate-100 rounded-2xl p-4"
                          >
                            <a
                              href={card.href}
                              className="font-bold text-orange-600 no-underline"
                            >
                              {lang === "zh" ? card.labelZh : card.labelEn}
                            </a>
                            <span className="block mt-1 text-sm text-slate-500">
                              {lang === "zh" ? card.blurbZh : card.blurbEn}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })()}
                {/* Mirrors the prerendered hub's hubBuyingGuidesHtml
                    (prerender-pages.ts hub body). This block links the deep
                    buying guides of the hub's own product family, read from
                    the CMS taxonomy snapshot — before it, six of the seven
                    hubs rendered zero guide links because every guide card in
                    DEFAULT_REFERENCE_CLUSTER carried a balance-bike URL and
                    clusterGroupOfHref() groups cards by href prefix. Without
                    this mirror the createRoot() hydration would wipe the
                    static block's guide links. */}
                {(() => {
                  const guideCards = hubGuideCards(slug);
                  if (!guideCards.length) return null;
                  const heading = HUB_GUIDE_HEADINGS[slug];
                  const zh = lang === "zh";
                  return (
                    <section className="mt-12 pt-6 border-t border-slate-100">
                      <h2 className="km-section-title text-slate-900 mb-2">
                        {heading ? (zh ? heading.zh : heading.en) : zh ? "选购指南" : "Buying guides"}
                      </h2>
                      <p className="text-sm text-slate-500 mb-4">
                        {zh
                          ? "先读这一类的选购指南，再挑具体型号。"
                          : "Read the buying guides for this category before you pick a model."}
                      </p>
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {guideCards.map((card) => (
                          <li
                            key={card.href}
                            className="bg-white border border-slate-100 rounded-2xl p-4"
                          >
                            <a
                              href={zh ? card.hrefZh : card.href}
                              className="font-bold text-orange-600 no-underline"
                            >
                              {zh ? card.titleZh : card.titleEn}
                            </a>
                            {(() => {
                              const blurb = zh ? card.descriptionZh : card.descriptionEn;
                              if (!blurb) return null;
                              return (
                                <span className="block mt-1 text-sm text-slate-500">{blurb}</span>
                              );
                            })()}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })()}
              </section>
            );
          })()}

        {activeTab === "compare" && (
          <div className="space-y-8 animate-fade-in text-left max-w-7xl mx-auto">
            <div className="flex items-center justify-between">
              <button
                onClick={() => navigateToPath("/products")}
                className="inline-flex items-center gap-2 text-slate-500 hover:text-orange-500 font-bold text-xs uppercase tracking-widest transition-colors cursor-pointer"
              >
                ← {lang === "en" ? "Back to Products" : "返回产品中心"}
              </button>
            </div>
            <ComparisonDashboard
              compareList={compareList}
              lang={lang}
              currencyData={currencyData}
              onSelectProduct={(p) => {
                handleSelectProduct(p);
              }}
              onRemove={(id) => {
                const nextList = compareList.filter(p => p.id !== id);
                setCompareList(nextList);
                const params = new URLSearchParams(window.location.search);
                if (nextList.length === 0) {
                  navigateToPath("/products");
                } else {
                  params.set("ids", nextList.map(p => p.id).join(","));
                  navigateToPath(`/compare?${params.toString()}`);
                }
              }}
              onClear={() => {
                setCompareList([]);
                navigateToPath("/products");
              }}
            />
          </div>
        )}

        {activeTab === "reviews" && (
          <EvaluationsSection
            evaluationsData={evaluationsData}
            productsData={productsData}
            onSelectProduct={handleSelectProduct}
            childProfile={childProfile}
            lang={lang}
            cmsSettings={cmsSettings}
            setActiveTab={navigateToTab}
            initialReviewType="single"
            activeReviewType={activeReviewType}
            activeEvaluationId={activeEvaluationId}
            onReviewTypeChange={(reviewTypeId) => navigateToPath(reviewTypeId === "single" ? "/reviews" : `/reviews/${reviewTypeId}`, { preserveScroll: true })}
            onEvaluationOpen={(evaluation) => {
              const reviewType = evaluation.type && evaluation.type !== "single" ? evaluation.type : "single";
              // Keyword-rich slug (mirrors the worker sitemap) with raw-id fallback.
              const segment = evaluationRouteSegment(evaluation);
              navigateToPath(`/reviews/${reviewType}/${segment}`);
            }}
            onEvaluationBack={(reviewTypeId) => navigateToPath(reviewTypeId === "single" ? "/reviews" : `/reviews/${reviewTypeId}`, { preserveScroll: true })}
            seoKeywordHints={reviewSeoHints}
            currentPage={activePageIndex}
            onPageChange={(page) => {
              const reviewPath = activeReviewType === "single" || activeReviewType === "all" ? "/reviews" : `/reviews/${activeReviewType}`;
              navigateToPath(page <= 1 ? reviewPath : `${reviewPath}/page/${page}`, { preserveScroll: true });
            }}
          />
        )}

        {activeTab === "guides" && (
          <GuidesSection 
            productsData={productsData}
            onSelectProduct={handleSelectProduct}
            childProfile={childProfile}
            setChildProfile={setChildProfile}
            lang={lang}
            currencyData={currencyData}
            currentPage={activePageIndex}
            activeCategory={activeGuidesCategory}
            activeArticleId={activeGuidesArticleId}
            activeProductCategory={activeGuidesProductCategory || ""}
            deliveredArticleH1={DELIVERED_HEAD.h1}
            activeSearchQuery={activeGuidesSearchQuery}
            onSearchQueryChange={(query) => setActiveGuidesSearchQuery(query)}
            isAdmin={isAdmin}
            onOpenAdminGuideEditor={openAdminGuideEditor}
            // Both axes now live in the URL. A click pushes a real address
            // (/guides/<cat>/<topic>/) instead of mutating state silently, so
            // the view survives a refresh, can be shared, and the back button
            // steps through the filters the reader actually applied.
            onCategoryChange={(cat) => {
              const nextTopic = cat === "all" ? "" : (cat as GuidesTopicPageId);
              navigateToPath(
                langPath(guidesFilterPath(activeGuidesProductCategory || "", nextTopic)),
                { preserveScroll: true },
              );
            }}
            onProductCategoryChange={(cat) => {
              // Keep the topic filter when a category is chosen: the pair is
              // the composite channel.
              navigateToPath(
                langPath(guidesFilterPath(cat, activeGuidesCategory === "all" ? "" : (activeGuidesCategory as GuidesTopicPageId))),
                { preserveScroll: true },
              );
            }}
            onArticleOpen={(cat, articleId) => {
              rememberReturnView("guides");
              navigateToPath(langPath(`/guides/${cat}/${articleId}`), { preserveScroll: true });
            }}
            onArticleClose={() => restoreReturnView("guides", langPath(guidesFilterPath(activeGuidesProductCategory || "", activeGuidesCategory === "all" ? "" : (activeGuidesCategory as GuidesTopicPageId))))}
            onPageChange={(page) => {
              const guidesPath = langPath(guidesFilterPath(activeGuidesProductCategory || "", activeGuidesCategory === "all" ? "" : (activeGuidesCategory as GuidesTopicPageId)));
              navigateToPath(page <= 1 ? guidesPath : `${guidesPath.replace(/\/$/, "")}/page/${page}`, { preserveScroll: true });
            }}
            onPaginationMetaChange={(meta) => setGuidesPaginationTotalPages(meta.totalPages)}
            onActiveArticleMeta={setGuidesArticleSeoMeta}
            reviewsData={evaluationsData as unknown as Array<Record<string, any>>}
            onOpenReviewPath={(path) => {
              rememberReturnView("guides");
              navigateToPath(path);
            }}
          />
        )}

        {/* CLS guard (Lighthouse 2026-10-16): while CMS data is still resolving,
            selectedProduct is null and the detail route used to render nothing,
            collapsing <main> to its 80px padding with the footer inside the
            first viewport. The tall skeleton reserves the layout from the first
            paint so later content mounts below the fold. */}
        {activeTab === "product_detail" && !selectedProduct && !isRouteNotFound && (
          <ProductDetailSkeleton lang={lang} />
        )}

        {activeTab === "product_detail" && selectedProduct && (
          <DetailedProductView
            product={selectedProduct}
            onClose={() => handleSelectProduct(null)}
            isAdmin={isAdmin}
            onOpenAdminProductEditor={openAdminProductEditor}
            lang={lang}
            activeStandardDimension={activeStandardDimension}
            setActiveStandardDimension={setActiveStandardDimension}
            previousTab={previousTab}
            cmsSettings={cmsSettings}
          />
        )}

        {/* Cross-model compare back-link: mirrors the prerendered detail-page
            footer so the internal link survives SPA hydration (P1-2). */}
        {activeTab === "product_detail" && selectedProduct &&
          PRODUCT_COMPARE_HUB_BY_SLUG[productDetailUrlSlug(resolveProductCategoryId(selectedProduct), selectedProduct.id)] && (
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 -mt-2">
            <a
              href={PRODUCT_COMPARE_HUB_BY_SLUG[productDetailUrlSlug(resolveProductCategoryId(selectedProduct), selectedProduct.id)]}
              className="inline-flex items-center gap-2 text-sm font-bold text-orange-600 hover:text-orange-500 transition-colors"
            >
              {lang === "zh" ? "跨型号横评：查看本品类精选机型横向对比 →" : "Cross-model compare: see this category's top picks side by side →"}
            </a>
          </div>
        )}

        {/* What parents say (Asset ②): contextual inbound link to the buyer-feedback
            page. Mirrors the prerendered detail-page footer so it survives SPA
            hydration — balance-bikes only, to avoid link noise on other categories. */}
        {activeTab === "product_detail" && selectedProduct &&
          resolveProductCategoryId(selectedProduct) === "balance_bike" && (
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 -mt-2">
            <a
              href={BUYER_FEEDBACK_PATH}
              className="inline-flex items-center gap-2 text-sm font-bold text-orange-600 hover:text-orange-500 transition-colors"
            >
              {lang === "zh" ? "家长们怎么评价这款平衡车 →" : "What parents say about this balance bike →"}
            </a>
          </div>
        )}

        {activeTab === "about" && (
          <AboutSection lang={lang} />
        )}

        {activeTab === "transparency" && (
          <TransparencyPage pageKey={(getTransparencyPageByPath(currentPath)?.key || "disclaimer") as TransparencyPageKey} lang={lang} />
        )}

        {activeTab === "safety" && (
          <SafetyRecallRecord lang={lang} />
        )}

        {activeTab === "sizing" && (
          <BalanceBikeSizing lang={lang} />
        )}

        {activeTab === "kids-bike-sizing" && (
          <KidsBikeSizing lang={lang} />
        )}

        {activeTab === "safety-standards" && (
          <BalanceBikeSafety lang={lang} />
        )}

        {activeTab === "kids-bike-safety-standards" && (
          <KidsBikeSafety lang={lang} />
        )}

        {activeTab === "kids-bike-weight" && (
          <KidsBikeWeight lang={lang} />
        )}

        {activeTab === "kids-bike-stability" && (
          <KidsBikeStability lang={lang} />
        )}

        {activeTab === "kids-bike-what-buyers-say" && (
          <KidsBuyerFeedback lang={lang} />
        )}

        {activeTab === "kids-bike-recalls" && (
          <KidsBikeRecalls lang={lang} />
        )}

        {activeTab === "kids-scooter-wheels" && (
          <KidsScooterWheels lang={lang} />
        )}

        {activeTab === "kids-scooter-size" && (
          <KidsScooterSize lang={lang} />
        )}

        {activeTab === "kids-scooter-weight" && (
          <KidsScooterWeight lang={lang} />
        )}

        {activeTab === "kids-scooter-price" && (
          <KidsScooterPrice lang={lang} />
        )}

        {activeTab === "kids-scooter-by-age" && (
          <KidsScooterAge lang={lang} />
        )}

        {activeTab === "kids-scooter-safety-standards" && (
          <KidsScooterSafety lang={lang} />
        )}

        {activeTab === "kids-scooter-what-buyers-say" && (
          <KidsScooterFeedback lang={lang} />
        )}

        {activeTab === "kids-scooter-recalls" && (
          <KidsScooterRecalls lang={lang} />
        )}

        {activeTab === "kids-ride-on-voltage" && (
          <KidsRideOnVoltage lang={lang} />
        )}

        {activeTab === "kids-ride-on-weight" && (
          <KidsRideOnWeight lang={lang} />
        )}

        {activeTab === "kids-ride-on-size" && (
          <KidsRideOnSize lang={lang} />
        )}

        {activeTab === "kids-ride-on-price" && (
          <KidsRideOnPrice lang={lang} />
        )}

        {activeTab === "kids-ride-on-by-age" && (
          <KidsRideOnAge lang={lang} />
        )}

        {activeTab === "kids-ride-on-safety-standards" && (
          <KidsRideOnSafety lang={lang} />
        )}

        {activeTab === "kids-ride-on-what-buyers-say" && (
          <KidsRideOnFeedback lang={lang} />
        )}

        {activeTab === "kids-ride-on-recalls" && (
          <KidsRideOnRecalls lang={lang} />
        )}

        {activeTab === "kids-tricycle-size-chart" && (
          <KidsTricycleSize lang={lang} />
        )}
        {activeTab === "kids-tricycle-by-age" && (
          <KidsTricycleAge lang={lang} />
        )}
        {activeTab === "kids-tricycle-price" && (
          <KidsTricyclePrice lang={lang} />
        )}
        {activeTab === "kids-tricycle-weight" && (
          <KidsTricycleWeight lang={lang} />
        )}
        {activeTab === "kids-tricycle-types" && (
          <KidsTricycleTypes lang={lang} />
        )}
        {activeTab === "kids-tricycle-safety-standards" && (
          <KidsTricycleSafety lang={lang} />
        )}
        {activeTab === "kids-tricycle-what-buyers-say" && (
          <KidsTricycleFeedback lang={lang} />
        )}
        {activeTab === "kids-tricycle-recalls" && (
          <KidsTricycleRecalls lang={lang} />
        )}

        {activeTab === "kids-stroller-size-chart" && (
          <KidsStrollerSize lang={lang} />
        )}
        {activeTab === "kids-stroller-by-age" && (
          <KidsStrollerAge lang={lang} />
        )}
        {activeTab === "kids-stroller-price" && (
          <KidsStrollerPrice lang={lang} />
        )}
        {activeTab === "kids-stroller-weight" && (
          <KidsStrollerWeight lang={lang} />
        )}
        {activeTab === "kids-stroller-types" && (
          <KidsStrollerTypes lang={lang} />
        )}
        {activeTab === "kids-stroller-safety-standards" && (
          <KidsStrollerSafety lang={lang} />
        )}
        {activeTab === "kids-stroller-what-buyers-say" && (
          <KidsStrollerFeedback lang={lang} />
        )}
        {activeTab === "kids-stroller-recalls" && (
          <KidsStrollerRecalls lang={lang} />
        )}

        {CATEGORY_GUIDE_PATHS_SET.has(activeTab) && !isRouteNotFound && (
          <CategoryGuidePage guide={getCategoryGuideByTab(activeTab)!} lang={lang} />
        )}

        {activeTab === "weight-build" && (
          <BalanceBikeWeight lang={lang} />
        )}

        {activeTab === "buyer-feedback" && (
          <BalanceBikeBuyerFeedback lang={lang} />
        )}

        {activeTab === "stability-track" && (
          <BalanceBikeStability lang={lang} />
        )}

        {activeTab === "budget-bike" && (
          <BalanceBikeBudget lang={lang} />
        )}

        {activeTab === "by-age" && (
          <BalanceBikeAge lang={lang} />
        )}

        {activeTab === "kids-by-age" && (
          <KidsBikeAge lang={lang} />
        )}

        {activeTab === "kids-bike-price" && (
          <KidsBikePrice lang={lang} />
        )}

        {activeTab === "auth" && (
          <AuthSection 
            userEmail={userEmail}
            setUserEmail={setUserEmail}
            savedProducts={savedProducts}
            setSavedProducts={updateSavedProductsAndFirestore}
            onClearSaved={clearSavedBookmarks}
            productsData={productsData}
            lang={lang}
            currencyData={currencyData}
            viewHistory={viewHistory}
            compareList={compareList}
            setCompareList={setCompareList}
            onSelectProduct={handleSelectProduct}
            showDeveloperAdminBypass={isNonProductionHostname(window.location.hostname)}
          />
        )}

        {activeTab === "admin" && (
          <AdminPanel 
            onClose={handleCloseAdminPanel}
            onRedirectAuth={() => navigateToTab("auth")}
            lang={lang}
            isAdmin={isAdmin}
            loading={authLoading}
            focusGuideId={activeGuidesArticleId}
            onDeveloperBypass={() => {
              safeStorageSet("dev_admin_bypass", "true");
              setUserEmail("hhool.student@gmail.com");
              setIsAdmin(true);
              setAuthLoading(false);
            }}
          />
        )}
        </Suspense>

      </main>

      {/* Persistent Sticky Compare Bar (Escaping CSS relative contexts to block screen translation floats) */}
      {(activeTab === "products" || activeTab === "home") && compareList.length > 0 && (
        <div className="fixed left-1/2 bottom-6 z-[75] w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 rounded-[28px] border border-slate-200 bg-white/95 p-4 shadow-2xl shadow-slate-900/15 backdrop-blur-md">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 min-w-0 flex-1">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                  {lang === "en" ? "Compare Selection" : "对比选择"}
                </p>
                <div className="truncate text-xs font-bold text-slate-500">
                  {lang === "en" ? `${compareList.length} / 4 selected` : `已选择 ${compareList.length} / 4 款`}
                </div>
              </div>

              {/* Candidates thumbnails dock with quick X removal */}
              <div className="flex items-center gap-3 overflow-x-auto py-1 pr-4 custom-scrollbar border-l border-slate-100 pl-4">
                {compareList.map((item) => {
                  const images = resolveProductImages(item);
                  return (
                    <div key={item.id} className="relative shrink-0 group">
                      <div className="w-11 h-11 rounded-xl border border-slate-100 bg-slate-50 p-1 flex items-center justify-center overflow-hidden">
                        <img
                          src={images.coverUrl || undefined}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setCompareList(compareList.filter(p => p.id !== item.id))}
                        className="absolute -top-1 -right-1 p-0.5 bg-rose-500 hover:bg-rose-600 text-white rounded-full shadow-md z-10 transition-colors cursor-pointer"
                        title={lang === "en" ? "Remove" : "移除"}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setCompareList([])}
                className="px-4 py-3 rounded-2xl border border-slate-200 bg-white text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-rose-500 hover:border-rose-200 transition-colors cursor-pointer"
              >
                {lang === "en" ? "Clear" : "清空"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (compareList.length < 2) {
                    triggerCompareError(
                      lang === "en" 
                        ? "Please select at least 2 products to compare." 
                        : "请至少选择 2 款产品进行横评对比。"
                    );
                  } else {
                    navigateToPath(`/compare?ids=${compareList.map(p => p.id).join(",")}`);
                  }
                }}
                className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest text-orange-500 border border-orange-500/20 active:scale-95 transition-all text-white shadow-xl ${
                  compareList.length < 2
                    ? "bg-slate-300 shadow-none border-transparent cursor-not-allowed text-slate-400"
                    : "bg-orange-500 shadow-orange-500/20 text-white border-transparent hover:bg-orange-600 cursor-pointer"
                }`}
              >
                {lang === "en" ? "Open Compare" : "确认对比"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating compare validation limits error */}
      {compareError && (
        <div className="fixed left-1/2 top-24 z-[100] -translate-x-1/2 rounded-2xl border border-slate-200 bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-2xl shadow-slate-900/20 animate-fade-in">
          {compareError}
        </div>
      )}

      {/* FLOAT DRAWER FOR AI ASSISTANT (B2C Friendly) */}
      {false && showAiDrawer && (
        <div id="ai_advisor_drawer" className="fixed bottom-6 right-6 z-40 w-96 max-h-[80vh] bg-white border border-slate-200 rounded-4xl shadow-2xl flex flex-col justify-between overflow-hidden animate-fade-in ring-1 ring-slate-900/5">
          
          {/* Drawer top banner */}
          <div className="bg-orange-50 p-5 border-b border-orange-100 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-sm shadow-orange-500/30"></div>
              <strong className="text-orange-950 font-bold">{t.advisorTitle}</strong>
            </div>
            <button 
              onClick={() => setShowAiDrawer(false)}
              className="text-orange-300 hover:text-orange-600 p-1.5 rounded-full hover:bg-white transition-colors"
              title={lang === "zh" ? "关闭顾问面板" : "Close advisor panel"}
              aria-label={lang === "zh" ? "关闭顾问面板" : "Close advisor panel"}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages viewport */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 max-h-[50vh] text-sm">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col space-y-1.5 ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div className={`max-w-[85%] p-4 rounded-2xl leading-relaxed whitespace-pre-wrap shadow-sm ${
                  msg.role === "user" 
                    ? "bg-orange-500 text-white rounded-tr-none" 
                    : "bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/50"
                }`}>
                  {msg.content}
                </div>
                <span className="text-[10px] text-slate-400 font-bold px-1">{msg.timestamp}</span>
              </div>
            ))}
            
            {isAiLoading && (
              <div className="text-left py-2 flex items-center gap-2 text-slate-400 text-[11px] font-medium">
                <RefreshCw className="w-4 h-4 animate-spin text-orange-500" />
                {t.advisorLoading}
              </div>
            )}
            
            {expertNotice && (
              <div className="p-3 bg-orange-50 text-orange-600 rounded-xl text-[11px] text-center border border-orange-100">
                {expertNotice}
              </div>
            )}

            <div ref={chatBottomRef}></div>
          </div>

          {/* Form area */}
          <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-100 flex gap-2">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder={lang === "en" ? "Ask a question" : "问问专家建议"}
              className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
            />
            <button 
              type="submit"
              disabled={isAiLoading || !userInput.trim()}
              className="p-2.5 bg-orange-500 disabled:bg-slate-200 text-white rounded-2xl font-bold transition-all shadow-lg shadow-orange-500/20 hover:scale-105 active:scale-95"
              title={lang === "zh" ? "发送消息" : "Send message"}
              aria-label={lang === "zh" ? "发送消息" : "Send message"}
            >
              <Send className="w-5 h-5" />
            </button>
          </form>

        </div>
      )}

      {/* Persistent global Foot Trust copyright (PRD Footer Column Section 4.1.8) */}
      {activeTab !== "admin" && (
      <footer id="main_footer" className="bg-slate-900 border-t border-slate-800 pt-20 pb-10 text-xs">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-16">
            {/* Column 1: Brand */}
            <div className="md:col-span-1 space-y-6">
              <div className="flex items-center gap-2">
                {/* The brand mark is /favicon.svg — the same asset the browser
                    tab and the Organization/WebSite JSON-LD logo use. This
                    slot held a letter "K" (the pre-rebrand KidsMobi mark)
                    until 2026-10-21, so the footer was the only place still
                    wearing the old brand. */}
                <BrandMark className="w-8 h-8 rounded-lg" />
                <span className="text-xl font-display font-black text-white tracking-tighter">{SITE_BRAND}</span>
              </div>
              <p className="text-slate-400 leading-relaxed font-medium pr-4">
                {lang === "en"
                  ? "Global safety benchmark for premium kids mobility. We turn published specs into parenting confidence."
                  : "全球高端童车安全基准。我们将繁琐的规格数据转化为父母的选购自信。"}
              </p>
            </div>

            {/* Column 2: Review pathways */}
            <div className="space-y-6">
              <p className="text-white font-bold uppercase tracking-widest text-[10px]">
                {lang === "en" ? "Products" : "产品中心"}
              </p>
              <ul className="font-medium">
                <li>
                  <a
                    href={resolveSeoLink("/products/kids-bikes/")}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath("/products/kids_bikes");
                    }}
                  >
                    {lang === "en" ? "Kids Bike" : "儿童自行车"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink("/products/balance-bikes/")}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath("/products/balance_bike");
                    }}
                  >
                    {lang === "en" ? "Balance Bike" : "平衡车"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink("/products/strollers/")}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath("/products/stroller");
                    }}
                  >
                    {lang === "en" ? "Stroller" : "婴儿推车"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink("/products/kids-scooters/")}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath("/products/kids_scooters");
                    }}
                  >
                    {lang === "en" ? "Kids Scooter" : "儿童滑板车"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink("/products/electric-cars/")}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath("/products/electric_vehicles");
                    }}
                  >
                    {lang === "en" ? "Kids Electric Car" : "儿童电动车"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink("/products/safety-seats/")}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath("/products/car_seat");
                    }}
                  >
                    {lang === "en" ? "Kids Car Seat" : "儿童安全座椅"}
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 3: Sizing & buying references. The /guides/ entry point
                (moved out of the Products column) plus the four Plan-B
                reference assets (moved out of the Transparency column). */}
            <div className="space-y-6">
              <p className="text-white font-bold uppercase tracking-widest text-[10px]">
                {lang === "en" ? "Sizing & Buying Guide" : "尺寸与选购指南"}
              </p>
              <ul className="font-medium">
                <li>
                  <a
                    href={resolveSeoLink(lang === "zh" ? "/zh/guides/" : "/guides/")}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(lang === "zh" ? "/zh/guides" : "/guides");
                    }}
                  >
                    {lang === "en" ? "All Buying Guides" : "全部选购指南"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(langPath("/guides/beginner/balance-bike-size-chart"))}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(langPath("/guides/beginner/balance-bike-size-chart"));
                    }}
                  >
                    {lang === "en" ? "Size Chart" : "尺寸对照"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(langPath("/guides/beginner/balance-bike-weight"))}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(langPath("/guides/beginner/balance-bike-weight"));
                    }}
                  >
                    {lang === "en" ? "Weight & Build" : "重量与结构"}
                  </a>
                </li>
                <li>
                  {/* S4: the stability asset is the site's "stable track balance
                      bike" carrier but had no footer entry — the homepage's only
                      route to it was the category hub. It sat behind four other
                      reference links while GSC credited the homepage and the hub
                      for the query. It is English-only, like its siblings here. */}
                  <a
                    href={resolveSeoLink(STABILITY_PATH)}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(STABILITY_PATH.replace(/\/+$/, ""));
                    }}
                  >
                    {lang === "en" ? "Stability & Track Width" : "稳定性与轮距"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(langPath("/guides/risk/balance-bike-safety-standards"))}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(langPath("/guides/risk/balance-bike-safety-standards"));
                    }}
                  >
                    {lang === "en" ? "Safety Standards" : "安全标准"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(langPath("/guides/risk/balance-bike-recalls"))}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(langPath("/guides/risk/balance-bike-recalls"));
                    }}
                  >
                    {lang === "en" ? "Recall Record" : "召回记录"}
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 4: Policy & transparency */}
            <div className="space-y-6">
              <p className="text-white font-bold uppercase tracking-widest text-[10px]">
                {lang === "en" ? "Transparency" : "透明度与标准"}
              </p>
              <ul className="font-medium">
                <li>
                  <a
                    href={resolveSeoLink(TRANSPARENCY_PAGE_PATHS.disclaimer)}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(TRANSPARENCY_PAGE_PATHS.disclaimer);
                    }}
                  >
                    {lang === "en" ? "Disclaimer" : "免责声明"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(TRANSPARENCY_PAGE_PATHS["editorial-team"])}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(TRANSPARENCY_PAGE_PATHS["editorial-team"]);
                    }}
                  >
                    {lang === "en" ? "Editorial Team" : "编辑团队与资质"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(TRANSPARENCY_PAGE_PATHS["testing-methodology"])}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(TRANSPARENCY_PAGE_PATHS["testing-methodology"]);
                    }}
                  >
                    {lang === "en" ? "Methodology" : "方法论"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(TRANSPARENCY_PAGE_PATHS.certification)}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(TRANSPARENCY_PAGE_PATHS.certification);
                    }}
                  >
                    {lang === "en" ? "Certification & Standards Notes" : "认证与标准说明"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(TRANSPARENCY_PAGE_PATHS.terms)}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(TRANSPARENCY_PAGE_PATHS.terms);
                    }}
                  >
                    {lang === "en" ? "Terms" : "使用条款"}
                  </a>
                </li>
                <li>
                  <a
                    href={resolveSeoLink(TRANSPARENCY_PAGE_PATHS["privacy-policy"])}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath(TRANSPARENCY_PAGE_PATHS["privacy-policy"]);
                    }}
                  >
                    {lang === "en" ? "Privacy Policy" : "隐私政策 "}
                  </a>
                </li>
                <li>
                  <a
                    href="/about"
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                    onClick={(event) => {
                      event.preventDefault();
                      navigateToPath("/about");
                    }}
                  >
                    {lang === "en" ? "About" : "关于我们"}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="block py-1.5 hover:text-orange-500 transition-colors text-slate-400"
                  >
                    {lang === "en" ? "Contact" : "联系"}
                  </a>
                </li>
              </ul>
            </div>

            {/* The Guides & News column was removed on 2026-11-08 (owner
                request). The articles and their URLs are untouched; they are
                reachable from /guides, which groups all 68 of them by product
                family. */}

            {/* Connectivity: official X link + Facebook share + safety certs */}
            <div className="space-y-6">
              <p className="text-white font-bold uppercase tracking-widest text-[10px]">
                {lang === "en" ? "Global Network" : "社交分享"}
              </p>
              <div className="flex flex-wrap gap-3">
                <a 
                  href="https://x.com/bbtreviews"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-all border border-slate-700 hover:border-orange-500/50"
                  title={lang === "en" ? "Follow us on X" : "X 官方账号"}
                >
                  <Twitter className="w-4 h-4" />
                </a>
                {/* No official Facebook page exists for this site yet, so this
                    icon opens Facebook's share dialog for the current URL
                    instead of pointing at an invented profile. Same glyph as
                    the article-card share buttons (SOCIAL_BRAND_PATHS). */}
                <a
                  href={buildSocialShareUrl(
                    "facebook",
                    // During prerender there is no `window`, so the share
                    // target has to come from the single origin resolver —
                    // a literal here shipped the old domain inside an
                    // encoded query string on every page.
                    typeof window === "undefined" ? `${SITE_ORIGIN}/` : window.location.href,
                    "",
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-all border border-slate-700 hover:border-orange-500/50"
                  title={lang === "en" ? "Share on Facebook" : "分享到 Facebook"}
                  aria-label={lang === "en" ? "Share on Facebook" : "分享到 Facebook"}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                    <path d={SOCIAL_BRAND_PATHS.facebook} />
                  </svg>
                </a>
              </div>
              <div className="pt-2">
                <div className="inline-flex flex-wrap items-center gap-2">
                  {([
                    { label: "ASTM F963", href: "https://www.astm.org/f0963-23.html" },
                    { label: "CPSC", href: "https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Childrens-Products" },
                    { label: "ISO 8098", href: "https://www.iso.org/standard/78085.html" },
                    { label: "GB 14746", href: TRANSPARENCY_PAGE_PATHS["certification-lab-notes"] || "/transparency/certification-lab-notes/" },
                    { label: "EN 71", href: TRANSPARENCY_PAGE_PATHS["certification-lab-notes"] || "/transparency/certification-lab-notes/" },
                  ] as const).map((cert) => (
                    <a
                      key={cert.label}
                      href={cert.href}
                      target={cert.href.startsWith("http") ? "_blank" : undefined}
                      rel={cert.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      onClick={cert.href.startsWith("http") ? undefined : (event) => {
                        event.preventDefault();
                        navigateToPath(TRANSPARENCY_PAGE_PATHS["certification-lab-notes"] || "/transparency/certification-lab-notes/");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/25 rounded-full text-[10px] text-emerald-400 font-bold tracking-tight hover:bg-emerald-500/20 hover:border-emerald-400/40 transition-colors"
                      title={lang === "en" ? `Children's product safety compliance: ${cert.label}` : `儿童产品安全合规：${cert.label}`}
                    >
                      <svg aria-hidden="true" viewBox="0 0 12 14" className="w-3 h-3 shrink-0" fill="none">
                        <path d="M6 1L1 3v4.2c0 2.9 2.1 5.2 5 5.8 2.9-.6 5-2.9 5-5.8V3L6 1z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                        <path d="M4.2 6.8l1.3 1.3 2.3-2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {cert.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-10 border-t border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-4">
              <div className="flex flex-col gap-1">
                <span className="font-extrabold text-slate-400 block">
                  {lang === "en" 
                    ? `© 2026 ${SITE_BRAND} · Kids Ride-On & Safety Buying Guide`
                    : `© 2026 ${SITE_BRAND} · 儿童骑行与安全选购研究站 · 版权所有`}
                </span>
                <p className="text-[10px] text-slate-400">
                  {lang === "en" ? "Independent analysis — every rating traced to a published source" : `${SITE_BRAND} 独立研究 · 结论可溯源至公开来源`}
                </p>
                {isAdmin && (
                  <button 
                    onClick={() => navigateToTab("admin")}
                    className="flex items-center gap-2 mt-2 px-3 py-1 bg-slate-800 text-slate-400 hover:text-white border border-slate-700 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all w-fit"
                  >
                    <SettingsIcon className="w-3 h-3 text-orange-500" />
                    {lang === "en" ? "Admin Console" : "管理后台"}
                  </button>
                )}
              </div>

              {/* Currency display (auto-detected by region; no manual switching) */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-800">
                  {lang === "zh" ? "结算货币：" : "Currency:"}{" "}
                  <span className="text-orange-400">
                    {currencyData?.symbol} {currencyData?.currency}
                    {currencyData?.rate !== 1 && ` (1 USD = ${currencyData?.rate} ${currencyData?.currency})`}
                  </span>
                </div>
              </div>
            </div>
            
            <p className="max-w-2xl text-[10px] text-slate-400 leading-relaxed text-left md:text-right italic">
              {lang === "en"
                ? "Unbiased Oath: We do not accept paid placement or positive coverage. Every score is built from manufacturer specifications, public safety records, and aggregated owner feedback — sources we name on the page."
                : `独立性声明：${SITE_BRAND} 拒绝付费植入与付费好评。所有评分来自厂商标称参数、公开安全记录与用户反馈聚合，来源均已在页面标明。`}
            </p>
          </div>

          <div className="mt-6 max-w-5xl mx-auto text-center">
            <p className="text-[10px] text-slate-400 leading-relaxed">
              {lang === "en"
                ? `${SITE_BRAND} is fully independent. We are not part of any affiliate or commission program, and we never accept payment to influence a rating. Learn more on our Transparency page.`
                : `${SITE_BRAND} 完全独立。我们不参与任何联盟或佣金计划，也绝不接受付费影响评分。详见透明度说明页。`}
            </p>
          </div>

          <div className="mt-8 text-center">
            <p className="max-w-5xl mx-auto text-[9px] text-slate-750 uppercase tracking-[0.2em] opacity-30">
              CPSC · ISO 8098 · GB 14746 · EN 71 · ASTM F963 · STANDARDS REFERENCED
            </p>
          </div>
        </div>
      </footer>
      )}

      {/* Sticky comparison tray: surfaces the compare selection anywhere on
          the site so the ⚖️ card toggle leads somewhere actionable instead of
          leaving users to discover /compare on their own. Hidden on the
          compare page itself and when the tray is empty.
          Plain CSS entrance (km-tray-in) instead of the motion library: audit
          H2 found motion-vendor (44 KB / 39 KB wasted) loaded on the critical
          path only because of this tray and the back-to-top button — both are
          simple two-property transitions that never needed an animation runtime. */}
      {compareList.length > 0 && activeTab !== "compare" && (
          <div
            className="km-tray-in fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(640px,calc(100vw-2rem))] rounded-3xl border border-slate-200 bg-white/95 shadow-2xl backdrop-blur px-5 py-3 flex items-center justify-between gap-4"
            role="region"
            aria-label={lang === "zh" ? "对比托盘" : "Comparison tray"}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-2xl bg-orange-500/10 text-orange-500 shrink-0">
                <Scale className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 truncate">
                  {lang === "zh"
                    ? `已选 ${compareList.length} 款产品对比`
                    : `${compareList.length} product${compareList.length > 1 ? "s" : ""} ready to compare`}
                </p>
                <p className="text-[10px] text-slate-500 font-medium truncate">
                  {compareList.map((p) => p.name).join(" · ").slice(0, 70)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setCompareList([])}
                className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-800 transition-colors"
              >
                {lang === "zh" ? "清空" : "Clear"}
              </button>
              <button
                onClick={() => {
                  const params = new URLSearchParams();
                  params.set("ids", compareList.map((p) => p.id).join(","));
                  navigateToPath(`/compare?${params.toString()}`);
                }}
                className="px-4 py-2 rounded-2xl bg-orange-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-orange-600 transition-colors"
              >
                {lang === "zh" ? "开始对比" : "Compare Now"}
              </button>
            </div>
          </div>
        )}

      {/* Back to Top Button */}
      {showBackToTop && (
          <button
            onClick={scrollToTop}
            className="km-tray-in fixed bottom-24 right-8 z-40 p-4 bg-orange-500 text-white rounded-2xl shadow-2xl shadow-orange-500/20 border border-orange-400 hover:bg-orange-600 transition-colors focus:outline-none focus:ring-4 focus:ring-orange-500/20 active:scale-95"
            aria-label={lang === "zh" ? "返回顶部" : "Back to top"}
            title={lang === "zh" ? "返回顶部" : "Back to top"}
          >
            <ArrowUp className="w-7 h-7" />
          </button>
        )}

    </div>
    {showCookieConsent && (
      <CookieConsentModal
        lang={lang}
        onAcceptAll={() => persistCookieConsent("all", { analytics: true, functional: true })}
        onEssentialOnly={() => persistCookieConsent("essential", { analytics: false, functional: false })}
        onSavePreferences={(preferences) => persistCookieConsent("custom", preferences)}
      />
    )}
    </>
  );
}
