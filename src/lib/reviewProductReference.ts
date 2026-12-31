/**
 * Review → catalogue product reference resolution.
 *
 * A CMS evaluation names the product it tests through `productId` /
 * `productIds`. Most references are the catalogue id verbatim, but a few
 * published reviews point at a reference that does not resolve against the
 * published catalogue:
 *
 *   - two reference a listing the prune plan retired into a surviving listing
 *     (`stroller-b0b7nl6kwn` → `stroller-b0b7mfs2w4` stage-2 colourway,
 *     `stroller-b08316hk9p` → `stroller-b08316k3lg` stage-1 duplicate). The
 *     survivor IS the same manufacturer model the review describes, and the
 *     survivor page is published. Following the prune map resolves them;
 *   - one stores a bare ASIN (`B0G5KD8BTZ`) whose cover-image provenance
 *     (`Rank_5_ASIN_B0FWKK3JXX_First Ride On 36V ...`) and whose full spec
 *     list (36V 9Ah, dual 200W / 400W total, 5–8 mph, 132 lb, 14 in EVA) match
 *     `electric_vehicles-b0fwkk3jxx`. Explicit alias below;
 *   - two have no catalogue record at all:
 *       · Graco TurboBooster 2.0 backless booster — no row exists anywhere in
 *         the snapshot, so there is nothing truthful to attach;
 *       · WEIZE Kids Bikes Helmet — the only helmet row is a DIFFERENT product
 *         (an Exclusky helmet, `electric_vehicles-b07cjv1975`). Attaching its
 *         marketplace rating to a review the page titles and argues as WEIZE
 *         would misattribute it, so this stays unresolved.
 *     Those two are answered structurally by the review schema: the
 *     `itemReviewed` Product carries a nested editorial `review` instead of an
 *     aggregateRating (Google's Product snippet rule needs one of
 *     review / aggregateRating / offers; `offers` is forbidden site-wide).
 *
 * Both renderers (scripts/prerender-pages.ts and
 * src/components/EvaluationsSection.tsx) resolve review references through
 * `resolveReviewReferenceProduct`, so the visible product link, the FAQ facts
 * and the JSON-LD — and the hydrated SPA view — always agree on what a review
 * tested.
 */
import { PRUNED_PRODUCTS } from "../data/prunedProducts.generated";
import { PRUNED_VARIANT_PRODUCTS } from "../data/prunedVariantProducts.generated";

type DuplicateMap = Record<string, string>;

/** Reviewer attribution used in review structured data (normalised to the editorial desk). */
export const EDITORIAL_TEAM_NAME = "BalanceBikeToddler Editorial Team";

/**
 * Explicit reference → catalogue id aliases, keyed by the normalised full
 * reference OR its bare ASIN tail. Only evidence-backed entries belong here;
 * "no record" stays unresolved on purpose.
 */
export const REVIEW_REFERENCE_ALIASES: Record<string, string> = {
  // eval-single-electric_vehicles-B0G5KD8BTZ: evaluation productId is the bare
  // ASIN "B0G5KD8BTZ"; the reviewed 36V 2-seater UTV is
  // electric_vehicles-b0fwkk3jxx (cover source Rank_5_ASIN_B0FWKK3JXX, specs
  // 36V/9Ah, 200W dual, 5–8 mph, 132 lb, 14" EVA, 86 lb, 55 in all match).
  b0g5kd8btz: "electric_vehicles-b0fwkk3jxx",
};

const normalizeRef = (value: unknown): string => String(value ?? "").trim().toLowerCase();

const tailAsin = (id: string): string => {
  const tail = id.split("-").pop() || "";
  return /^[a-z0-9]{10}$/.test(tail) ? tail : "";
};

function pruneSurvivors(): DuplicateMap[] {
  return [
    (PRUNED_PRODUCTS as { duplicateOf?: DuplicateMap }).duplicateOf || {},
    (PRUNED_VARIANT_PRODUCTS as { duplicateOf?: DuplicateMap }).duplicateOf || {},
  ];
}

/**
 * Every id the prune plans retired. Written as the prune-key side, lowercased.
 *
 * These listings are not part of the published catalogue any more: they were
 * 301'd into a surviving listing and the prerender's product map (built from
 * the CMS snapshot) does not contain them. The SPA, however, still merges the
 * static `modelsDataShards` fallback into productsData, and those shards were
 * generated before the prune — so the retired rows are present in the browser
 * and an exact-id lookup can land on one of them. That is what split the
 * hydrated Mompush review (`stroller-b0b7nl6kwn`, $179.99, 40 lb) from its
 * prerendered HTML (`stroller-b0b7mfs2w4`, $189.99, 0-36 months) and made the
 * visible FAQ disagree with the FAQPage schema. A retired id must never be
 * returned as the reviewed product; the survivor it maps to is the record.
 */
function retiredPruneIds(): Set<string> {
  const out = new Set<string>();
  for (const map of pruneSurvivors()) {
    for (const duplicateId of Object.keys(map)) out.add(normalizeRef(duplicateId));
  }
  return out;
}

/**
 * Ordered catalogue ids a review reference stands for:
 * the reference itself, then any prune survivor / explicit alias (matched by
 * full id or bare ASIN tail).
 */
