import React, { useState } from "react";
import { 
  ArrowLeft, 
  ShieldCheck, 
  Play,
  Image as ImageIcon,
  Maximize2
} from "lucide-react";
import ReferenceClusterNav from "./ReferenceClusterNav";
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer, 
  Tooltip 
} from "recharts";
import { Product, CMSSettings } from "../types";
import { translateProduct } from "../lib/translate";
import { amazonAffiliateUrl, resolveAmazonTag } from "../lib/trackingConfig";
import { resolveProductImages, normalizeMediaUrl } from "../lib/productImages";
import { getProductDisplayTitle, getProductSkuTitle } from "../lib/productSeoText";
import { cleanVisibleSourceText } from "../lib/visibleText";
import { containsCjk } from "../lib/guideTextSanitize";
import { getSpecFieldLabel, normalizeSpecDisplayValue, toSpecKey } from "../lib/specLexicon";
import { buildProductFaqsFromDisplayFields } from "../lib/productFaq";
import { resolveProductAgeRange } from "../lib/productAgeRange";
import { resolveProductBrand } from "../lib/productBrand";
import { resolveProductRatingValue, resolveProductReviewCount } from "../lib/productRating";
import { credibleReviewCount } from "../lib/reviewSignal";
import { cmsCacheBustedUrl } from "../lib/cmsD1Service";
import ProductCarousel from "./ProductCarousel";
import Breadcrumbs from "./Breadcrumbs";

type WorkerDetailResource = {
  resourceId?: string;
  resourceType?: string;
  title?: string;
  summary?: string;
  resourceUrl?: string;
  videoUrls?: string[];
};

const CURATED_PRODUCT_DETAIL_CONTENT: Record<string, { highlightedFeatures: string[]; productDescription: string }> = {
  b07y5vqyfw: {
    highlightedFeatures: [
      "3 strollers in 1: Infant Car Seat Carrier, Infant Pramette, and Toddler Stroller to stroll from infant to toddler",
      "Reversible stroller seat can face parent or the world, for just the right ride as baby grows",
      "Toddler seat converts to an infant pramette mode, for comfortable strolls with baby",
      "Includes the Graco SnugRide 35 Lite DLX Infant Car Seat, rear-facing for infants from 4-35 lb and up to 32\" for an easy transition from car to stroller",
      "One-hand stroller fold for easy storage and transportation",
    ],
    productDescription:
      "Discover a world of convenience for you and comfort for your child with the Graco Modes Pramette Travel System. This multi-functional set includes a Graco SnugRide 35 Infant Car Seat and a versatile stroller that converts from an Infant Car Seat Carrier to a Toddler Stroller, based on your baby's growing needs. Manufactured from sturdy and elegant polyester, this imported set makes baby's transition from car to stroller a breeze. It also includes premium features like a one-hand fold for easy storage, a reversible seat, and a removable child's tray with cup holders for ultimate convenience on every ride.",
  },
};

const PLACEHOLDER_VERDICT_PATTERNS = [
  "pending editorial enrichment",
  "请补充评测",
  "待编辑",
  "needs editorial enrichment",
  "please enrich editorial content before publishing",
];

function isPlaceholderVerdict(value: unknown): boolean {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return true;
  return PLACEHOLDER_VERDICT_PATTERNS.some((pattern) => text.includes(pattern));
}

