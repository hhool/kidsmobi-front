// Row-level `productUrl` overrides for the asset-table generators
// (fetch_age_data, fetch_size_data, fetch_stability_data, fetch_weight_data,
// fetch_kids_age_data, fetch_kids_price_data, fetch_kids_stability_data).
//
// WHY: those generators build `productUrl` from the product's category slug
// and id. Two catalogue rows no longer answer at that URL:
//
//   - kids_bikes-b0c772bkg2 was MERGED into its single review (see
//     src/data/mergedReviewPages.ts) — its product URL 301s to the review.
//     A link from a comparison table must go straight to the 200 target.
//   - balance_bike-b0d2ngj164 is a withheld record (its categoryId disagrees
//     with its id prefix), so it has no detail page; its only destination is
//     the balance-bike category hub, which is what the prerender's withheld
//     redirect table publishes.
//
// 2026-12-31 audit H6 found 8 of the 25 internal links to 301 targets were
// emitted from these generated tables. Keep this map beside the data so
// regenerating a table reproduces the fixed URLs; the values must equal the
// FINAL 200 destination (not the 301 source).
export const PRODUCT_URL_OVERRIDES = {
  "kids_bikes-b0c772bkg2": "/reviews/single/cubsala-12-14-16-18-inch-kids-bike-reviews-bmx-style",
  "balance_bike-b0d2ngj164": "/products/balance-bikes/",
};

/** Apply PRODUCT_URL_OVERRIDES to a generated row's productUrl. */
export function finalProductUrl(id, computed) {
  const key = String(id || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(PRODUCT_URL_OVERRIDES, key)
    ? PRODUCT_URL_OVERRIDES[key]
    : computed;
}