/**
 * Product FAQ builder (P1 SEO round: FAQPage parity between the prerendered
 * static HTML and the hydrated SPA DOM).
 *
 * Used by BOTH:
 *  - scripts/prerender-pages.ts  (static HTML: visible FAQ + FAQPage JSON-LD)
 *  - src/components/DetailedProductView.tsx + App.tsx (hydrated DOM parity)
 *
 * Questions are generated strictly from product data-model fields — no
 * invented claims. Pages with fewer than 2 answerable questions skip the
 * FAQ surface entirely (schema should never reference invisible content).
 */

export interface ProductFaq {
  q: string;
  a: string;
}

export interface ProductFaqInput {
  name: string;
  recommendedAge?: string;
  /**
   * True when `recommendedAge` holds a retail age band ("Toddler", "Kids",
   * "Little Kid") instead of a range with numbers in it. The answer then says
   * what the listing calls the band, rather than passing the band off as a
   * manufacturer's intended age range.
   */
  ageIsBand?: boolean;
  weightLimit?: string;
  /** Normalized product weight as "24.1 lb (10.91 kg)". */
  itemWeight?: string;
  /** Product weight in pounds, used to pick an honest carrying line. */
  itemWeightLb?: number;
  price?: number | string | null;
}

const clean = (value: unknown): string => String(value ?? "").replace(/\s+/g, " ").trim();

/** Numeric-ness helper shared by the age-range normalizer below. */
const isNumeric = (value: string): boolean => /^\d+(\.\d+)?$/.test(value.trim());

/**
 * Seating-capacity collision guard.
 *
 * `Product_Display_Fields.weightLimit` was populated from
 * `Features_Specs.Seating Capacity` for 38 listings (every stroller wagon and
 * several travel strollers), so the field holds a seat COUNT — "1", "2", "4" —
 * rather than a load rating. Rendered verbatim it produced the FAQ answer
 * "The rated capacity is 1", a factual error on a page about a 50 lb stroller.
 */
const isSeatingCapacityCollision = (value: string): boolean => {
  const s = clean(value);
  if (!/^\d+(\.\d+)?$/.test(s)) return false;
  const n = Number(s);
  return Number.isFinite(n) && n >= 1 && n <= 4;
};

/**
 * Weight-field sanity floor, expressed in pounds.
 *
 * A child ride-on's own load rating is never this low — the lightest product
 * here is a balance bike at roughly 4 lb *of product*, not of rated capacity.
 * Any "weightLimit" below this is measuring something else: a seating count, a
 * basket capacity, or the item's own mass copied into the wrong field. All
 * three appear in production data (38 seat counts, plus basket-capacity and
 * item-weight collisions) and all three produce a nonsense FAQ answer.
 *
 * The floor is applied after normalizing to pounds, so a listing that stores
 * kilograms is judged on the same scale as one that stores pounds.
 */
const MIN_PLAUSIBLE_LOAD_LB = 20;

const LB_PER_KG = 2.20462;

/** Parses "50 Pounds" / "15 Kilograms" into pounds, or null if unparseable. */
const toPounds = (value: string): number | null => {
  const match = clean(value).match(/(\d+(?:\.\d+)?)\s*(kilogram|kilograms|kg|pound|pounds|lb|lbs)?/i);
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n)) return null;
  const unit = (match[2] || "lb").toLowerCase();
  return unit.startsWith("k") ? n * LB_PER_KG : n;
};

/**
 * A weight value is usable as a load rating only when it parses to a real
 * number and clears the plausibility floor. Bare integers in the seat-count
 * range are additionally rejected, since those are always a field collision.
 */
const isPlausibleLoadRating = (value: string): boolean => {
  const s = clean(value);
  if (!s) return false;
  if (isSeatingCapacityCollision(s)) return false;
  const lb = toPounds(s);
  return lb !== null && lb >= MIN_PLAUSIBLE_LOAD_LB;
};

/**
 * Turns a manufacturer month range into readable age wording.
 *
 * `User_Guide.Manufacturer Minimum/Maximum Age (MONTHS)` is the most reliable
 * age source we have, but it is stored as separate month counts. Left as
 * "6-36" it reads like a model number, so it is rendered as a month span
 * ("6–36 months") with an approximate year hint where the span is clean.
 */
const formatMonthSpan = (min: string, max: string): string => {
  const lo = Number(min);
  const hi = Number(max);
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo <= 0 || hi <= 0 || hi < lo) return "";
  const span = `${lo}–${hi} months`;
  // Only add the year hint when both ends are whole years, so "18–48 months"
  // becomes "18–48 months (about 1.5–4 years)" without inventing precision.
  const toYears = (m: number) => Math.round((m / 12) * 2) / 2;
  const loY = toYears(lo);
  const hiY = toYears(hi);
  if (Number.isInteger(loY * 2) && Number.isInteger(hiY * 2) && lo >= 12 && hi >= 12) {
    return `${span} (about ${loY}–${hiY} years)`;
  }
  return span;
};