function resolveCustomersSay(product: Product, lang: "zh" | "en"): string {
  const localized = (product as Product & {
    zh?: { customersSay?: string };
    en?: { customersSay?: string };
  })[lang]?.customersSay;
  const rawText = String(localized || product.customers_say || product.customersSay || "")
    .replace(/^customers\s+find\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  const lower = rawText.toLowerCase();
  if (!rawText) return "";

  const isStatsLine =
    /^rated\s+\d(?:\.\d+)?\s+out\s+of\s+5\b/.test(lower) ||
    /^backed\s+by\s+[\d,]+\s+customer\s+reviews\b/.test(lower) ||
    /^\d(?:\.\d+)?\s+\d(?:\.\d+)?\s+out\s+of\s+5\s+stars\b/.test(lower) ||
    /^\(?[\d,]+\)?\s+customer\s+reviews\b/.test(lower);

  return isStatsLine ? "" : rawText;
}

function resolveDescriptionText(product: Product, lang: "zh" | "en"): string {
  const localized = product as Product & {
    description?: string;
    Product_Description?: string;
    product_description?: string;
    productDescription?: string;
    zh?: { description?: string; customersSay?: string };
    en?: { description?: string; customersSay?: string };
  };

  const localizedCandidates = lang === "zh"
    ? [
        localized.zh?.description,
        localized.description,
        localized.Product_Description,
        localized.product_description,
        localized.productDescription,
      ]
    : [
        localized.en?.description,
        localized.Product_Description,
        localized.product_description,
        localized.productDescription,
        localized.description,
      ];
  const candidates = [
    ...localizedCandidates,
    localized[lang]?.customersSay,
    localized.customers_say,
    localized.customersSay,
  ]
    .map((value) => String(value || "").replace(/^customers\s+find\s+/i, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  for (const text of candidates) {
    const lower = text.toLowerCase();
    const comparable = lower.replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ").trim();
    const comparableName = String(product.name || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ").trim();
    const comparableBrandName = `${String(product.brand || "").toLowerCase()} ${comparableName}`.replace(/\s+/g, " ").trim();
    if (lower.includes("product description")) continue;
    if (lower.includes("generated from remote fallback")) continue;
    if (text.includes("由远端数据回退生成")) continue;
    if (comparable === comparableName || comparable === comparableBrandName) continue;
    if (lang === "zh" && !/[\u4e00-\u9fff]/.test(text)) continue;
    if (lang === "zh" && isZhTextWithHeavyEnglishLeak(text)) continue;
    if (/^rated\s+\d(?:\.\d+)?\s+out\s+of\s+5\b/i.test(text)) continue;
    if (/^backed\s+by\s+[\d,]+\s+customer\s+reviews\b/i.test(text)) continue;
    if (/^\d(?:\.\d+)?\s+\d(?:\.\d+)?\s+out\s+of\s+5\s+stars\b/i.test(text)) continue;
    if (/^\(?[\d,]+\)?\s+customer\s+reviews\b/i.test(text)) continue;
    return lang === "zh" ? localizeZhResidualEnglish(text) : text;
  }

  return "";
}

function isZhTextWithHeavyEnglishLeak(value: string): boolean {
  const text = String(value || "").trim();
  if (!text || !/[\u4e00-\u9fff]/.test(text)) return false;

  const zhCount = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const englishTokens = text.match(/[A-Za-z]{3,}/g) || [];
  if (englishTokens.length < 8) return false;

  // Allow short bilingual snippets, reject long zh fields dominated by English prose.
  return englishTokens.length * 2 > Math.max(zhCount, 1);
}

function localizeZhResidualEnglish(value: string): string {
  let text = String(value || "").trim();
  if (!text) return "";

  const replacements: Array<[RegExp, string]> = [
    [/\btravel\s+stroller\b/gi, "旅行推车"],
    [/\blightweight\b/gi, "轻便"],
    [/\bultra\s+air\b/gi, "超轻"],
    [/\bimported\b/gi, "进口"],
    [/\bcarbon\s+fiber\b/gi, "碳纤维"],
    [/\bone-?hand(?:ed)?\s+fold(?:ing)?\b/gi, "单手折叠"],
    [/\bmanual\s+and\s+parent\s+control\b/gi, "手动与家长遥控双模式"],
    [/\brealistic\s+driving\s+action\b/gi, "拟真驾驶体验"],
    [/\bperfectly\s+sized\b/gi, "尺寸适配"],
    [/\beasy\s+to\s+assemble\b/gi, "易于组装"],
    [/\badjustable\s+handlebar\s+height\b/gi, "可调节车把高度"],
    [/\bhandlebar\s+type\b/gi, "车把类型"],
    [/\bframe\s+weight\b/gi, "车架重量"],
    [/\bstroller\s+seat\s+weight\b/gi, "推车座椅重量"],
    [/\bbasket\s+weight\s+capacity\s+maximum\b/gi, "置物篮最大承重"],
    [/\bassembly\s+instructions\s+description\b/gi, "组装说明"],
    [/\bmaximum\s+weight\s+recommendation\b/gi, "建议最大承重"],
    [/\bspecification\s+met\b/gi, "符合标准"],
    [/\brear\s+facing\s+maximum\s+weight\b/gi, "后向最大承重"],
    [/\binstallation\s+type\b/gi, "安装类型"],
    [/\bimport\s+designation\b/gi, "进口标识"],
    [/\binstall\s+the\s+rear\b/gi, "安装后部"],
    [/\brear\s+wheels?\b/gi, "后轮"],
    [/\bwheels\s+onto\s+the\s+stroller\s+until\s+they\s+click\s+into\s+place\b/gi, "将后轮推入推车，直到卡扣到位"],
    [/\bsimply\s+unfold\s+the\s+stroller\s+and\s+adjust\s+the\s+canopy\s+and\s+footrest\s+as\s+needed\b/gi, "只需展开推车，并按需调整遮阳篷和脚踏"],
    [/\badult\s+assembly\s+required\b/gi, "需成人组装"],
    [/\btools\s+not\s+provided\b/gi, "不含工具"],
    [/\bno\s+tools\s+needed\b/gi, "无需工具"],
    [/\bno\s+assembly\s+required\b/gi, "无需组装"],
    [/\bother\s+special\s+features\s+of\s+the\s+product\b/gi, "产品其他特殊功能"],
    [/\brecommended\s+uses\s+for\s+product\b/gi, "推荐使用场景"],
    [/\bchildren\s+transportation\b/gi, "儿童出行"],
    [/\brecreational\s+activities\s+for\s+kids\b/gi, "儿童休闲活动"],
    [/\bkid'?s\s+recreational\s+riding\b/gi, "儿童休闲骑行"],
    [/\bkids\s+recreational\s+riding\b/gi, "儿童休闲骑行"],
    [/\bis\s+electric\b/gi, "是否电动"],
    [/\bsafety\b/gi, "安全"],
    [/\brating\b/gi, "评分"],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  return text.replace(/\s+/g, " ").trim();
}

/**
 * Age range for every surface in this view (overview row, spec tables, FAQ).
 *
 * Delegates to the shared resolver in src/lib/productAgeRange.ts, which the
 * prerender also calls. This function used to be a second, independent
 * implementation that ignored the listing's structured age fields and scraped
 * numbers out of the description with an OPTIONAL unit — so "up to 50 lbs"
 * parsed as "50+ years" on 16 strollers, and the static HTML and the hydrated
 * DOM disagreed on 191 of 196 products. One implementation, two consumers.
 */
function resolveApplicableAgeRange(product: Product, lang: "zh" | "en"): string {
  return resolveProductAgeRange(product as Parameters<typeof resolveProductAgeRange>[0], lang);
}

function resolveResourceDescription(resources: WorkerDetailResource[]): string {
  const overview = resources.find((item) => String(item?.resourceType || "").toLowerCase() === "product_overview");
  const candidates = [overview?.summary, overview?.title];
  for (const value of candidates) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    if (text.length >= 80) {
      return text;
    }
  }
  return "";
}

function resolveCuratedDetailContent(product: Product): { highlightedFeatures: string[]; productDescription: string } | null {
  const asin =
    extractAsin((product as any)?.ASIN) ||
    extractAsin((product as any)?.productId) ||
    extractAsin(product.id);
  if (!asin) return null;
  return CURATED_PRODUCT_DETAIL_CONTENT[asin] || null;
}

function resolveVerdictText(product: Product, lang: "zh" | "en"): string {
  const localizedVerdict = String(((product as Product & {
    zh?: { editorVerdict?: string };
    en?: { editorVerdict?: string };
  })[lang]?.editorVerdict) || "").trim();
  // Keep detail verdict strictly locale-driven to avoid stale top-level fallback content.
  const verdict = localizedVerdict;
  const customersSay = resolveCustomersSay(product, lang);
  const isVerdictPlaceholder = isPlaceholderVerdict(verdict);

  if (!isVerdictPlaceholder && verdict) {
    return lang === "zh" ? localizeZhResidualEnglish(verdict) : verdict;
  }
  
  if (customersSay) {
    return lang === "zh" ? localizeZhResidualEnglish(customersSay) : customersSay;
  }
  
  // Return empty string - no placeholder text for SEO health
  return "";
}

function extractAsin(value: unknown): string {
  const raw = String(value || "").trim();
  const match = raw.match(/[A-Z0-9]{10}/i);
  return match ? match[0].toLowerCase() : "";
}

function getVideoRenderType(url: string): "direct" | "hls" | "embed" | "none" {
  const normalized = String(url || "").trim().toLowerCase();
  if (!normalized) return "none";
  if (/\.m3u8(\?|#|$)/.test(normalized)) return "none";
  if (/\.(mp4|webm|ogg)(\?|#|$)/.test(normalized)) return "direct";
  if (/youtube\.com|youtu\.be|vimeo\.com/.test(normalized)) return "embed";
  return "embed";
}

function isUnsupportedVideoUrl(url: string) {
  return /\.m3u8(\?|#|$)/i.test(String(url || "").trim());
}

function isLikelyVideoUrl(url: string): boolean {
  const normalized = String(url || "").trim().toLowerCase();
  if (!normalized) return false;
  if (/youtube\.com|youtu\.be|vimeo\.com/.test(normalized)) return true;
  return /\.(mp4|webm|ogg|m3u8)(\?|#|$)/.test(normalized);
}

function normalizeDetailCategoryId(product: Product): string {
  const explicit = String((product as any)?.categoryId || "").trim();
  if (explicit) return explicit;

  switch (product.category) {
    case "balance":
      return "balance_bike";
    case "bicycle":
      return "kids_bikes";
    case "scooter":
      return "scooters";
    case "electric_car":
      return "electric_vehicles";
    case "tricycle":
      return "kids_tricycles";
    case "safety_seat":
      return "car_seat";
    case "stroller":
    default:
      return "stroller";
  }
}

function cleanVisibleFieldText(value: unknown) {
  return cleanVisibleSourceText(value)
    .replace(/^editor\s+verdict\s*[:：-]\s*/i, "")
    .replace(/\s*\(\s*Features\[\d+\]\s*\)\s*/gi, " ")
    .replace(/\s*\(\s*Product\s+Feature\s*\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatSpecKey(key: string, lang: "zh" | "en") {
  const label = getSpecFieldLabel(key, lang);
  return lang === "zh" ? localizeZhResidualEnglish(label) : label;
}

function formatSpecValue(value: unknown, rawKey: string, lang: "zh" | "en"): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) {
    return value.map((item) => formatSpecValue(item, rawKey, lang)).filter(Boolean).join(", ");
  }
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, entryValue]) => {
        const nestedValue = formatSpecValue(entryValue, key, lang);
        if (!isMeaningfulStructuredValue(nestedValue)) return "";
        return `${formatSpecKey(key, lang)}: ${nestedValue}`;
      })
      .filter((item) => item.trim())
      .join(" | ");
  }

  const key = toSpecKey(rawKey);
  const text = cleanVisibleFieldText(value);
  if (!text) return "";
  const normalized = normalizeSpecDisplayValue(text, key, lang);
  return lang === "zh" ? localizeZhResidualEnglish(normalized) : normalized;
}

function resolveFeatureList(product: Product, lang: "zh" | "en"): string[] {
  const localizedProduct = product as Product & {
    zh?: { features?: unknown[] };
    en?: { features?: unknown[] };
    features?: unknown[];
  };

  const candidates = lang === "zh"
    ? [localizedProduct.zh?.features, localizedProduct.features]
    : [localizedProduct.en?.features, localizedProduct.features];

  for (const candidate of candidates) {
    if (!Array.isArray(candidate)) continue;
    // English records must not carry Chinese labels. Three records were keyed
    // in with Chinese feature text in the English record ("可折叠设计",
    // "五点式安全带"), and the English page would print them verbatim. The
    // prerendered detail page drops these too — this is the hydrated half of the
    // same rule, so the DOM does not change when the bundle takes over.
    const values = candidate
      .map((item) => cleanVisibleFieldText(item))
      .filter(Boolean)
      .filter((value) => lang === "zh" || !containsCjk(value));
    if (values.length > 0) {
      return values;
    }
  }

  return [];
}

function buildBasicInfoSections(sourceProduct: Product, displayProduct: Product, lang: "zh" | "en", applicableAgeRange: string) {
  const richProduct = displayProduct as Product & {
    Product_Specifications?: Record<string, unknown>;
    Category_Attributes?: Record<string, unknown>;
    Product_Display_Fields?: Record<string, { value?: unknown; source?: unknown }>;
    classification?: Record<string, unknown>;
    categoryAttributes?: Record<string, unknown>;
    featureCards?: Array<{ featureLabel?: unknown; featureValue?: unknown; featureEvidence?: unknown }>;
    specsText?: string;
  };
  const specs = richProduct.Product_Specifications || {};
  const sectionOrder = [
    "Measurements",
    "Features_Specs",
    "Materials_Care",
    "User_Guide",
    "Features",
  ];
  const sectionLabels: Record<string, { zh: string; en: string }> = {
    Measurements: { zh: "尺寸与重量", en: "Measurements" },
    Features_Specs: { zh: "功能规格", en: "Features Specs" },
    Materials_Care: { zh: "材质与护理", en: "Materials & Care" },
    User_Guide: { zh: "使用指南", en: "User Guide" },
    Features: { zh: "核心亮点", en: "Top Features" },
  };

  const sections = sectionOrder
    .map((sectionKey) => {
      if (sectionKey === "Features") {
        const featureRows = resolveFeatureList(sourceProduct, lang);
        if (featureRows.length === 0) return null;

        return {
          key: sectionKey,
          label: sectionLabels[sectionKey]?.zh || sectionLabels[sectionKey]?.en || (lang === "zh" ? "核心亮点" : "Top Features"),
          labelEn: sectionLabels[sectionKey]?.en || "Top Features",
          rows: featureRows.map((value, index) => ({
            label: lang === "zh" ? "核心亮点" : "Top Features",
            value,
          })),
        };
      }

      const sectionValue = specs[sectionKey];
      if (!sectionValue || typeof sectionValue !== "object") return null;

      let rows = Object.entries(sectionValue as Record<string, unknown>)
        .map(([key, value]) => ({
          rawKey: key,
          label: formatSpecKey(key, lang),
          value: ["age_range", "age_range_description", "recommended_age"].includes(toSpecKey(key))
            ? applicableAgeRange
            : formatSpecValue(value, key, lang),
        }))
        .filter((item) => item.value);

      if (sectionKey === "Item_Details") {
        rows = rows.filter((item) => !/^(title|标题)$/i.test(String(item.label || "").trim()));
      }

      if (!rows.length) return null;

      return {
        key: sectionKey,
        label: sectionLabels[sectionKey]?.zh || sectionLabels[sectionKey]?.en || formatSpecKey(sectionKey, lang),
        labelEn: sectionLabels[sectionKey]?.en || formatSpecKey(sectionKey, lang),
        rows,
      };
    })
    .filter(Boolean) as Array<{
      key: string;
      label: string;
      labelEn: string;
      rows: Array<{ label: string; value: string }>;
    }>;

  if (sections.length > 0) {
    return sections;
  }

  const fallbackSections: Array<{
    key: string;
    label: string;
    labelEn: string;
    rows: Array<{ label: string; value: string }>;
  }> = [];

  const fallbackRowsFromObject = (value: Record<string, unknown>) =>
    Object.entries(value)
      .map(([key, itemValue]) => ({
        label: formatSpecKey(key, lang),
        value: formatSpecValue(itemValue, key, lang),
      }))
      .filter((item) => item.value);

  const categoryAttributesRows = fallbackRowsFromObject(richProduct.Category_Attributes || {});
  if (categoryAttributesRows.length > 0) {
    fallbackSections.push({
      key: "Category_Attributes",
      label: lang === "zh" ? "类目属性" : "Category Attributes",
      labelEn: "Category Attributes",
      rows: categoryAttributesRows,
    });
  }

  const displayFieldRows = Object.entries(richProduct.Product_Display_Fields || {})
    .map(([key, field]) => ({
      label: formatSpecKey(key, lang),
      value: ["age_range", "age_range_description", "recommended_age"].includes(toSpecKey(key))
        ? applicableAgeRange
        : formatSpecValue(field?.value, key, lang),
    }))
    .filter((item) => item.value);

  if (displayFieldRows.length > 0) {
    fallbackSections.push({
      key: "Product_Display_Fields",
      label: lang === "zh" ? "展示字段" : "Display Fields",
      labelEn: "Display Fields",
      rows: displayFieldRows,
    });
  }

  const classificationRows = fallbackRowsFromObject(richProduct.classification || {});
  if (classificationRows.length > 0) {
    fallbackSections.push({
      key: "classification",
      label: lang === "zh" ? "分类特征" : "Classification",
      labelEn: "Classification",
      rows: classificationRows,
    });
  }

  const rawCategoryAttributeRows = fallbackRowsFromObject(richProduct.categoryAttributes || {});
  if (rawCategoryAttributeRows.length > 0) {
    fallbackSections.push({
      key: "categoryAttributes",
      label: lang === "zh" ? "原始类目属性" : "Raw Category Attributes",
      labelEn: "Raw Category Attributes",
      rows: rawCategoryAttributeRows,
    });
  }

  const featureCardsRows = (richProduct.featureCards || [])
    .map((card, index) => {
      const label = cleanVisibleFieldText(card.featureLabel || card.featureValue) || `${lang === "zh" ? "特征" : "Feature"} ${index + 1}`;
      const value = cleanVisibleFieldText(card.featureEvidence || card.featureValue || card.featureLabel);
      return {
        label,
        value,
      };
    })
    .filter((item) => item.value);

  if (featureCardsRows.length > 0) {
    fallbackSections.push({
      key: "featureCards",
      label: lang === "zh" ? "关键特性" : "Key Features",
      labelEn: "Key Features",
      rows: featureCardsRows,
    });
  }

  const specsText = String(richProduct.specsText || "").trim();
  if (fallbackSections.length === 0 && specsText) {
    fallbackSections.push({
      key: "specsText",
      label: lang === "zh" ? "规格摘要" : "Specs Summary",
      labelEn: "Specs Summary",
      rows: [{ label: lang === "zh" ? "摘要" : "Summary", value: specsText }],
    });
  }

  if (fallbackSections.length === 0) {
    const topLevelRows = [
      { label: lang === "zh" ? "品牌" : "Brand", value: cleanVisibleFieldText(displayProduct.brand) },
      { label: lang === "zh" ? "类目" : "Category", value: cleanVisibleFieldText(displayProduct.category) },
      { label: lang === "zh" ? "适龄范围" : "Age Range", value: applicableAgeRange },
      { label: lang === "zh" ? "重量" : "Weight", value: cleanVisibleFieldText(displayProduct.weight) },
      { label: lang === "zh" ? "材质" : "Material", value: formatSpecValue(displayProduct.material, "material", lang) },
      { label: lang === "zh" ? "刹车/约束" : "Brake / Restraint", value: formatSpecValue(displayProduct.brakeType, "brake", lang) },
      { label: lang === "zh" ? "轮胎" : "Tire Type", value: formatSpecValue(displayProduct.tireType, "tire_type", lang) },
      { label: lang === "zh" ? "合规" : "Compliance", value: cleanVisibleFieldText(displayProduct.compliance) },
    ].filter((item) => item.value);

    if (topLevelRows.length > 0) {
      fallbackSections.push({
        key: "top_level_specs",
        label: lang === "zh" ? "基础规格" : "Basic Specs",
        labelEn: "Basic Specs",
        rows: topLevelRows,
      });
    }
  }

  if (fallbackSections.length === 0) {
    const minimalRows = [
      { label: lang === "zh" ? "产品编号" : "Product ID", value: String(displayProduct.id || "").trim() },
      { label: lang === "zh" ? "名称" : "Name", value: (() => {
        const p = displayProduct as Product & { zh?: { name?: string }; name?: string };
        const zhName = String(p.zh?.name || "").trim();
        // In zh mode prefer the real localized product name when it actually
        // carries Chinese; otherwise keep the (already zh-fallback) display name.
        return lang === "zh" && /[一-鿿]/.test(zhName) ? zhName : String(p.name || "").trim();
      })() },
      { label: lang === "zh" ? "品牌" : "Brand", value: String(displayProduct.brand || "").trim() },
      { label: lang === "zh" ? "类目" : "Category", value: String(displayProduct.category || "").trim() },
    ].filter((item) => item.value);

    if (minimalRows.length > 0) {
      fallbackSections.push({
        key: "minimal_identity",
        label: lang === "zh" ? "基础信息" : "Basic Info",
        labelEn: "Basic Info",
        rows: minimalRows,
      });
    }
  }

  return fallbackSections;
}

function cleanEvidenceSource(value: unknown) {
  const text = cleanVisibleSourceText(value);
  if (/^Features\[\d+\]$/i.test(text)) return "";
  if (/^Product\s+Feature$/i.test(text)) return "";
  if (text === "产品特性") return "";
  return text;
}

function normalizeReadableText(value: unknown): string {
  return String(value || "")
    .replace(/\s+/g, " ")
    .replace(/[|·]+/g, ". ")
    .replace(/([:;,.!?])(\S)/g, "$1 $2")
    .replace(/\s+([,.;!?])/g, "$1")
    .replace(/^[-•\d.)\s]+/, "")
    .trim();
}

function paragraphizeDescription(value: unknown): string[] {
  const normalized = normalizeReadableText(value);
  if (!normalized) return [];

  // Split before shouting-style feature headers like "LONG BATTERY LIFE:".
  const withHeaderBreaks = normalized
    .replace(/([.!?。！？])\s+([A-Z][A-Z0-9&()/'\-\s]{4,}:)/g, "$1\n\n$2")
    .replace(/\s+([A-Z][A-Z0-9&()/'\-\s]{4,}:)/g, "\n\n$1");

  const chunks = withHeaderBreaks
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (chunks.length > 1) {
    return chunks;
  }

  const sentences = normalized
    .split(/(?<=[.!?。！？])\s+/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (sentences.length <= 2) {
    return chunks;
  }

  const grouped: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    grouped.push(sentences.slice(i, i + 2).join(" "));
  }
  return grouped;
}

function toFeatureCandidates(value: string): string[] {
  const text = normalizeReadableText(value);
  if (!text) return [];

  return text
    .split(/\s*\|\s*|\s*\n+\s*|\s*•\s*|\s*\u2022\s*|\s*(?<=\.)\s+(?=[A-Z\u4e00-\u9fff])/g)
    .map((item) => normalizeReadableText(item))
    .filter(Boolean);
}

type StructuredSectionRow = {
  rawKey: string;
  label: string;
  value: string;
};

type StructuredSection = {
  key: string;
  label: string;
  labelEn: string;
  rows: StructuredSectionRow[];
};

const MIN_MEANINGFUL_DETAIL_TEXT_LENGTH = 12;

function isMeaningfulStructuredValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.some((item) => isMeaningfulStructuredValue(item));
  if (typeof value === "object") return Object.values(value as Record<string, unknown>).some((item) => isMeaningfulStructuredValue(item));
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return false;
  if (/^[-–—]+$/.test(text)) return false;
  return !/^(n\/?a|na|none|null|undefined|unknown|待补充|tbd)$/i.test(text);
}

function buildStructuredRows(record: Record<string, unknown>, lang: "zh" | "en", applicableAgeRange: string): StructuredSectionRow[] {
  return Object.entries(record)
    .map(([key, value]) => ({
      rawKey: key,
      label: formatSpecKey(key, lang),
      value: ["age_range", "age_range_description", "recommended_age"].includes(toSpecKey(key))
        ? applicableAgeRange
        : formatSpecValue(value, key, lang),
    }))
    .filter((item) => isMeaningfulStructuredValue(item.value));
}

function resolveStructuredProductDescription(product: Product, lang: "zh" | "en"): string {
  const localized = product as Product & {
    zh?: { Product_Description?: string; description?: string };
    en?: { Product_Description?: string; description?: string };
    product_description?: string;
    productDescription?: string;
  };
  const candidates = lang === "zh"
    ? [
        localized.zh?.Product_Description,
        localized.zh?.description,
        localized.Product_Description,
        localized.description,
        localized.product_description,
        localized.productDescription,
      ]
    : [localized.en?.Product_Description, localized.Product_Description, localized.en?.description, localized.description];

  const normalizedName = String(product.name || "").replace(/\s+/g, " ").trim().toLowerCase();

  for (const candidate of candidates) {
    const text = normalizeReadableText(candidate);
    if (!isMeaningfulStructuredValue(text)) continue;
    if (lang === "zh" && !/[\u4e00-\u9fff]/.test(text)) continue;
    if (lang === "zh" && isZhTextWithHeavyEnglishLeak(text)) continue;
    const normalizedText = text.toLowerCase();
    if (normalizedText === normalizedName) continue;
    if (normalizedText.includes("generated from remote fallback")) continue;
    if (text.length < 24) continue;
    return lang === "zh" ? localizeZhResidualEnglish(text) : text;
  }

  return "";
}

function resolveStructuredFeatureRows(product: Product, lang: "zh" | "en"): string[] {
  const localized = product as Product & {
    zh?: { features?: unknown[] };
    en?: { features?: unknown[] };
  };
  const featureCandidates = lang === "zh"
    ? [localized.zh?.features, product.features]
    : [localized.en?.features, product.features];

  for (const candidate of featureCandidates) {
    if (!Array.isArray(candidate)) continue;
    const expanded = candidate.flatMap((item) => toFeatureCandidates(cleanVisibleFieldText(item)));
    const cleaned = Array.from(
      new Set(
        expanded
          .map((item) => normalizeReadableText(item))
          .filter((item) => isMeaningfulStructuredValue(item) && !/^[\d\s.-]+$/.test(item) && item.length >= 12)
      )
    );
    if (cleaned.length > 0) return cleaned;
  }

  return [];
}

function buildStructuredSpecificationSections(product: Product, lang: "zh" | "en", applicableAgeRange: string): StructuredSection[] {
  const richProduct = product as Product & {
    Product_Specifications?: Record<string, Record<string, unknown>>;
  };
  const specs = richProduct.Product_Specifications || {};
  const sectionOrder = [
    "Measurements",
    "Features_Specs",
    "Materials_Care",
    "Item_Details",
    "User_Guide",
  ];
  const sectionLabels: Record<string, { zh: string; en: string }> = {
    Measurements: { zh: "尺寸与重量", en: "Measurements" },
    Features_Specs: { zh: "功能规格", en: "Features Specs" },
    Materials_Care: { zh: "材质与护理", en: "Materials Care" },
    Item_Details: { zh: "产品细节", en: "Item Details" },
    User_Guide: { zh: "使用指南", en: "User Guide" },
  };

  return sectionOrder
    .map((key) => {
      const section = specs[key];
      if (!section || typeof section !== "object") return null;
      const rows = buildStructuredRows(section, lang, applicableAgeRange);
      if (rows.length === 0) return null;
      return {
        key,
        label: lang === "zh" ? sectionLabels[key].zh : sectionLabels[key].en,
        labelEn: sectionLabels[key].en,
        rows,
      } satisfies StructuredSection;
    })
    .filter(Boolean) as StructuredSection[];
}

function localizeScoringText(rawValue: string, lang: "zh" | "en"): string {
  const text = String(rawValue || "").trim();
  if (!text || lang !== "zh") return text;

  const replacements: Array<[RegExp, string]> = [
    [/\bSafety\s*First\b/gi, "安全优先"],
    [/\bSafety\b/gi, "安全"],
    [/\bRiding\s*Comfort\b/gi, "骑行舒适"],
    [/\bLight\s*&\s*Easy\b/gi, "轻便易用"],
    [/\bFeature\b/gi, "舒适信号"],
    [/Check\s+compliance\s+and\s+restraint\s+details\s+first,\s*then\s+evaluate\s+structural\s+stability\.?/gi, "优先核对合规与约束信息，再评估结构稳定性。"],
    [/Focus\s+on\s+seat\s+support,\s*wheel\s+setup,\s*and\s+whether\s+the\s+(?:feature|舒适信号)\s+set\s+matches\s+daily\s+usage\.?/gi, "关注座椅支撑、轮组配置，以及功能组合是否匹配日常使用。"],
    [/Focus\s*on\s*seat\s*support[^.!?。！？]*matches\s*daily\s*usage\.?/gi, "关注座椅支撑、轮组配置，以及功能组合是否匹配日常使用。"],
    [/Focus\s+on\s+seat\s+support[^\n]*set\s+matches\s+daily\s+usage\.?/gi, "关注座椅支撑、轮组配置，以及功能组合是否匹配日常使用。"],
    [/Focus\s+on\s+seat\s+support[\s\S]{0,120}?daily\s+usage\.?/gi, "关注座椅支撑、轮组配置，以及功能组合是否匹配日常使用。"],
    [/Weight\s+and\s+fold\s+convenience\s+matter\s+most\s+for\s+commuting\s+and\s+travel-heavy\s+families\.?/gi, "通勤与高频出行家庭更应关注重量与折叠便利性。"],
    [/\bCompliance\s*:/gi, "合规："],
    [/\bHarness\s*type\s*:/gi, "安全带类型："],
    [/\bWheel\s*size\s*:/gi, "轮径："],
    [/\bComfort\s*signals\s*:/gi, "舒适信号："],
    [/\bItem\s*weight\s*:/gi, "商品重量："],
    [/\bUser\s*rating\s*baseline\s*:/gi, "用户评分基线："],
    [/\bBuilt\s+For\s+Young\s+Riders\b/gi, "为年轻骑行者设计"],
    [/\bDesigned\s+For\s+Beginners\b/gi, "为初学者设计"],
    [/This\s+Bike\s+Includes\s+Training\s+Wheels\s+For\s+Balance\s+And\s+An\s+Adjustable\s+Seat\s+To\s+Grow\s+With\s+Your\s+Child\.?/gi, "该车型配备辅助轮以帮助平衡，并提供可调节座椅，适配孩子成长阶段。"],
    [/GLOW\s+WHEEL\s*:/gi, "发光轮："],
    [/\bGLOW\s+WHEEL\b/gi, "发光轮"],
    [/Cool\s+Colorful\s+Lighted\s+4\s+Wheels\s+Are\s+More\s+Eye\s+Catching\s+To\s+Make\s+Babies\s+More\s+Interested;?\s*Inspires\s+Their\s+Curiosity\.?/gi, "炫彩发光四轮更吸睛，能更好吸引宝宝兴趣并激发好奇心。"],
    [/GLOW\s*WHEEL\s*:\s*Cool\s*Colorful\s*Lighted\s*4\s*Wheels\s*Are\s*More\s*Eye\s*Catching\s*To\s*Make\s*Babies\s*More\s*Interested;?\s*Inspires\s*Their\s*Curiosity\.?\s*Bring\s*More\s*Fun\s*To\s*Your\s*Baby\.?\s*No\s*Extra\s*Energy\s*Supply\s*Required\.?/gi, "发光轮：炫彩发光四轮更吸睛，更能吸引宝宝兴趣并激发好奇心，为宝宝带来更多乐趣，无需额外供能。"],
    [/Bring\s+More\s+Fun\s+To\s+Your\s+Baby\.?/gi, "为宝宝带来更多乐趣。"],
    [/No\s+Extra\s+Energy\s+Supply\s+Required\.?/gi, "无需额外供能。"],
    [/No\s*Extra\s*Energy\s*Supply\s*Required/gi, "无需额外供能"],
    [/Cool\s*Colorful\s*Lighted\s*4\s*Wheels\s*Are\s*More\s*Eye\s*Catching\s*To\s*Make\s*Babies\s*More\s*Interested/gi, "炫彩发光四轮更吸睛，更能吸引宝宝兴趣"],
    [/Inspires\s*Their\s*Curiosity/gi, "激发宝宝好奇心"],
    [/\bAdjustable\s+straps\b/gi, "可调节绑带"],
    [/\bOne-?hand(?:ed)?\s+folding\s+mechanism\b/gi, "单手折叠机构"],
    [/\bUV-?protective\s+canopy\b/gi, "防紫外线遮阳篷"],
    [/\bAmple\s+storage\s+space\b/gi, "充足收纳空间"],
    [/\bSpacious\s+under-?seat\s+basket\b/gi, "宽敞座下置物篮"],
    [/\bNo\s+organizer\b/gi, "无收纳包"],
    [/\bNo\s+cushion\b/gi, "无坐垫"],
    [/\bCollapsible\b/gi, "可折叠"],
    [/Carbon\s+Fiber/gi, "碳纤维"],
    [/\bImported\b/gi, "进口"],
    [/GLOW\s+REAR\s+WHEEL:\s*Colorful\s+Lighted\s+Rear\s+Wheels\s+Are\s+More\s+Eye\s+Catching\s+To\s+Make\s+Babies\s+More\s+Interested;\s*Inspires\s+Their\s+Curiosity\.?\s*Bring\s+More\s+Fun\s+To\s+Your\s+Baby\.?\s*No\s+Batteries\s+Required\.?/gi, "彩色发光后轮：后轮更醒目，更能吸引宝宝兴趣，激发好奇心，带来更多玩乐体验，无需电池。"],
    [/Colorful\s+Lighted\s+Rear\s+Wheels\s+Are\s+More\s+Eye\s+Catching\s+To\s+Make\s+Babies\s+More\s+Interested;\s*Inspires\s+Their\s+Curiosity\.?/gi, "彩色发光后轮更醒目，更能吸引宝宝兴趣并激发好奇心。"],
    [/No\s+Batteries\s+Required\.?/gi, "无需电池。"],
    [/\bUnknown\b/gi, "未知"],
    [/\bWeight\b/gi, "重量"],
    [/\bRating\b/gi, "评分"],
    [/\bSAFETY\b/g, "安全"],
    [/\bRATING\b/g, "评分"],
    [/\bInch\b/gi, "英寸"],
    [/\blbs\b/gi, "磅"],
  ];

  let localized = text;
  for (const [pattern, replacement] of replacements) {
    localized = localized.replace(pattern, replacement);
  }
  return localizeZhResidualEnglish(localized.replace(/\s+/g, " ").trim());
}

function resolveStructuredScoringStandards(product: Product, lang: "zh" | "en") {
  return (product.scoringStandards || [])
    .map((standard) => ({
      key: String(standard.key || "").trim(),
      label: localizeScoringText(String(standard.label || "").trim(), lang),
      parentTip: localizeScoringText(cleanVisibleFieldText(standard.parentTip), lang),
      evidence: (standard.evidence || [])
        .map((item) => ({
          source: localizeScoringText(cleanEvidenceSource(item.source), lang),
          text: localizeScoringText(cleanVisibleFieldText(item.text), lang),
        }))
        .filter((item) => isMeaningfulStructuredValue(item.text) && item.text.length >= MIN_MEANINGFUL_DETAIL_TEXT_LENGTH),
    }))
    .map((item) => ({
      ...item,
      parentTip: item.parentTip.length >= MIN_MEANINGFUL_DETAIL_TEXT_LENGTH ? item.parentTip : "",
    }))
    .filter((item) => isMeaningfulStructuredValue(item.parentTip) || item.evidence.length > 0);
}

function extractDirectVideoUrls(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === "string") {
    return /\.mp4(\?|#|$)/i.test(value.trim()) ? [value.trim()] : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => extractDirectVideoUrls(item));
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return [
      record.Video_URL,
      record.videoUrl,
      record.video_url,
      record.url,
      record.Local_Video_Path,
      record.Local_Video_Paths,
    ].flatMap((item) => extractDirectVideoUrls(item));
  }
  return [];
}

interface DetailedProductViewProps {
  product: Product;
  onClose: () => void;
  isAdmin?: boolean;
  onOpenAdminProductEditor?: (product: Product) => void;
  lang: "zh" | "en";
  activeStandardDimension: string | null;
  setActiveStandardDimension: (dim: string | null) => void;
  previousTab?: string;
  cmsSettings?: CMSSettings | null;
}

export default function DetailedProductView({
  product,
  onClose,
  isAdmin = false,
  onOpenAdminProductEditor,
  lang,
  previousTab,
  cmsSettings
}: DetailedProductViewProps) {
  // Rule set v1: detail textual blocks must come from product data model fields first.
  // This prevents runtime drift from remote overlays and keeps rendering deterministic.
  const displayProduct = translateProduct(product, lang);
  // Brand is overruled once, here, so every surface in this view (overview row,
  // spec fallbacks, header chip, JSON-LD) reads one value. 54 records store a
  // brand clipped to its first word ("Radio" for Radio Flyer); the shared
  // resolver only applies a correction that the record proves about itself, and
  // the prerender calls the same function, so the static and hydrated pages
  // cannot disagree. `translateProduct` omits brand on its zh path, hence the
  // fallback to the raw record.
  const resolvedBrand = resolveProductBrand(
    product as Parameters<typeof resolveProductBrand>[0],
    String(displayProduct.brand || product.brand || "").trim(),
  );
  if (resolvedBrand && resolvedBrand !== displayProduct.brand) {
    displayProduct.brand = resolvedBrand;
  }
  // The outbound "check price" link. It only appears once an Amazon
  // Associates tracking id is configured (CMS settings, or the build-time
  // environment default), so a site without one ships no affiliate link at
  // all rather than a link that earns nothing.
  const amazonTag = resolveAmazonTag(cmsSettings as any, import.meta.env as any);
  const amazonUrl = amazonAffiliateUrl(
    { id: product.id, imageUrl: (product as any).imageUrl, source: (product as any).source },
    amazonTag,
  );
  // Visible/product title (H1, breadcrumb, FAQ, schema name, video title):
  // in zh mode surface the real localized product name (zh.name first segment,
  // per the card convention); in en mode keep the generic "brand + category"
  // title so the EN prerender and SPA stay in parity and the SEO <title>
  // (set separately in App.tsx) remains the single source of truth.
  const displayTitle = lang === "zh"
    ? getProductSkuTitle(displayProduct, "zh")
    : getProductDisplayTitle(displayProduct, "en");
  const [liveCmsLocalized, setLiveCmsLocalized] = useState({
    zh: { description: "", editorVerdict: "" },
    en: { description: "", editorVerdict: "" },
  });
  const [detailResources, setDetailResources] = useState<WorkerDetailResource[]>([]);
  const verdictText = resolveVerdictText(displayProduct, lang);
  const descriptionText = resolveDescriptionText(displayProduct, lang);
  const imageSet = resolveProductImages(displayProduct);
  const applicableAgeRange = resolveApplicableAgeRange(product, lang);
  // FAQ parity with the prerendered static HTML (P1 SEO): same shared builder,
  // same questions, so crawlers see identical content before and after hydration.
  const productFaqs = buildProductFaqsFromDisplayFields(
    displayTitle,
    (product as Product & { Product_Display_Fields?: Record<string, { value?: unknown }> }).Product_Display_Fields,
    Number(product.price) > 0 ? Number(product.price) : null,
    (product as Product & {
      Product_Specifications?: {
        Measurements?: Record<string, unknown>;
        Features_Specs?: Record<string, unknown>;
        Item_Details?: Record<string, unknown>;
        User_Guide?: Record<string, unknown>;
      };
    }).Product_Specifications,
  );
  const structuredDescriptionText = resolveStructuredProductDescription(displayProduct, lang);
  const structuredDescriptionParagraphs = paragraphizeDescription(structuredDescriptionText);
  const structuredFeatureRows = resolveStructuredFeatureRows(displayProduct, lang);
  const structuredSpecSections = buildStructuredSpecificationSections(displayProduct, lang, applicableAgeRange);
  const visibleStructuredSpecSections = structuredSpecSections
    .map((section) => ({
      ...section,
      rows: section.rows.filter((row) => isMeaningfulStructuredValue(row?.value)),
    }))
    .filter((section) => section.rows.length > 0);
  const structuredScoringStandards = resolveStructuredScoringStandards(displayProduct, lang);
  const categoryAttributeRows = buildStructuredRows(
    (((displayProduct as Product & { Category_Attributes?: Record<string, unknown> }).Category_Attributes) || {}),
    lang,
    applicableAgeRange
  );
  const hasTopLevelCategoryValue = isMeaningfulStructuredValue(String(displayProduct.categoryId || displayProduct.category || "").trim());
  const hasTopLevelAgeRangeValue = isMeaningfulStructuredValue(applicableAgeRange);

  const modelGalleryImages = Array.from(
    new Set(
      [
        normalizeMediaUrl(displayProduct.imageUrl),
        ...(displayProduct.galleryUrls || []).map((item) => normalizeMediaUrl(item)),
        ...(displayProduct.productImageUrls || []).map((item) => normalizeMediaUrl(item)),
        ...(((displayProduct.images?.gallery || []).map((item) => normalizeMediaUrl(item?.url)))),
        ...(((displayProduct.images?.all || []).map((item) => normalizeMediaUrl(item?.url)))),
        normalizeMediaUrl(displayProduct.images?.cover?.url),
      ].filter(Boolean)
    )
  );

  const modelFeatureImages = Array.from(
    new Set(
      [
        ...(displayProduct.featureImageUrls || []).map((item) => normalizeMediaUrl(item)),
        ...(((displayProduct.images?.feature || []).map((item) => normalizeMediaUrl(item?.url)))),
      ].filter(Boolean)
    )
  );

  const galleryImagesToRender = modelGalleryImages.length > 0 ? modelGalleryImages : imageSet.allImageUrls.filter(Boolean);
  const featureImagesToRender = modelFeatureImages.length > 0 ? modelFeatureImages : imageSet.featureUrls.filter(Boolean);
  const hasGalleryImages = galleryImagesToRender.length > 0;
  const weightText = Number.isFinite(Number(displayProduct.weight)) && Number(displayProduct.weight) > 0
    ? `${Number(displayProduct.weight).toFixed(2).replace(/\.00$/, "")} ${lang === "zh" ? "公斤" : "kg"}`
    : "";
  const resourceVideoAssets = detailResources
    .flatMap((resource) => {
      const type = String(resource?.resourceType || "").toLowerCase();
      const fromList = Array.isArray(resource?.videoUrls) ? resource.videoUrls : [];
      const fromResourceUrl = (type.includes("video") || isLikelyVideoUrl(String(resource?.resourceUrl || ""))) && resource?.resourceUrl
        ? [resource.resourceUrl]
        : [];
      const urls = [...fromList, ...fromResourceUrl]
        .map((item) => normalizeMediaUrl(item))
        .filter((item) => item && isLikelyVideoUrl(item) && !isUnsupportedVideoUrl(item));
      return urls.map((url, index) => ({
        url,
        title: String(resource?.title || `resource-video-${index + 1}`).trim(),
      }));
    })
    .filter((item, index, list) => list.findIndex((next) => next.url === item.url) === index);

  const rawProductMp4Assets = [
    ...extractDirectVideoUrls((product as any)?.Product_Videos_MP4),
    ...extractDirectVideoUrls((product as any)?.Product_Videos_Detail),
    ...extractDirectVideoUrls((displayProduct as any)?.Product_Videos_MP4),
    ...extractDirectVideoUrls((displayProduct as any)?.Product_Videos_Detail),
  ].map((url, index) => ({
    url: normalizeMediaUrl(url),
    title: `mp4-video-${index + 1}`,
  })).filter((item) => Boolean(item.url));

  const videoAssets = [
    ...rawProductMp4Assets,
    product.videoUrl ? { url: normalizeMediaUrl(product.videoUrl), title: "primary-video" } : null,
    ...((product.videos || []).map((item, index) => ({
      url: normalizeMediaUrl(item?.url),
      title: String(item?.title || `video-${index + 1}`).trim(),
    }))),
    ...resourceVideoAssets,
  ]
    .filter((item): item is { url: string; title: string } => Boolean(item?.url) && /\.mp4(\?|#|$)/i.test(item.url))
    .filter((item, index, list) => list.findIndex((candidate) => candidate.url === item.url) === index);
  const firstVideoUrl = videoAssets[0]?.url || "";
  const [activeVideoUrl, setActiveVideoUrl] = useState<string>(videoAssets[0]?.url || "");
  const videoUrl = activeVideoUrl || firstVideoUrl;
  const videoRenderType = getVideoRenderType(videoUrl);
  const hasVideo = videoRenderType !== "none";
  const hasFeatureImages = featureImagesToRender.length > 0;
  const hasAnyMedia = hasGalleryImages || hasFeatureImages || hasVideo;
  const availableMediaTabs: Array<"gallery" | "feature" | "video"> = [
    ...(hasGalleryImages ? ["gallery" as const] : []),
    ...(hasFeatureImages ? ["feature" as const] : []),
    ...(hasVideo ? ["video" as const] : []),
  ];
  const [activeMediaTab, setActiveMediaTab] = useState<"gallery" | "feature" | "video">("gallery");
  const getBackLabel = () => {
    if (lang === "zh") {
      switch (previousTab) {
        case "products":
          return "返回产品中心";
        case "evaluations":
          return "返回评测中心";
        case "guides":
          return "返回选购指南";
        case "news":
          return "返回全球资讯";
        case "home":
          return "返回首页";
        default:
          return "返回产品中心";
      }
    } else {
      switch (previousTab) {
        case "products":
          return "Back to Products";
        case "evaluations":
          return "Back to Evaluations";
        case "guides":
          return "Back to Buyer's Guide";
        case "news":
          return "Back to Global News";
        case "home":
          return "Back to Home";
        default:
          return "Back to Products";
      }
    }
  };

  React.useEffect(() => {
    if (!hasAnyMedia) return;
    if (!availableMediaTabs.includes(activeMediaTab)) {
      setActiveMediaTab(availableMediaTabs[0]);
    }
  }, [product.id, hasAnyMedia, activeMediaTab, availableMediaTabs]);

  React.useEffect(() => {
    setActiveVideoUrl(firstVideoUrl);
  }, [product.id, firstVideoUrl]);

  React.useEffect(() => {
    let disposed = false;

    const loadDetailResources = async () => {
      const categoryId = normalizeDetailCategoryId(product);
      const productId = String((product as any)?.productId || product.id || "").trim();
      if (!categoryId || !productId) {
        if (!disposed) setDetailResources([]);
        return;
      }

      try {
        const query = new URLSearchParams({
          categoryId,
          productId,
          page: "1",
          pageSize: "60",
        });
        const response = await fetch(`/api/v2/resources?${query.toString()}`, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          if (!disposed) setDetailResources([]);
          return;
        }
        const payload = await response.json().catch(() => null);
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        if (!disposed) {
          setDetailResources(rows);
        }
      } catch {
        if (!disposed) setDetailResources([]);
      }
    };

    setDetailResources([]);
    void loadDetailResources();

    return () => {
      disposed = true;
    };
  }, [product.id, (product as any)?.productId, (product as any)?.categoryId, product.category]);

  const curatedContent = resolveCuratedDetailContent(displayProduct);
  const resourceDescription = resolveResourceDescription(detailResources);
  const liveDescriptionProduct = {
    ...product,
    [lang]: { ...(product as any)?.[lang], description: lang === "zh" ? liveCmsLocalized.zh.description : liveCmsLocalized.en.description },
  } as Product;
  const liveDescriptionText = resolveDescriptionText(liveDescriptionProduct, lang);
  // Rule 1 confirmation: description fallback is limited to model-carried fields only.
  // We intentionally avoid curated/resource overlays here.
  const effectiveDescriptionText = descriptionText;
  const effectiveDescriptionParagraphs = paragraphizeDescription(effectiveDescriptionText);

  React.useEffect(() => {
    let disposed = false;

    const loadLatestCmsVerdict = async () => {
      try {
        const response = await fetch(cmsCacheBustedUrl("/api/cms/products?onlyPublished=1"), {
          headers: {
            Accept: "application/json",
          },
        });
        if (!response.ok) return;

        const payload = await response.json().catch(() => null);
        const rows = Array.isArray(payload?.data) ? payload.data : [];
        if (!rows.length) return;

        const currentId = String(product.id || "").trim().toLowerCase();
        const currentAsin =
          extractAsin((product as any)?.ASIN) ||
          extractAsin((product as any)?.productId) ||
          extractAsin(product.id);

        const matched = rows.find((item: any) => {
          const itemId = String(item?.id || "").trim().toLowerCase();
          if (currentId && itemId && currentId === itemId) return true;

          const itemAsin =
            extractAsin(item?.ASIN) ||
            extractAsin(item?.productId) ||
            extractAsin(item?.id);
          return Boolean(currentAsin && itemAsin && currentAsin === itemAsin);
        });

        if (!matched || disposed) return;

        setLiveCmsLocalized({
          zh: {
            description: String(matched?.zh?.description || "").trim(),
            editorVerdict: String(matched?.zh?.editorVerdict || "").trim(),
          },
          en: {
            description: String(matched?.en?.description || "").trim(),
            editorVerdict: String(matched?.en?.editorVerdict || "").trim(),
          },
        });
      } catch {
        // Ignore transient CMS fetch errors and keep local fallback text.
      }
    };

    setLiveCmsLocalized({
      zh: { description: "", editorVerdict: "" },
      en: { description: "", editorVerdict: "" },
    });
    void loadLatestCmsVerdict();

    return () => {
      disposed = true;
    };
  }, [product.id, (product as any)?.ASIN, (product as any)?.productId]);

  const hashSeed = (input: string) => {
    let hash = 0;
    for (let i = 0; i < input.length; i += 1) {
      hash = (hash << 5) - hash + input.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  };

  const getStableRandomScore = (seedKey: string, min = 6.2, max = 9.2) => {
    const productSeed = String((product as any)?.productId || (product as any)?.ASIN || product.id || product.name || "unknown");
    const seed = hashSeed(`${productSeed}:${seedKey}`);
    const normalized = (seed % 10000) / 10000;
    return Number((min + (max - min) * normalized).toFixed(1));
  };

  const resolveScore = (value: unknown, seedKey: string, min = 6.2, max = 9.2) => {
    const numeric = Number(value);
    if (Number.isFinite(numeric) && numeric > 0) {
      return Number(numeric.toFixed(1));
    }
    return getStableRandomScore(seedKey, min, max);
  };

  const formatScoreDisplay = (value: unknown, seedKey = "overall") => {
    const numeric = Number(value);
    if (Number.isFinite(numeric) && numeric > 0) {
      return numeric.toFixed(2);
    }
    return getStableRandomScore(seedKey, 6.5, 9.4).toFixed(2);
  };

  // Function to extract 5-dimension scores
  const getProductScores = (p: Product) => {
    const safety = resolveScore(p.safetyScore, "safety");
    const comfortRaw = p.category === "stroller" ? 10.0 : p.category === "scooter" ? 8.5 : p.tireType?.includes("充气") ? 9.5 : undefined;
    const comfort = resolveScore(comfortRaw, "comfort");
    const portability = resolveScore(p.weightScore, "portability");
    const overallBase = resolveScore(p.overallScore, "overall", 6.5, 9.4);
    
    // Functionality Score
    const isMulti = (p.pros || []).some(pro => 
      pro.includes("多功能") || pro.includes("三合一") || pro.includes("3合1") || pro.includes("3-in-1") || pro.includes("all-in-one") || pro.includes("多用途")
    );
    const certWeight = (p.safetyCertification || []).length * 0.5;
    const functionalityRaw = Number(Math.min(10, Math.max(5.5, (overallBase * 0.6) + certWeight + (isMulti ? 1.5 : 0) + ((p.pros || []).length * 0.3))).toFixed(1));
    const functionality = resolveScore(functionalityRaw, "functionality");
    
    // Cost-effectiveness Score
    let priceFactor = 1000;
    if (p.category === "balance") priceFactor = 1500;
    else if (p.category === "bicycle") priceFactor = 2500;
    else if (p.category === "scooter") priceFactor = 600;
    else if (p.category === "stroller") priceFactor = 3000;
    const ratio = Number(p.price) / priceFactor;
    const costEffRaw = Number(Math.min(10, Math.max(5.2, (10 - ratio * 2.5) * 0.35 + (overallBase * 0.65))).toFixed(1));
    const costEff = resolveScore(costEffRaw, "value");

    return { safety, comfort, portability, functionality, costEff };
  };

  const scoresA = getProductScores(product);
  const overallScoreDisplay = formatScoreDisplay(displayProduct.overallScore, "overall");
  // Marketplace star rating + review count, resolved the same way the
  // prerendered product chip and the Product JSON-LD resolve them (top-level
  // fields, else Product_Specifications.Item_Details "Rating"/"Review Count").
  // Printed as a visible chip so the aggregateRating marked up in structured
  // data is always shown on the page.
  const productRatingValue = resolveProductRatingValue(product);
  const productRatingCount = credibleReviewCount(resolveProductReviewCount(product));

  const radarData = lang === "en" ? [
    { subject: "Safety", scoreA: scoresA.safety, key: "safety" },
    { subject: "Comfort", scoreA: scoresA.comfort, key: "comfort" },
    { subject: "Portability", scoreA: scoresA.portability, key: "portability" },
    { subject: "Functionality", scoreA: scoresA.functionality, key: "functionality" },
    { subject: "Value", scoreA: scoresA.costEff, key: "value" }
  ] : [
    { subject: "安全性", scoreA: scoresA.safety, key: "safety" },
    { subject: "舒适度", scoreA: scoresA.comfort, key: "comfort" },
    { subject: "便携性", scoreA: scoresA.portability, key: "portability" },
    { subject: "功能性", scoreA: scoresA.functionality, key: "functionality" },
    { subject: "性价比", scoreA: scoresA.costEff, key: "value" }
  ];

  const getCategoryLabel = (cat: string, l: "zh" | "en"): string => {
    const normalized = String(cat || "").trim().toLowerCase();
    const mapZh: Record<string, string> = {
      stroller: "婴儿推车",
      balance: "平衡车",
      balance_bike: "平衡车",
      bicycle: "儿童自行车",
      kids_bikes: "儿童自行车",
      scooter: "儿童滑板车",
      kids_scooters: "儿童滑板车",
      electric_car: "儿童电动车",
      electric_vehicles: "儿童电动车",
      safety_seat: "安全座椅",
      car_seat: "安全座椅",
    };
    const mapEn: Record<string, string> = {
      stroller: "Stroller",
      balance: "Balance Bike",
      balance_bike: "Balance Bike",
      bicycle: "Kids Bike",
      kids_bikes: "Kids Bike",
      scooter: "Kids Scooter",
      kids_scooters: "Kids Scooter",
      electric_car: "Kids Electric Car",
      electric_vehicles: "Kids Electric Car",
      safety_seat: "Car Seat",
      car_seat: "Car Seat",
    };
    return l === "zh" ? (mapZh[normalized] || "产品中心") : (mapEn[normalized] || "Products");
  };

  const normalizePriceValue = (value: unknown) => {
    const numeric = Number(String(value ?? "").replace(/[^\d.]/g, ""));
    return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
  };

  const displayPrice = (() => {
    const numeric = normalizePriceValue((displayProduct as Product & { price?: unknown }).price);
    if (!numeric) return lang === "zh" ? "待补充" : "TBD";
    return lang === "zh" ? `¥${numeric.toLocaleString("zh-CN")}` : `$${numeric.toLocaleString("en-US")}`;
  })();

  const modelOverviewRows = [
    { label: lang === "zh" ? "品牌" : "Brand", value: cleanVisibleFieldText(displayProduct.brand) },
    { label: lang === "zh" ? "品类" : "Category", value: getCategoryLabel((displayProduct as any).categoryId || displayProduct.category || "", lang) },
    { label: lang === "zh" ? "重量" : "Weight", value: weightText },
    { label: lang === "zh" ? "适龄范围" : "Age Range", value: applicableAgeRange },
    { label: lang === "zh" ? "参考价格" : "Reference Price", value: displayPrice },
  ].filter((item) => isMeaningfulStructuredValue(item.value));
  const visibleModelOverviewRows = modelOverviewRows.filter((row) => isMeaningfulStructuredValue(row?.value));
  const visibleCategoryAttributeRows = categoryAttributeRows.filter((row) => {
    if (!isMeaningfulStructuredValue(row?.value)) return false;
    const normalizedKey = toSpecKey(row.rawKey);
    if (normalizedKey === "categoryid" && hasTopLevelCategoryValue) return false;
    if (normalizedKey === "agegroup" && hasTopLevelAgeRangeValue) return false;
    return true;
  });

  const CustomRadarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xl space-y-2 text-xs pointer-events-none z-50">
          <div className="font-bold text-slate-800 border-b border-slate-50 pb-2 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
            {data.subject}
          </div>
          <div className="space-y-1.5">
            {payload.map((item: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between gap-8">
                <span className="text-slate-500 font-medium">{item.name}:</span>
                <span className={`${item.dataKey === "scoreA" ? "text-orange-600" : "text-indigo-600"} font-black text-right`}>{item.value} / 10</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div id="detailed_product_view" className="max-w-4xl mx-auto space-y-8 animate-fade-in text-left">
      <Breadcrumbs
        lang={lang}
        onHomeClick={() => (window as any).setActiveTab?.("home")}
        items={[
          {
            label: lang === "zh" ? "产品中心" : "PRODUCTS",
            active: false,
            onClick: onClose,
          },
          {
            label: getCategoryLabel(product.category || "", lang),
            active: false,
            onClick: onClose,
          },
          {
            label: displayTitle,
            active: true,
          }
        ]}
      />

      {/* Header with Back Button */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white border border-slate-100 rounded-[40px] p-8 shadow-sm">
        <div className="space-y-2">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-xs text-orange-500 hover:text-orange-600 font-black uppercase mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            {getBackLabel()}
          </button>
          <div className="flex items-center gap-3">
            <span className="text-[10px] bg-orange-50 text-orange-600 font-bold px-3 py-1 rounded-full uppercase border border-orange-100">
              {displayProduct.brand}
            </span>
          </div>
          <h1 className="km-page-title text-slate-900">{displayTitle}</h1>
          <p className="text-xs text-slate-500 font-medium">
            {lang === "zh" ? "尺寸怎么选？先读 " : "Not sure about sizing? Read the "}
            <a
              href="/guides/best"
              onClick={(e) => {
                e.preventDefault();
                if ((window as any).navigateToPath) {
                  (window as any).navigateToPath("/guides/best");
                } else {
                  window.location.href = "/guides/best";
                }
              }}
              className="text-orange-500 hover:text-orange-600 font-bold underline decoration-orange-200 underline-offset-2"
            >
              {lang === "zh" ? "内缝高与鞍座高测量指南" : "inseam & seat-height sizing guide"}
            </a>
            {lang === "zh" ? "，用内缝高校准座高红线。" : " to match saddle height to your child's inseam."}
          </p>
        </div>
        
        <div className="flex gap-3 items-center">
          {isAdmin && onOpenAdminProductEditor && (
            <button
              onClick={() => onOpenAdminProductEditor(product)}
              className="px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors"
            >
              {lang === "en" ? "Edit in Admin" : "后台编辑"}
            </button>
          )}
          <div className="bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100">
             <span className="text-[10px] text-slate-600 font-bold block uppercase mb-1">{lang === "en" ? "Overall Score" : "综合评分"}</span>
             <strong className="text-2xl font-black text-orange-500">{overallScoreDisplay}</strong>
          </div>
          {productRatingValue ? (
            <div className="bg-slate-50 px-4 py-3 rounded-2xl border border-slate-100 text-center">
              <span className="text-[10px] text-slate-600 font-bold block uppercase mb-1">
                {lang === "en" ? "Marketplace Rating" : "市场评分"}
              </span>
              <strong className="text-sm font-black text-slate-800 whitespace-nowrap">
                ★ {productRatingValue.toFixed(1)}/5
                {productRatingCount ? (
                  <span className="block text-[10px] font-bold text-slate-500">
                    {productRatingCount.toLocaleString("en-US")} {lang === "en" ? "ratings" : "条评分"}
                  </span>
                ) : null}
              </strong>
            </div>
          ) : null}
          {amazonUrl ? (
            <a
              href={amazonUrl}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              className="px-4 py-3 rounded-2xl bg-orange-500 text-[10px] font-black uppercase tracking-widest text-white hover:bg-orange-600 transition-colors text-center"
            >
              {lang === "en" ? "Check price on Amazon" : "在 Amazon 查看价格"}
            </a>
          ) : null}
        </div>
      </div>

      {/* Media Gallery & Video Showcase */}
      {hasAnyMedia && (
      <div id="product_media_section" className="bg-white border border-slate-100 rounded-[40px] overflow-hidden shadow-sm scroll-mt-24">
        <div className="flex border-b border-slate-100">
          {hasGalleryImages && (
          <button 
            onClick={() => setActiveMediaTab("gallery")}
            className={`flex-1 flex items-center justify-center gap-2 py-4 text-xs font-black uppercase transition-all ${activeMediaTab === "gallery" ? "bg-orange-50 text-orange-600 border-b-2 border-orange-500" : "text-slate-600 hover:bg-slate-50"}`}
          >
            <ImageIcon className="w-4 h-4" />
            {lang === "en" ? "Image Gallery" : "产品实拍图库"}
          </button>
          )}
          {hasFeatureImages && (
            <button 
              onClick={() => setActiveMediaTab("feature")}
              className={`flex-1 flex items-center justify-center gap-2 py-4 text-xs font-black uppercase transition-all ${activeMediaTab === "feature" ? "bg-orange-50 text-orange-600 border-b-2 border-orange-500" : "text-slate-600 hover:bg-slate-50"}`}
            >
              <Maximize2 className="w-4 h-4" />
              {lang === "en" ? "Feature Images" : "特性图解"}
            </button>
          )}
          {hasVideo && (
            <button 
              onClick={() => setActiveMediaTab("video")}
              className={`flex-1 flex items-center justify-center gap-2 py-4 text-xs font-black uppercase transition-all ${activeMediaTab === "video" ? "bg-orange-50 text-orange-600 border-b-2 border-orange-500" : "text-slate-600 hover:bg-slate-50"}`}
            >
              <Play className="w-4 h-4" />
              {lang === "en" ? "PRODUCT VIDEO" : "实物演示视频"}
            </button>
          )}
        </div>

        <div className="p-1 min-h-100 bg-slate-50">
          {activeMediaTab === "gallery" && hasGalleryImages ? (
            <ProductCarousel 
              images={galleryImagesToRender}
              lang={lang}
              productName={displayTitle}
            />
          ) : activeMediaTab === "feature" && hasFeatureImages ? (
            <ProductCarousel 
              images={featureImagesToRender}
              lang={lang}
              productName={displayTitle}
            />
          ) : (
            <div className="space-y-4">
              <div className="aspect-video w-full">
                {hasVideo && videoRenderType === "direct" ? (
                  <video
                    src={videoUrl}
                    className="w-full h-full rounded-2xl bg-black"
                    title={`${displayTitle} Video`}
                    controls
                    playsInline
                    preload="metadata"
                  />
                ) : hasVideo ? (
                  <iframe 
                    src={videoUrl} 
                    className="w-full h-full rounded-2xl"
                    title={`${displayTitle} Video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full bg-slate-100 flex items-center justify-center rounded-2xl text-slate-600 font-medium">
                    {lang === "en" ? "No video available" : "暂无视频"}
                  </div>
                )}
              </div>
              {videoAssets.length > 1 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {videoAssets.map((asset, index) => {
                    const active = asset.url === videoUrl;
                    return (
                      <button
                        key={`${asset.url}-${index}`}
                        onClick={() => setActiveVideoUrl(asset.url)}
                        className={`rounded-2xl border px-4 py-3 text-left transition ${active ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50/40"}`}
                      >
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                          <Play className="w-3.5 h-3.5" />
                          {lang === "en" ? `Video ${index + 1}` : `视频 ${index + 1}`}
                        </div>
                        <div className="mt-1 text-xs font-semibold leading-relaxed wrap-break-word">
                          {asset.title || (lang === "en" ? `Clip ${index + 1}` : `片段 ${index + 1}`)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Radar & Evidence (Left Column) */}
        <div className="lg:col-span-2 space-y-8">
          <div id="product_analysis_section" className="bg-white border border-slate-100 rounded-[40px] p-8 shadow-sm space-y-8 scroll-mt-24">
             <div className="flex justify-between items-center border-b border-slate-50 pb-6">
                <h2 className="km-section-title text-slate-900">{lang === "en" ? "Performance Analysis" : "测评效能透视"}</h2>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                  {lang === "en" ? "Single Product Evidence" : "单品证据评估"}
                </div>
             </div>

             <div className="h-75 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis 
                      dataKey="subject" 
                      tick={(props: any) => {
                        const { payload, x, y, textAnchor, verticalAnchor, ...rest } = props;
                        return (
                          <text
                            {...rest}
                            x={x}
                            y={y}
                            textAnchor={textAnchor}
                            className="font-bold text-[11px] fill-slate-400"
                          >
                            {payload.value}
                          </text>
                        );
                      }}
                    />
                    <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
                    <Tooltip content={<CustomRadarTooltip />} />
                    <Radar
                      // Tooltip renders {item.name}, so this is a visible brand
                      // surface: reading product.brand here would print the
                      // clipped "Green"/"Baby" on hover while the spec table
                      // right below shows the resolved "Campior". Same record,
                      // two values. Always read the resolved displayProduct.
                      name={displayProduct.brand}
                      dataKey="scoreA"
                      stroke="#f97316"
                      fill="#f97316"
                      fillOpacity={0.2}
                      strokeWidth={3}
                    />
                  </RadarChart>
                </ResponsiveContainer>
             </div>

             {/* Product Basic Info Section */}
             <div id="product_basic_info_section" className="space-y-4 pt-6 border-t border-slate-50 scroll-mt-24">
               <h3 className="flex items-center gap-2 text-xs font-black text-slate-700 uppercase tracking-widest">
                 <ShieldCheck className="w-4 h-4 text-orange-500" />
                 {lang === "en" ? "Product Data Model" : "产品数据模型"}
               </h3>
               <div className="space-y-4">
                 {visibleModelOverviewRows.length > 0 && (
                   <div className="rounded-3xl border border-slate-100 bg-slate-50/70 p-4 space-y-4">
                     <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                       <p className="text-sm font-black text-slate-800">{lang === "en" ? "Overview" : "基础字段"}</p>
                       <span className="text-[10px] font-black px-2 py-1 rounded-full bg-white text-slate-500 border border-slate-200">{visibleModelOverviewRows.length}</span>
                     </div>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       {visibleModelOverviewRows.map((row, index) => (
                         <div key={`overview-${row.label}-${index}`} className="rounded-2xl bg-white border border-slate-100 p-3 space-y-1">
                           <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">{row.label}</p>
                           <p className="text-sm text-slate-700 font-semibold leading-relaxed wrap-break-word">{row.value}</p>
                         </div>
                       ))}
                     </div>
                   </div>
                 )}

                 {structuredDescriptionText && (
                   <div className="rounded-3xl border border-slate-100 bg-slate-50/70 p-4 space-y-4">
                     <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                       <p className="text-sm font-black text-slate-800">{lang === "zh" ? "产品描述" : "Product Description"}</p>
                     </div>
                     <div className="rounded-2xl bg-white border border-slate-100 p-3 space-y-3 text-sm text-slate-700 font-semibold leading-relaxed wrap-break-word">
                       {(structuredDescriptionParagraphs.length > 0 ? structuredDescriptionParagraphs : [structuredDescriptionText]).map((paragraph, index) => (
                         <p key={`structured-description-${index}`}>{paragraph}</p>
                       ))}
                     </div>
                   </div>
                 )}

                 {visibleCategoryAttributeRows.length > 0 && (
                   <div className="rounded-3xl border border-slate-100 bg-slate-50/70 p-4 space-y-4">
                     <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                       <p className="text-sm font-black text-slate-800">{lang === "zh" ? "类目属性" : "Category Attributes"}</p>
                       <span className="text-[10px] font-black px-2 py-1 rounded-full bg-white text-slate-500 border border-slate-200">{visibleCategoryAttributeRows.length}</span>
                     </div>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       {visibleCategoryAttributeRows.map((row, index) => (
                         <div key={`category-attribute-${row.label}-${index}`} className="rounded-2xl bg-white border border-slate-100 p-3 space-y-1">
                           <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">{row.label}</p>
                           <p className="text-sm text-slate-700 font-semibold leading-relaxed wrap-break-word">{row.value}</p>
                         </div>
                       ))}
                     </div>
                   </div>
                 )}

                 {visibleStructuredSpecSections.map((section) => (
                   <div key={section.key} className="rounded-3xl border border-slate-100 bg-slate-50/70 p-4 space-y-4">
                     <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                       <p className="text-sm font-black text-slate-800">{section.label}</p>
                       <span className="text-[10px] font-black px-2 py-1 rounded-full bg-white text-slate-500 border border-slate-200">{section.rows.length}</span>
                     </div>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       {section.rows.map((row, index) => (
                         <div key={`${section.key}-${row.label}-${index}`} className="rounded-2xl bg-white border border-slate-100 p-3 space-y-1">
                           <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">{row.label}</p>
                           <p className="text-sm text-slate-700 font-semibold leading-relaxed wrap-break-word">{row.value}</p>
                         </div>
                       ))}
                     </div>
                   </div>
                 ))}

                 {structuredScoringStandards.length > 0 && (
                   <details className="rounded-3xl border border-slate-100 bg-slate-50/70 p-4 space-y-4 group" open={false}>
                     <summary className="list-none cursor-pointer flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                       <p className="text-sm font-black text-slate-800">{lang === "zh" ? "评分标准证据" : "Scoring Standards"}</p>
                       <span className="inline-flex items-center gap-2">
                         <span className="text-[10px] font-black px-2 py-1 rounded-full bg-white text-slate-500 border border-slate-200">{structuredScoringStandards.length}</span>
                         <span className="text-slate-600 text-xs font-black transition-transform group-open:rotate-180">⌄</span>
                       </span>
                     </summary>
                     <div className="space-y-3 pt-3">
                       {structuredScoringStandards.map((standard) => (
                         <div key={standard.key || standard.label} className="rounded-2xl bg-white border border-slate-100 p-4 space-y-3">
                           {standard.label && <p className="text-sm font-black text-slate-800">{standard.label}</p>}
                           {standard.parentTip && <p className="text-sm text-slate-600 font-semibold leading-relaxed">{standard.parentTip}</p>}
                           {standard.evidence.length > 0 && (
                             <div className="space-y-2">
                               {standard.evidence.map((evidence, index) => (
                                 <div key={`${standard.key}-${index}`} className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2">
                                   {evidence.source && <p className="text-[10px] font-black uppercase tracking-widest text-slate-600">{evidence.source}</p>}
                                   <p className="mt-1 text-sm text-slate-700 font-medium leading-relaxed">{evidence.text}</p>
                                 </div>
                               ))}
                             </div>
                           )}
                         </div>
                       ))}
                     </div>
                   </details>
                 )}
               </div>
             </div>
          </div>

        </div>

        {/* Technical Specs (Right Column) */}
          <div className="space-y-8">
           {/* Verdict Box */}
           {isMeaningfulStructuredValue(verdictText) && (
           <div id="product_expert_summary_section" className="bg-orange-50 border border-orange-100 rounded-[40px] p-8 space-y-4 scroll-mt-24">
              <h2 className="text-xs font-black text-orange-600 uppercase tracking-widest flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                {lang === "en" ? "Expert Summary" : "本站综合评价"}
              </h2>
              <p className="text-sm text-slate-700 font-bold leading-relaxed italic">
                "{verdictText}"
              </p>
           </div>
           )}

           {!structuredDescriptionText && isMeaningfulStructuredValue(effectiveDescriptionText) && (
             <div id="product_description_section" className="bg-white border border-slate-100 rounded-4xl p-6 space-y-2 shadow-sm scroll-mt-24">
               <p className="text-xs font-black uppercase tracking-widest text-slate-500">
                 {lang === "en" ? "Product Description" : "产品描述"}
               </p>
               <div className="km-heading-copy km-body-copy text-sm text-slate-700 font-semibold space-y-3">
                 {(effectiveDescriptionParagraphs.length > 0 ? effectiveDescriptionParagraphs : [effectiveDescriptionText]).map((paragraph, index) => (
                   <p key={`description-${index}`}>{paragraph}</p>
                 ))}
               </div>
             </div>
           )}
        </div>
      </div>

      {/* FAQ section: mirrors the prerendered static FAQ (P1 SEO parity). */}
      {productFaqs.length >= 2 && (
        <div id="product_faq_section" className="bg-white border border-slate-100 rounded-[40px] p-8 shadow-sm space-y-3 scroll-mt-24 mt-8">
          <h2 className="km-section-title text-slate-900">{lang === "en" ? "Frequently Asked Questions" : "常见问题"}</h2>
          {productFaqs.map((faq, index) => (
            <div key={`product-faq-${index}`} className="pt-2">
              <h3 className="text-sm font-black text-slate-800 leading-relaxed">{faq.q}</h3>
              <p className="text-sm text-slate-600 font-medium leading-relaxed mt-1">{faq.a}</p>
            </div>
          ))}
        </div>
      )}


      {/* Reference cluster for balance-bike products only — mirrors the
          prerendered block so both views carry the same internal links. */}
      {normalizeDetailCategoryId(product) === "balance_bike" && <ReferenceClusterNav lang={lang} />}

    </div>
  );
}