export function reviewReferenceCandidates(rawId: unknown): string[] {
  const normalized = normalizeRef(rawId);
  if (!normalized) return [];
  const out: string[] = [];
  const push = (value: unknown) => {
    const id = normalizeRef(value);
    if (id && !out.includes(id)) out.push(id);
  };

  push(normalized);
  const tail = tailAsin(normalized);

  push(REVIEW_REFERENCE_ALIASES[normalized]);
  if (tail) push(REVIEW_REFERENCE_ALIASES[tail]);

  for (const map of pruneSurvivors()) {
    for (const [duplicateId, survivorId] of Object.entries(map)) {
      const candidate = normalizeRef(duplicateId);
      if (candidate === normalized || (tail && tailAsin(candidate) === tail)) {
        push(survivorId);
      }
    }
  }

  return out;
}

/**
 * Prefix → category ids a catalogue record with that id prefix may carry.
 * Mirrors the prerender's `hasConsistentProductCategory` (miscategorised rows
 * like `electric_vehicles-b07cjv1975` stored under "kids_bikes" must not be
 * attached to a review that names a different product family).
 */
const PREFIX_ALLOWED_CATEGORIES: Record<string, string[]> = {
  balance_bike: ["balance_bike"],
  kids_bikes: ["kids_bikes"],
  kids_scooters: ["kids_scooters", "scooters"],
  electric_vehicles: ["electric_vehicles", "electric_car"],
  stroller: ["stroller"],
  car_seat: ["car_seat"],
  kids_tricycles: ["kids_tricycles"],
  kids_push_ride_ons: ["kids_push_ride_ons"],
  kids_pull_along_wagons: ["kids_pull_along_wagons"],
  playard: ["playard"],
};

/**
 * True when a catalogue record's id prefix agrees with its stored category.
 * A record with no category at all is not evidence of a mismatch and passes.
 */
export function isCategoryConsistentReferenceProduct(product: {
  id?: unknown;
  categoryId?: unknown;
  category?: unknown;
}): boolean {
  const id = normalizeRef(product?.id);
  const prefix = id.split("-")[0] || "";
  const allowed = PREFIX_ALLOWED_CATEGORIES[prefix];
  if (!allowed) return true;
  const category = normalizeRef(product?.categoryId) || normalizeRef(product?.category);
  if (!category) return true;
  return allowed.includes(category);
}

/**
 * Resolve a review's product reference against a catalogue list. Every
 * candidate is tried for an exact id match first; only then for a tail-ASIN
 * match (the historical behaviour for bare-ASIN references), preserving list
 * order for ties. Exact-first matters when the list mixes CMS rows with the
 * Worker v2 fallback, whose productId can be a bare ASIN: the retired prune
 * duplicate `B08316HK9P` (lowercased `b08316hk9p`) used to win the tail match
 * for candidate `stroller-b08316hk9p` before the prune survivor
 * `stroller-b08316k3lg` was ever exact-matched, so the hydrated Evenflo
 * review quoted the duplicate's $296.99 / 4.4 instead of the survivor.
 * Category-inconsistent records are skipped so both renderers agree.
 */
export function resolveReviewReferenceProduct<
  T extends { id?: unknown; categoryId?: unknown; category?: unknown },
>(rawId: unknown, products: Iterable<T>): T | null {
  const candidates = reviewReferenceCandidates(rawId);
  if (!candidates.length) return null;

  const retired = retiredPruneIds();
  const index: Array<{ id: string; item: T }> = [];
  for (const item of products) {
    const id = normalizeRef(item?.id);
    // A retired duplicate is skipped even when a fallback data source still
    // carries it — the review's reference to it resolves via the survivor
    // candidate reviewReferenceCandidates() already appended.
    if (id && !retired.has(id) && isCategoryConsistentReferenceProduct(item)) index.push({ id, item });
  }
  if (!index.length) return null;

  for (const candidate of candidates) {
    const exact = index.find((entry) => entry.id === candidate);
    if (exact) return exact.item;
  }
  for (const candidate of candidates) {
    const candidateTail = candidate.split("-").pop() || "";
    if (!candidateTail) continue;
    const tailMatch = index.find((entry) => (entry.id.split("-").pop() || "") === candidateTail);
    if (tailMatch) return tailMatch.item;
  }
  return null;
}

/**
 * The editorial Review nested inside an `itemReviewed` Product when that
 * Product carries no AggregateRating. Same shape as the product page's
 * editorial review (author = editorial desk, 10-point rating, body = verdict),
 * so the Product snippet rule ("review, aggregateRating or offers") is met
 * without inventing a marketplace rating.
 *
 * A nested review is omitted when the prose body is empty: a bare rating with
 * no body is a claim the page cannot show.
 */
export function buildItemReviewedEditorialReview(input: {
  reviewBody?: string | null;
  ratingValue?: number | null;
  url: string;
  datePublished?: string | null;
}): Record<string, unknown> | null {
  const reviewBody = String(input.reviewBody ?? "").replace(/\s+/g, " ").trim();
  if (!reviewBody) return null;
  const score = Number(input.ratingValue);
  const hasScore = Number.isFinite(score) && score > 0;
  return {
    "@type": "Review",
    author: { "@type": "Organization", name: EDITORIAL_TEAM_NAME },
    url: input.url,
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    ...(hasScore
      ? {
          reviewRating: {
            "@type": "Rating",
            ratingValue: Math.round(score * 10) / 10,
            bestRating: 10,
            worstRating: 1,
          },
        }
      : {}),
    reviewBody,
  };
}