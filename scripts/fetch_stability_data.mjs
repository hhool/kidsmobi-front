// Generate src/data/stabilityData.generated.ts from the site's CMS product snapshot.
//
// Plan-B Asset 6 (stability & "stable track"). Search Console showed the only
// three queries this domain ranks inside the top 20 for are all about a
// *stable track* balance bike (see doc/gsc-2026-10-13-analysis_zh.md) — so the
// page this dataset feeds answers that question from the catalogue rather than
// from adjectives.
//
// The honest finding is baked into the numbers, not the prose: parents search
// for a measurable, one makes that measurement public. Everything here is
// normalized from the CMS export by the same rules the weight dataset uses.
// Where a listing does not publish something, the field stays null and the
// page says the field is missing instead of filling it in.
//
// Usage:  npm run data:stability
//         (or: node scripts/fetch_stability_data.mjs [export.json] [out.ts])
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { publishedProducts } from "./lib/publishedProducts.mjs";
import { finalProductUrl } from "./lib/productUrlOverrides.mjs";
import { dirname, resolve } from "node:path";

const repoRoot = resolve(process.cwd());
// SOURCE OF RECORD: the CMS snapshot, not a hand-carried export file.
//
// This generator used to default to doc/cms-export-1784286890682.json — a
// one-off export taken 2026-08-15 with 175 products. The live catalogue is 197
// and the page's whole argument is a coverage COUNT ("1 of 13 publishes a wheel
// spacing"), so a stale source silently understates every sentence on the page
// and omits products that launched afterwards. scripts/cms-snapshots/ is the
// same file the build itself renders from, which makes the page's numbers
// impossible to desynchronise from the site it describes.
//
// Pass an explicit path to override (the old export still works).
const exportPath = resolve(repoRoot, process.argv[2] || "scripts/cms-snapshots/products.json");
const OUT_FILE = resolve(repoRoot, process.argv[3] || "src/data/stabilityData.generated.ts");

const CATEGORY_SLUG = {
  balance_bike: "balance-bikes",
  kids_bikes: "kids-bikes",
  kids_tricycles: "kids-tricycles",
  kids_push_ride_ons: "ride-ons",
  kids_pull_along_wagons: "wagons",
  electric_vehicles: "electric-cars",
  scooters: "kids-scooters",
  car_seat: "safety-seats",
};

/**
 * The category id for a record, normalised to the pre-2026-11 spelling.
 *
 * The CMS snapshot stores the short form ("balance", "bicycle", "scooter");
 * the older export stored the long form ("balance_bike", "kids_bikes"). Both
 * must resolve to the same bucket, otherwise filtering on the long form alone
 * returns 0 rows from a perfectly good snapshot — which is exactly the failure
 * that made the whole dataset look empty on the first refresh attempt.
 */
const CATEGORY_ALIASES = {
  balance: "balance_bike",
  bicycle: "kids_bikes",
  scooter: "scooters",
  electric_car: "electric_vehicles",
  tricycle: "kids_tricycles",
  safety_seat: "car_seat",
};

const EMPTY = new Set(["", "n/a", "na", "none", "null", "-", "0", "unknown", "unspecified"]);
const isEmpty = (v) => !v || EMPTY.has(String(v).trim().toLowerCase());

/** Resolve a record's category to the canonical long-form id, or "". */
function categoryOf(product) {
  const raw = String(product?.category || "").trim();
  if (!raw) return "";
  return CATEGORY_ALIASES[raw] || raw;
}

const round1 = (n) => Math.round(n * 10) / 10;
/** Geometry figures keep their stated precision — 1.45 in must not become 1.5. */
const round2 = (n) => Math.round(n * 100) / 100;

function shortName(name, max = 78) {
  const s = String(name || "").trim();
  return s.length <= max ? s : s.slice(0, max - 1).trimEnd() + "…";
}

const M = (p) => p?.Product_Specifications?.Measurements || {};
const F = (p) => p?.Product_Specifications?.Features_Specs || {};
const C = (p) => p?.Product_Specifications?.Materials_Care || {};
const D = (p) => p?.Product_Specifications?.Item_Details || {};

