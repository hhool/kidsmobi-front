/**
 * Cannibalisation merges: one product had two self-canonical URLs describing
 * the same product — a single-review page (editorial verdict, scores, FAQ,
 * which earns the clicks) and a single-product page (template-generated
 * specs/features/FAQ). The review survives; the product URL is retired into it
 * with an exact 301.
 *
 * Declared here, beside the data rather than inside either renderer, so the
 * prerender, the SPA and the guards can all read the same answer. The 301 is
 * published by the prerender into dist/data/legacy-redirects.json and mirrored
 * to the Worker by scripts/sync_redirects_to_worker.mjs — do not add a second
 * copy of the rule to public/_redirects.
 *
 * 2026-12-21: Besrey (`scooters-b0bpxrvwyk`) joined the list. Its product page
 * and its single review answered the same "besrey scooter review" query; GSC
 * split the impressions across both (product 11, review 1 in 28 days) and
 * neither title said which page was the review. The review is the survivor;
 * its <title> is pinned in seoTitleOverrides.ts (the CMS title is long enough
 * that the 60-char cap dropped the "3-10" age range).
 */
export interface MergedProductEntry {
  productId: string;
  /** Surviving single-review route (no trailing slash: file route). */
  reviewRoute: string;
  /** Category hub the retired product's links point at instead. */
  hubRoute: string;
}

export const MERGED_PRODUCTS: ReadonlyArray<MergedProductEntry> = [
  {
    productId: "kids_bikes-b0c772bkg2",
    reviewRoute: "/reviews/single/cubsala-12-14-16-18-inch-kids-bike-reviews-bmx-style",
    hubRoute: "/products/kids-bikes/",
  },
  {
    productId: "scooters-b0bpxrvwyk",
    reviewRoute: "/reviews/single/besrey-kick-scooter-reviews-for-kids-ages-3-10",
    hubRoute: "/products/kids-scooters/",
  },
];

const MERGED_BY_ID: ReadonlyMap<string, MergedProductEntry> = new Map(
  MERGED_PRODUCTS.map((entry) => [entry.productId.toLowerCase(), entry]),
);

/** Only the product-detail path moved; its category hub is the route's segment. */
const productDetailRoute = (entry: MergedProductEntry): string => {
  const category = entry.hubRoute.replace(/^\/products\//, "").replace(/\/+$/, "");
  return `/products/${category}/${entry.productId}`;
};

/** Retired URL -> surviving URL. Exact-only: one URL moves, never a prefix. */
export const MERGED_PRODUCT_REVIEW_REDIRECTS: ReadonlyArray<readonly [string, string]> =
  MERGED_PRODUCTS.map((entry) => [productDetailRoute(entry), entry.reviewRoute] as const);

export function isMergedProductId(id: string | undefined | null): boolean {
  return MERGED_BY_ID.has(String(id || "").trim().toLowerCase());
}

/** Where a retired product's "full page" link should point instead. */
export function mergedProductFallbackHref(id: string | undefined | null): string | null {
  return MERGED_BY_ID.get(String(id || "").trim().toLowerCase())?.hubRoute ?? null;
}