/**
 * Retail age bands, not ranges.
 *
 * Marketplaces fill `Age Range Description` with a taxonomy bucket — "Kids",
 * "Toddler", "Little Kid", "Big Kid", "Baby" — on 63 listings, and that bucket
 * is what `Product_Display_Fields.recommendedAge` carries. Printed as an age
 * range it produced "The manufacturer lists Little Kid as the intended age
 * range" on a JOYSTAR bike for 2-9 year olds and "Toddler" on a Besrey scooter
 * for ages 3-10. Multi-bucket values ("Baby; Toddler; Kid; Big Kid") are the
 * same thing.
 */
const GENERIC_AGE_BANDS = new Set([
  "baby",
  "babies",
  "infant",
  "infants",
  "newborn",
  "toddler",
  "toddlers",
  "kid",
  "kids",
  "little kid",
  "big kid",
  "youth",
  "adult",
  "adults",
  "teen",
  "teens",
  "teenager",
]);

const splitAgeBands = (value: string): string[] =>
  clean(value)
    .split(/[;,/&]+|\band\b/i)
    .map((part) => part.trim())
    .filter(Boolean);

const isGenericAgeBand = (value: string): boolean => {
  const parts = splitAgeBands(value);
  return parts.length > 0 && parts.every((part) => GENERIC_AGE_BANDS.has(part.toLowerCase()));
};

const formatAgeBand = (value: string): string =>
  splitAgeBands(value)
    .map((part) => part.replace(/\b[a-z]/g, (char) => char.toUpperCase()))
    .join(" / ");

const hasExplicitAge = (value: string): boolean => /\d/.test(clean(value));

/**
 * Pulls a concrete age range out of the listing title ("for 2-9 Years",
 * "Ages 3-10", "18 Month to 4 Year", "5 in 1 ... 1 Year to 4 Years").
 *
 * When the structured age field only holds a retail bucket, the title is the
 * one place the listing actually states a range — and it is the wording the
 * shopper already read before clicking. Only ranges are accepted (a lone
 * number is too ambiguous to quote: wheel sizes and "5 in 1" sit next to it).
 */
const parseAgeRangeFromTitle = (title: string): string => {
  const text = clean(title);
  const patterns: Array<[RegExp, string]> = [
    [/\b(\d{1,2}(?:\.\d)?)\s*(?:-|–|—|to)\s*(\d{1,2}(?:\.\d)?)\s*months?\b/i, "months"],
    [/\b(\d{1,2}(?:\.\d)?)\s*months?\s*(?:-|–|—|to)\s*(\d{1,2}(?:\.\d)?)\s*years?\b/i, "months-years"],
    [/\b(\d{1,2}(?:\.\d)?)\s*years?\s*(?:-|–|—|to)\s*(\d{1,2}(?:\.\d)?)\s*years?\b/i, "years"],
    [/\bages?\s+(\d{1,2}(?:\.\d)?)\s*(?:-|–|—|to)\s*(\d{1,2}(?:\.\d)?)\b/i, "years"],
    [/\b(\d{1,2}(?:\.\d)?)\s*(?:-|–|—|to)\s*(\d{1,2}(?:\.\d)?)\s*years?\b/i, "years"],
  ];
  for (const [re, shape] of patterns) {
    const m = text.match(re);
    if (!m) continue;
    const lo = Number(m[1]);
    const hi = Number(m[2]);
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo <= 0 || hi <= lo) continue;
    if (shape === "months" && hi > 96) continue;
    if (shape !== "months" && hi > 18) continue;
    if (shape === "months-years" && hi > 12) continue;
    if (shape === "months") return `${m[1]}–${m[2]} months`;
    if (shape === "months-years") return `${m[1]} months–${m[2]} years`;
    return `${m[1]}–${m[2]} years`;
  }
  return "";
};

/** A product's own weight is never this far from its listing value. */
const MIN_PLAUSIBLE_ITEM_LB = 1.5;
const MAX_PLAUSIBLE_ITEM_LB = 90;

const round1 = (value: number): number => Math.round(value * 10) / 10;
const round2 = (value: number): number => Math.round(value * 100) / 100;