/** Inches, from values like "12 Inch". */
function parseInches(text) {
  if (isEmpty(text)) return null;
  const m = String(text).match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : null;
}

function parsePounds(text) {
  if (isEmpty(text)) return null;
  const raw = String(text).trim();
  const num = parseFloat(raw.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(num) || num <= 0) return null;
  return /kilo|\bkg\b/i.test(raw) ? round1(num * 2.20462) : round1(num);
}

function parsePrice(text) {
  if (isEmpty(text)) return null;
  const m = String(text).match(/(\d+(?:\.\d{1,2})?)/);
  return m ? parseFloat(m[1]) : null;
}

/** Individual copy fragments, before joining — the unit a real sentence lives in. */
/**
 * Every clause of retailer copy for a record, as separate strings.
 *
 * FIELD MOVE, 2026-11: the CMS snapshot keeps this prose in the top-level
 * `features` array. The old export kept it in
 * `Product_Specifications.Additional_Details["Top Features" | "Decision Signals"]`
 * — a location 196 of 197 current records no longer populate. Reading only the
 * old location is what made a refresh report "0 publish a wheel spacing" on a
 * catalogue that plainly still contains that sentence. Both locations are read,
 * old first, so neither source can lose copy the other still has.
 */
function listingSegments(p) {
  const spec = p?.Product_Specifications || {};
  const parts = [p?.name];
  for (const key of ["Top Features", "Decision Signals"]) {
    const v = spec.Additional_Details?.[key];
    if (Array.isArray(v)) parts.push(...v.map(String));
    // Some records store these as one pipe-delimited string rather than a list;
    // splitting keeps every clause its own unit for citation.
    else if (v) parts.push(...String(v).split("|"));
  }
  // Current snapshot location: the curated feature list is the richest source
  // of listing copy, and it is the field the site itself renders.
  if (Array.isArray(p?.features)) parts.push(...p.features.map(String));
  if (Array.isArray(p?.en?.features)) parts.push(...p.en.features.map(String));
  const feats = spec.Category_Attributes?.features;
  if (Array.isArray(feats)) parts.push(...feats.map(String));
  return parts.filter(Boolean);
}

function listingText(p) {
  return listingSegments(p).join(" | ");
}

