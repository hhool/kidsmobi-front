/**
 * Product rating / review-count resolution shared by both renderers.
 *
 * Most catalogue rows carry the marketplace star rating in top-level
 * `rating` ({ value } or number) and the review count in `reviewCount`. A few
 * rows ship with those fields empty while the scraped detail still records the
 * pair under `Product_Specifications.Item_Details` ("Rating": "4.7",
 * "Review Count": "1598" — e.g. kids_tricycles-b0cpscbgh4, whose product page
 * therefore emitted a Product node with neither aggregateRating nor review:
 * a Google Product snippet ERROR "Either offers, review, or aggregateRating
 * should be specified").
 *
 * This module derives the pair from those explicit Item_Details fields when
 * the top-level value is missing. It deliberately does NOT parse the free-text
 * "Customer Reviews" scrape blob or infer anything: only the two named fields
 * count, and only when the parsed value is a plausible 5-point rating / a
 * bounded count.
 *
 * Callers remain responsible for the plausibility gate on the count
 * (credibleReviewCount in src/lib/reviewSignal.ts) and for rendering the same
 * numbers visibly wherever they are marked up.
 */

import { credibleReviewCount } from "./reviewSignal";

const ITEM_DETAILS_KEYS = {
  rating: ["Rating", "Average Rating", "Customer Rating"],
  count: ["Review Count", "Reviews Count", "Rating Count", "Number of Reviews"],
} as const;

function itemDetails(product: unknown): Record<string, unknown> | null {
  if (!product || typeof product !== "object") return null;
  const specs = (product as { Product_Specifications?: unknown }).Product_Specifications;
  if (!specs || typeof specs !== "object") return null;
  const details = (specs as Record<string, unknown>)["Item_Details"];
  return details && typeof details === "object" ? (details as Record<string, unknown>) : null;
}

function parseSpecNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const match = /(\d[\d,]*(?:\.\d+)?)/.exec(String(value));
  if (!match) return null;
  const parsed = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function readItemDetailsValue(product: unknown, keys: readonly string[]): number | null {
  const details = itemDetails(product);
  if (!details) return null;
  for (const key of keys) {
    if (!(key in details)) continue;
    const parsed = parseSpecNumber(details[key]);
    if (parsed != null) return parsed;
  }
  return null;
}

/**
 * Star rating on the 5-point marketplace scale, or null. Top-level `rating`
 * wins; otherwise the explicit Item_Details "Rating" field, accepted only
 * when it falls in (0, 5].
 */
export function resolveProductRatingValue(product: unknown): number | null {
  if (!product || typeof product !== "object") return null;
  const rating = (product as { rating?: unknown }).rating;
  if (rating && typeof rating === "object" && typeof (rating as { value?: unknown }).value === "number") {
    const value = (rating as { value: number }).value;
    if (Number.isFinite(value) && value > 0) return value;
  }
  if (typeof rating === "string") {
    const parsed = parseSpecNumber(rating);
    if (parsed != null && parsed > 0 && parsed <= 5) return parsed;
  }
  if (typeof rating === "number" && Number.isFinite(rating) && rating > 0) return rating;

  const fromSpec = readItemDetailsValue(product, ITEM_DETAILS_KEYS.rating);
  return fromSpec != null && fromSpec > 0 && fromSpec <= 5 ? fromSpec : null;
}

/**
 * Raw marketplace review count (positive whole number), or null. Top-level
 * `reviewCount` wins; otherwise the explicit Item_Details "Review Count"
 * field. NOT gated here — pipe the result through credibleReviewCount()
 * before publishing it.
 */
export function resolveProductReviewCount(product: unknown): number | null {
  if (!product || typeof product !== "object") return null;
  const raw = (product as { reviewCount?: unknown }).reviewCount;
  const top = Number(raw);
  if (Number.isFinite(top) && top > 0) return Math.trunc(top);

  const fromSpec = readItemDetailsValue(product, ITEM_DETAILS_KEYS.count);
  return fromSpec != null && fromSpec > 0 ? Math.trunc(fromSpec) : null;
}

/**
 * Both values at once: `rating` already plausible (or null), `count` already
 * through credibleReviewCount (or null) — the exact pair every aggregateRating
 * block must agree on.
 */
export function resolveProductRatingPair(product: unknown): {
  ratingValue: number | null;
  ratingCount: number | null;
} {
  const ratingValue = resolveProductRatingValue(product);
  const ratingCount = credibleReviewCount(resolveProductReviewCount(product));
  return { ratingValue, ratingCount };
}