export function buildProductFaqs(input: ProductFaqInput): ProductFaq[] {
  const name = clean(input.name) || "this product";
  const age = clean(input.recommendedAge);
  const itemWeight = clean(input.itemWeight);
  const priceNum = Number(input.price);

  // A seating-count value masquerading as a load rating is dropped rather than
  // printed: the number would be true for the wrong attribute and mislead a
  // buyer about the actual weight limit.
  const rawWeightLimit = clean(input.weightLimit);
  const weightLimit = isPlausibleLoadRating(rawWeightLimit) ? rawWeightLimit : "";

  const faqs: ProductFaq[] = [];

  if (age) {
    faqs.push({
      q: `What age is the ${name} designed for?`,
      a: input.ageIsBand
        ? `The listing files this under the "${formatAgeBand(age)}" retail age band rather than a stated range for this model. Treat that as a starting point rather than a guarantee — match your child's height, weight, and developmental stage against the on-page specs before buying, and stay inside the stated limits.`
        : `The listing states ${age} as the intended age range. Treat that as a starting point rather than a guarantee — match your child's height, weight, and developmental stage against the on-page specs before buying, and stay inside the stated limits.`,
    });
  }
  if (weightLimit) {
    faqs.push({
      q: `How much weight can the ${name} support?`,
      a: `The rated capacity is ${weightLimit}. Keep the total load (child plus any gear or accessories) under that limit — exceeding it compromises stability and braking, which is exactly what our scoring reflects.`,
    });
  }
  if (itemWeight) {
    const weightLb = Number.isFinite(Number(input.itemWeightLb)) && Number(input.itemWeightLb) > 0
      ? Number(input.itemWeightLb)
      : toPounds(itemWeight) ?? 0;
    // The carrying line follows the number instead of asserting lightness for a
    // 30 lb wagon: under 15 lb is a one-hand lift, 15–30 lb is manageable but
    // not light, and above that a two-hand lift or a ramp is the honest advice.
    const carryLine =
      weightLb > 0 && weightLb <= 15
        ? "light enough for most caregivers to lift into a trunk or carry up a staircase"
        : weightLb > 15 && weightLb <= 30
          ? "liftable by one adult, though a two-hand lift into a trunk is easier on the back"
          : "heavy enough that a two-hand lift, or a ramp, is more realistic than carrying it any distance";
    faqs.push({
      q: `Is the ${name} easy to carry and store?`,
      a: `It weighs about ${itemWeight}, ${carryLine}. Check the on-page dimensions to confirm it fits your storage space and vehicle before ordering.`,
    });
  }
  if (Number.isFinite(priceNum) && priceNum > 0) {
    faqs.push({
      q: `How much does the ${name} cost?`,
      a: `Typical pricing sits around $${priceNum.toFixed(2)}. We recheck listed prices regularly, but retailers move them frequently — treat the on-page figure as a reference point rather than a live quote.`,
    });
  }
  return faqs;
}

type DisplayFields = Record<string, { value?: unknown } | undefined> | undefined;

/**
 * The subset of `Product_Specifications` the FAQ builder reads as a fallback.
 *
 * Product_Display_Fields is the primary source and is missing or wrong for two
 * attributes: `weightLimit` is a seat count for 38 stroller/wagon listings, and
 * `recommendedAge` is absent for 90 listings (76 of them strollers and scooters,
 * where 71 are recoverable from the raw spec block).
 */
export interface ProductSpecFallback {
  Measurements?: Record<string, unknown>;
  Features_Specs?: Record<string, unknown>;
  Item_Details?: Record<string, unknown>;
  User_Guide?: Record<string, unknown>;
}

const specString = (
  specs: ProductSpecFallback | undefined,
  group: keyof ProductSpecFallback,
  key: string,
): string => clean(specs?.[group]?.[key]);

/**
 * Resolves the age wording, falling back through the raw spec block.
 *
 * Order matters: an explicit `recommendedAge` wins (it is curated), then the
 * free-text `Age Range Description`, then the manufacturer month range. The
 * month range is formatted into readable wording rather than printed raw.
 */
const resolveAge = (
  fields: DisplayFields,
  specs: ProductSpecFallback | undefined,
  name: string,
): { text: string; band: boolean } => {
  const val = (key: string) => clean(fields?.[key]?.value);
  const direct = val("recommendedAge") || val("recommended_age");
  // A bucket ("Toddler") must not win over a real range from the same record.
  if (direct && hasExplicitAge(direct)) return { text: direct, band: false };

  const rangeDescription =
    val("ageRangeDescription") ||
    val("age_range_description") ||
    specString(specs, "Item_Details", "Age Range Description") ||
    specString(specs, "Features_Specs", "Age Range Description");
  if (rangeDescription && hasExplicitAge(rangeDescription)) {
    return { text: rangeDescription, band: false };
  }

  const fromTitle = parseAgeRangeFromTitle(name);
  if (fromTitle) return { text: fromTitle, band: false };

  const minMonths = specString(specs, "User_Guide", "Manufacturer Minimum Age (MONTHS)");
  const maxMonths = specString(specs, "User_Guide", "Manufacturer Maximum Age (MONTHS)");
  if (isNumeric(minMonths) && isNumeric(maxMonths)) {
    const span = formatMonthSpan(minMonths, maxMonths);
    if (span) return { text: span, band: false };
  }
  // A lone bound is still useful — state it as an open-ended range.
  if (isNumeric(minMonths) && Number(minMonths) > 0) return { text: `${Number(minMonths)}+ months`, band: false };
  if (isNumeric(maxMonths) && Number(maxMonths) > 0) return { text: `up to ${Number(maxMonths)} months`, band: false };

  const band = direct || (isGenericAgeBand(rangeDescription) ? rangeDescription : "");
  if (band) return { text: band, band: true };
  return { text: "", band: false };
};

