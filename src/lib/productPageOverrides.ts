/**
 * Answer-first overrides for product detail pages.
 *
 * Product detail <title> / <meta description> are generated from the listing
 * name and cardSummary, so a page that ranks #1 for a question query (“is
 * joystar a good kids bike”) still ships a spec-style snippet that answers
 * nothing. A repo-owned override lets the tab title and snippet answer the
 * question while the visible H1 stays the product name, exactly like
 * seoTitleOverrides.ts does for guides and reviews. The answer text itself
 * lives in the CMS verdict (en.editorVerdict), so the static HTML, the hydrated
 * SPA, the Product JSON-LD reviewBody and the verdict block all say the same
 * thing — nothing here invents a claim the record does not support.
 *
 * Both renderers read this module:
 *   - scripts/prerender-pages.ts       (renderProductDetailPage)
 *   - src/App.tsx                      (buildProductDetailTitle / Description)
 *
 * The value is the COMPLETE <title> (brand suffix included) and the complete
 * meta description (≤158 chars, same cap the prerender applies).
 */
export type ProductPageOverride = {
  en?: { title: string; description: string };
  zh?: { title: string; description: string };
};

export const PRODUCT_PAGE_OVERRIDES: Record<string, ProductPageOverride> = {
  /**
   * 2026-12-20 GSC traffic analysis: "is joystar a good kids bike" held
   * position 1.0 for 12 impressions in the week of 12-13 with 0 clicks, on a
   * product page whose <title> was "JOYSTAR 12 14 16 18 Inch Kids Bike Review"
   * and whose description opened with "Best for: 2-10 years…". The record
   * itself carries the answer (8.6/10 at $105.99, 10.91 lb carbon steel frame,
   * coaster brake, first pedal-bike riders; owner reports of chain and
   * training-wheel failures). The verdict in the CMS now opens with the
   * question, and these two strings make the snippet answer it too.
   */
  "kids_bikes-b0cmc155zd": {
    en: {
      title: "Is JOYSTAR a Good Kids Bike? Review | KidsTravelLab",
      description:
        "Is JOYSTAR a good kids bike? Mostly yes for a first pedal bike: 8.6/10 at $105.99 — but owners report chain and training-wheel durability problems.",
    },
  },
};

/** The override for a product in one language, or undefined when it has none. */
export function productPageOverride(
  id: string | undefined | null,
  lang: "en" | "zh",
): { title: string; description: string } | undefined {
  const entry = PRODUCT_PAGE_OVERRIDES[String(id || "").trim().toLowerCase()];
  return entry ? entry[lang] : undefined;
}
