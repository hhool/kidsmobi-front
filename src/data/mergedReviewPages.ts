/**
 * Cannibalisation merges: one product had two self-canonical URLs describing
 * the same bike — a single-review page (which earns the clicks and carries the
 * editorial verdict/pros/cons) and a single-product page (template-generated
 * specs/features/FAQ). The review survives; the product URL is retired into it
 * with an exact 301.
 *
 * Declared here, beside the data rather than inside either renderer, so the
 * prerender, the SPA and the guards can all read the same answer. The 301 is
 * published by the prerender into dist/data/legacy-redirects.json and mirrored
 * to the Worker by scripts/sync_redirects_to_worker.mjs — do not add a second
 * copy of the rule to public/_redirects.
 */

export const MERGED_CUBSALA_PRODUCT_ID = "kids_bikes-b0c772bkg2";

export const MERGED_CUBSALA_REVIEW_ROUTE =
  "/reviews/single/cubsala-12-14-16-18-inch-kids-bike-reviews-bmx-style";

export const MERGED_CUBSALA_PRODUCT_ROUTE = `/products/kids-bikes/${MERGED_CUBSALA_PRODUCT_ID}`;

/** Retired URL -> surviving URL. Exact-only: one URL moves, never a prefix. */
export const MERGED_PRODUCT_REVIEW_REDIRECTS: ReadonlyArray<readonly [string, string]> = [
  [MERGED_CUBSALA_PRODUCT_ROUTE, MERGED_CUBSALA_REVIEW_ROUTE],
];

export function isMergedProductId(id: string | undefined | null): boolean {
  return String(id || "").trim().toLowerCase() === MERGED_CUBSALA_PRODUCT_ID;
}

/** Where a retired product's "full page" link should point instead. */
export function mergedProductFallbackHref(id: string | undefined | null): string | null {
  return isMergedProductId(id) ? "/products/kids-bikes/" : null;
}