/**
 * Resolves the product's own weight, rejecting load ratings copied into the
 * weight field.
 *
 * `Product_Display_Fields.itemWeight` carries the maximum load on a number of
 * listings (Besrey scooter "110 Pounds", Razor A "143 Pounds", the Volpam 264
 * lb), which rendered as "It weighs about 110 Pounds, light enough for most
 * caregivers to lift". A ride-on's own weight sits between 1.5 and 90 lb and
 * is always below its rated load; anything else falls through to
 * `Product_Specifications.Measurements.Item Weight` and, failing that, is
 * dropped.
 */
const resolveItemWeight = (
  fields: DisplayFields,
  specs: ProductSpecFallback | undefined,
  loadLimitLb: number | null,
): { text: string; lb: number } | null => {
  const candidates = [
    clean(fields?.itemWeight?.value),
    clean(fields?.item_weight?.value),
    specString(specs, "Measurements", "Item Weight"),
    specString(specs, "Item_Details", "Item Weight"),
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    const lb = toPounds(raw);
    if (lb === null || !Number.isFinite(lb)) continue;
    if (lb < MIN_PLAUSIBLE_ITEM_LB || lb > MAX_PLAUSIBLE_ITEM_LB) continue;
    if (loadLimitLb !== null && lb >= loadLimitLb) continue;
    const statedKg = /kilogram|\bkg\b/i.test(raw) ? Number(clean(raw).match(/\d+(?:\.\d+)?/)?.[0] ?? NaN) : NaN;
    const kg = Number.isFinite(statedKg) ? statedKg : lb / LB_PER_KG;
    return { text: `${round1(lb)} lb (${round2(kg)} kg)`, lb };
  }
  return null;
};

/**
 * Resolves the weight rating, dropping a seating-count collision and recovering
 * the real rating from `User_Guide.Maximum Weight Recommendation` (38/38
 * coverage on the affected listings).
 */
const resolveWeightLimit = (fields: DisplayFields, specs?: ProductSpecFallback): string => {
  const val = (key: string) => clean(fields?.[key]?.value);
  const candidates = [
    val("weightLimit"),
    val("weight_limit"),
    val("maximumWeightRecommendation"),
    val("maximum_weight_recommendation"),
    specString(specs, "User_Guide", "Maximum Weight Recommendation"),
  ];
  for (const candidate of candidates) {
    if (isPlausibleLoadRating(candidate)) return candidate;
  }
  return "";
};

/**
 * Convenience adapter for records carrying a Product_Display_Fields map
 * (both the CMS full product shape and the SPA Product shape expose it).
 *
 * `specs` is optional: callers that have the full record should pass
 * `product.Product_Specifications` so the age and weight fallbacks engage.
 * Without it the builder still works, it just cannot recover the 38 corrupted
 * weight values or the 71 recoverable missing ages.
 */
export function buildProductFaqsFromDisplayFields(
  name: string,
  displayFields: DisplayFields,
  price?: number | string | null,
  specs?: ProductSpecFallback,
  /** Full listing title used only to recover an age range (review pages pass a short subject as `name`). */
  ageTitle?: string,
): ProductFaq[] {
  const fields = displayFields || {};
  const weightLimit = resolveWeightLimit(fields, specs);
  const age = resolveAge(fields, specs, clean(ageTitle) || name);
  const weight = resolveItemWeight(fields, specs, weightLimit ? toPounds(weightLimit) : null);
  return buildProductFaqs({
    name,
    recommendedAge: age.text,
    ageIsBand: age.band,
    weightLimit,
    itemWeight: weight?.text || "",
    itemWeightLb: weight?.lb,
    price,
  });
}

/** Wraps FAQ pairs into a schema.org FAQPage node (caller decides visibility). */
export function faqPageSchema(faqs: ProductFaq[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

/** Minimum answerable questions before we emit a FAQ surface at all. */
export const FAQ_MIN_QUESTIONS = 2;