// The measurement parents are actually searching for. Matched against listing
// copy only — no field in the CMS snapshot carries a track width.
//
// SEPARATOR CLASS: `[\s\-]*` instead of `\s*` between the number and the unit.
// Real listings hyphenate the compound adjective ("a 5.1-inch front wheel
// spacing"), and the space-only pattern missed exactly that one record — the
// single bike in the catalogue that publishes a wheel spacing at all. The page's
// headline claim ("one of fifteen states a wheel spacing") was correct about the
// copy and wrong about the count, and only because of this character class.
const TRACK_SPACING_RE =
  /(\d+(?:\.\d+)?)[\s\-]*(?:inch|in\b|")[\s\-]*(?:front[\s\-]+)?wheel[\s\-]+spacing/i;
const TIRE_WIDTH_RE = /(\d+(?:\.\d+)?)[\s\-]*(?:inch|in\b|")[\s\-]*wheel[\s\-]+width/i;
const STEERING_LIMIT_RE = /(\d+(?:\.\d+)?)\s*°\s*(?:limited|limit)[\s\-]*steering/i;
const MAX_LOAD_RE = /supports?\s+up\s+to\s+(\d+(?:\.\d+)?)\s*lbs/i;

// Four wheels is the single biggest stability decision a first-bike maker takes,
// and it is stated in copy rather than in any spec field. Anything we cannot
// read out stays null — we never assume a two-wheeler.
const FOUR_WHEEL_RE = /\b4[\s-]?wheels?\b|four[\s-]?wheels?\b/i;
const TWO_WHEEL_RE = /\b2[\s-]?wheels?\b|two[\s-]?wheels?\b|\bdual[\s-]?wheels?\b/i;

// Claims, kept separately from measurements: the page must be able to say
// "X of Y listings *claim* stability" without implying anyone verified it.
const SIGNAL_PATTERNS = [
  { key: "anti_tip", re: /anti[- ]?tip|no[- ]?tipp|tip[- ]resistant|prevent[s]? (?:the )?tipping/i },
  { key: "low_center_of_gravity", re: /low(?:er)? center of gravity|centre of gravity/i },
  { key: "limited_steering", re: /limited steering|steer(?:ing)? limit/i },
  { key: "wide_stance", re: /wide (?:and )?(?:tough |sturdy )?(?:carbon steel |steel )?frame|wide wheel|wider wheel/i },
  { key: "stable", re: /\bstable\b|\bstability\b/i },
];

/** "EVA foam wheel | EVA Foam / Flat-free" -> "EVA foam (flat-free)". null when unspecified. */
function tireClass(raw) {
  if (isEmpty(raw)) return null;
  let text = String(raw);
  if (text.includes("|")) text = text.split("|").pop();
  if (/^[\d.\s]+$/.test(text)) return null; // the field sometimes leaks a wheel count
  if (/eva|foam|flat[- ]free/i.test(text)) return "EVA foam (flat-free)";
  if (/rubber/i.test(text)) return "Rubber";
  if (/plastic/i.test(text)) return "Plastic";
  return null;
}

function frameClass(raw) {
  if (isEmpty(raw)) return null;
  const text = String(raw).trim();
  if (/^(ultra lightweight|lightweight)$/i.test(text)) return "Not specified";
  return text;
}

function firstNumber(text, re, keepPrecision = false) {
  const m = String(text).match(re);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  return keepPrecision ? round2(n) : round1(n);
}

/**
 * The copy fragment a measurement came from, so a reader can check the extraction
 * instead of trusting our regex. Sentences are taken whole from the source list —
 * splitting on "." here would happily cut "5.1-inch" in half.
 */
function evidenceSentence(p, re) {
  const hit = listingSegments(p)
    .map((s) => s.trim())
    .filter((s) => re.test(s))
    .sort((a, b) => b.length - a.length)[0];
  if (!hit) return null;
  return hit.length <= 320 ? hit : `${hit.slice(0, 319).trimEnd()}…`;
}

async function main() {
  const raw = JSON.parse(readFileSync(exportPath, "utf8"));
  // Same Stage-1 prune filter as fetch_age_data.mjs — see scripts/lib/publishedProducts.mjs.
  // Both input shapes are accepted: the snapshot is a bare array, the older
  // export nests it under data.collections.products.
  const sourceRecords = Array.isArray(raw)
    ? raw
    : raw?.data?.collections?.products || raw?.products || [];
  const { products } = publishedProducts(sourceRecords);
  const retrievedAt = new Date().toISOString().slice(0, 10);

  // Catalog-wide context: across every product we track, how many publish a
  // wheel-spacing figure at all. This is the sentence the whole page rests on.
  let catalogTrackSpacing = 0;
  for (const p of products) {
    if (firstNumber(listingText(p), TRACK_SPACING_RE) != null) catalogTrackSpacing += 1;
  }

  const balanceBikes = [];
  for (const p of products.filter((x) => categoryOf(x) === "balance_bike")) {
    const copy = listingText(p);
    const trackSpacingIn = firstNumber(copy, TRACK_SPACING_RE, true);
    const tireWidthIn = firstNumber(copy, TIRE_WIDTH_RE, true);
    const steeringLimitDeg = firstNumber(copy, STEERING_LIMIT_RE, true);
    const maxLoadLb = firstNumber(copy, MAX_LOAD_RE);

    let wheelCount = null;
    let wheelCountEvidence = null;
    if (FOUR_WHEEL_RE.test(copy)) {
      wheelCount = 4;
      wheelCountEvidence = (copy.match(FOUR_WHEEL_RE) || [])[0];
    } else if (TWO_WHEEL_RE.test(copy)) {
      wheelCount = 2;
      wheelCountEvidence = (copy.match(TWO_WHEEL_RE) || [])[0];
    }

    const stabilitySignals = SIGNAL_PATTERNS.filter((s) => s.re.test(copy)).map((s) => s.key);

    // The raw sentence a measurement came from, so a reader can check the maths
    // instead of trusting our regex. Only kept for rows that publish geometry.
    const quotedEvidence = trackSpacingIn != null ? evidenceSentence(p, TRACK_SPACING_RE) : null;

    balanceBikes.push({
      id: p.id,
      brand: p.brand || null,
      name: shortName(p.name),
      wheelCount,
      wheelCountEvidence,
      wheelSizeIn: parseInches(M(p)["Wheel Size"]),
      trackSpacingIn,
      tireWidthIn,
      steeringLimitDeg,
      maxLoadLb,
      hasNumericGeometry: trackSpacingIn != null || tireWidthIn != null || steeringLimitDeg != null,
      // The field was renamed. The old export used Materials_Care["Tire"]; the
      // current CMS splits it into "Tire Material" (57 records) and "Wheel
      // Material" (47), with "Tire Type" describing construction rather than
      // material. Reading only the old key reported 0 of 14 publishing a tire
      // material, which is not what the catalogue says.
      tireClass: tireClass(
        C(p)["Tire Material"] ?? C(p)["Wheel Material"] ?? C(p)["Tire"],
      ),
      // Materials_Care, not Features_Specs. The old export duplicated the frame
      // field under Features_Specs; the current CMS stores it only under
      // Materials_Care (with Category_Attributes as a second copy). Reading the
      // old path alone made every frame read as "Not specified" and dropped the
      // coverage count from 13/13 to 0/14 — the exact inverse of the truth.
      frameMaterial: frameClass(
        C(p)["Frame Material"] ?? F(p)["Frame Material"] ?? p?.Category_Attributes?.["Frame Material"],
      ),
      weightLb: parsePounds(M(p)["Item Weight"]),
      priceUsd: parsePrice(M(p)["Price"] ?? p.price),
      stabilitySignals,
      rating: isEmpty(D(p)["Rating"]) ? null : parseFloat(D(p)["Rating"]),
      reviewCount: isEmpty(D(p)["Review Count"])
        ? null
        : parseInt(String(D(p)["Review Count"]).replace(/[^0-9]/g, ""), 10) || null,
      ageText: isEmpty(F(p)["Age Range"]) ? null : String(F(p)["Age Range"]).split("|").pop().trim(),
      productUrl: finalProductUrl(p.id, `/products/${CATEGORY_SLUG[p.category] || "balance-bikes"}/${p.id}`),
      quotedEvidence,
    });
  }

  balanceBikes.sort((a, b) => {
    if (a.hasNumericGeometry !== b.hasNumericGeometry) return a.hasNumericGeometry ? -1 : 1;
    if ((a.wheelCount ?? 0) !== (b.wheelCount ?? 0)) return (b.wheelCount ?? 0) - (a.wheelCount ?? 0);
    return (a.brand || "").localeCompare(b.brand || "");
  });

  const listed = balanceBikes.length;
  const count = (fn) => balanceBikes.filter(fn).length;

  const coverage = {
    listed,
    withTrackSpacing: count((b) => b.trackSpacingIn != null),
    withTireWidth: count((b) => b.tireWidthIn != null),
    withSteeringLimit: count((b) => b.steeringLimitDeg != null),
    withNumericGeometry: count((b) => b.hasNumericGeometry),
    withWheelSize: count((b) => b.wheelSizeIn != null),
    withWheelCount: count((b) => b.wheelCount != null),
    withTireClass: count((b) => b.tireClass != null),
    withFrameMaterial: count((b) => b.frameMaterial != null && b.frameMaterial !== "Not specified"),
    withMaxLoad: count((b) => b.maxLoadLb != null),
    withStabilityClaim: count((b) => b.stabilitySignals.length > 0),
    fourWheel: count((b) => b.wheelCount === 4),
  };

  // The one listing that publishes geometry, surfaced for the page to quote.
  const published = balanceBikes.filter((b) => b.hasNumericGeometry);

  const wheelSizeGroups = {};
  for (const b of balanceBikes) {
    const key = b.wheelSizeIn == null ? "not listed" : `${b.wheelSizeIn}"`;
    wheelSizeGroups[key] = (wheelSizeGroups[key] || 0) + 1;
  }

  const dataset = {
    source: {
      name: "BalanceBikeToddler CMS product specification snapshot",
      exportFile: exportPath.split(/[\\/]/).pop(),
      retrievedAt,
      note:
        "Wheel counts, stability claims and every geometry figure are read out of listing copy in the site's CMS, synced from retailer and manufacturer pages. Nothing here is measured by us. Verify against the manufacturer before purchase.",
    },
    method: {
      categoryIncluded: "balance_bike",
      fields: {
        wheelSize: "Product_Specifications.Measurements['Wheel Size']",
        itemWeight: "Product_Specifications.Measurements['Item Weight']",
        tire: "Product_Specifications.Materials_Care['Tire']",
        frame: "Product_Specifications.Features_Specs['Frame Material']",
      },
      textMinedFields: [
        "trackSpacingIn — \\d+(?:\\.\\d+)?[\\s\\-]*(?:inch|in)[\\s\\-]*(?:front[\\s\\-]+)?wheel[\\s\\-]+spacing",
        "tireWidthIn — \\d+(?:\\.\\d+)?[\\s\\-]*(?:inch|in)[\\s\\-]*wheel[\\s\\-]+width",
        "steeringLimitDeg — \\d+(?:\\.\\d+)?\\s*°\\s*(?:limited|limit)[\\s\\-]*steering",
        "maxLoadLb — supports? up to \\d+ lbs",
        "wheelCount — \\b4[\\s-]?wheels?\\b|four[\\s-]?wheels?\\b (then the two-wheel equivalent)",
      ],
      unknownPolicy: "anything the listing does not state stays null and is reported as unspecified",
      minutesPolicy:
        'values such as "Ultra Lightweight" in the frame field are treated as a missing material, not as a real one',
    },
    catalog: {
      productsScanned: products.length,
      withTrackSpacing: catalogTrackSpacing,
    },
    coverage,
    balanceBikes,
    publishedGeometry: published.map((b) => ({
      brand: b.brand,
      name: b.name,
      trackSpacingIn: b.trackSpacingIn,
      tireWidthIn: b.tireWidthIn,
      steeringLimitDeg: b.steeringLimitDeg,
      wheelCount: b.wheelCount,
      wheelSizeIn: b.wheelSizeIn,
      productUrl: b.productUrl,
      quote: b.quotedEvidence,
    })),
    wheelSizeGroups,
  };

  mkdirSync(dirname(OUT_FILE), { recursive: true });
  writeFileSync(
    OUT_FILE,
    `// AUTO-GENERATED by scripts/fetch_stability_data.mjs — do not edit by hand.\n` +
      `// Run \`npm run data:stability\` to refresh from the CMS snapshot.\n` +
      `export const STABILITY_DATASET = ${JSON.stringify(dataset, null, 2)};\n`,
    "utf8",
  );

  console.log(
    `[stability] wrote ${OUT_FILE}: ${listed} balance bikes, ` +
      `${coverage.withTrackSpacing} publish a wheel spacing, ` +
      `${coverage.withNumericGeometry} publish any numeric geometry, ` +
      `${coverage.withWheelSize} publish a wheel size, ${coverage.withTireClass} publish a tire material.`,
  );
  console.log(
    `[stability] catalog-wide: ${catalogTrackSpacing} of ${products.length} products publish a wheel-spacing figure.`,
  );
}

main().catch((err) => {
  console.error("[stability] failed:", err);
  process.exit(1);
});
