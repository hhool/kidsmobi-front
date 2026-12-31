/**
 * Shared renderer for the Chinese "browse guides by category" nav.
 *
 * WHY ONE HTML STRING RENDERER
 * ----------------------------
 * main.tsx mounts with createRoot().render(), not hydrateRoot, so the
 * prerendered DOM inside #root is discarded on hydration. Whatever the React
 * side emits is what a reader sees; whatever the prerender emits is what a
 * crawler reads. Two hand-written renderers would drift — one shared function
 * whose output both consumers paste verbatim is the only shape that cannot.
 *
 * Consumers:
 *   - scripts/prerender-pages.ts      -> renderZhHub() and renderZhGuideCategoryPages()
 *   - src/components/GuidesSection.tsx -> dangerouslySetInnerHTML on zh listing routes
 *
 * WHAT IT LINKS
 * -------------
 * The five Chinese category hubs (/zh/guides/<category-slug>/, audit 2026-12-31
 * M4) plus the Chinese hub itself. Those are the ONLY real Chinese routes on the
 * guides category axis: /zh/guides/<topic> and /zh/guides/<cat>/<topic>/ are not
 * built and must never be linked here (check:zh-inlinks walks zh pages and the
 * link guard follows hrefs).
 *
 * Chinese-only chrome. check:zh-english forbids English UI strings anywhere on
 * /zh pages, so every label comes from GUIDE_CATEGORY_LABELS[...].zh and the
 * section id is deliberately NOT "guide_category_index" (that id belongs to the
 * English-only index and guard check:guideindex asserts it never appears on zh).
 *
 * Deterministic: same bytes on every call, so the parity guard can compare the
 * delivered HTML against this exact string.
 */
import {
  GUIDE_CATEGORY_IDS,
  GUIDE_CATEGORY_LABELS,
  guideCategoryRouteSlug,
  type GuideCategoryId,
} from "./guidesCategoryTopic";

const esc = (value: string): string =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Section id. Distinct from the English "guide_category_index". */
export const ZH_GUIDE_CATEGORY_NAV_ID = "zh_guides_by_category";

/** "/zh/guides/<category-slug>/" for one guide category id. */
export function zhGuideCategoryHref(category: GuideCategoryId): string {
  return `/zh/guides/${guideCategoryRouteSlug(category)}/`;
}

/** Every href this nav emits, in order. Used by guards and self-tests. */
export function zhGuideCategoryNavHrefs(): string[] {
  return ["/zh/guides", ...GUIDE_CATEGORY_IDS.map((category) => zhGuideCategoryHref(category))];
}

/**
 * The complete nav section. `activeCategory` renders the current page's chip as
 * plain text with aria-current="page" instead of a self-link (the trail rule:
 * the page you are on is not a link to itself). Omit it on the hub.
 */
export function renderZhGuideCategoryNavHtml(activeCategory?: GuideCategoryId | ""): string {
  const chips = GUIDE_CATEGORY_IDS.map((category) => {
    const label = GUIDE_CATEGORY_LABELS[category].zh;
    const href = zhGuideCategoryHref(category);
    if (activeCategory && activeCategory === category) {
      return `<span aria-current="page" style="display:inline-block;margin:0 8px 8px 0;padding:7px 14px;border-radius:999px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:0.9rem;font-weight:700;">${esc(label)}</span>`;
    }
    return `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:7px 14px;border-radius:999px;background:#ffffff;border:1px solid #e2e8f0;color:#334155;font-size:0.9rem;text-decoration:none;">${esc(label)}</a>`;
  }).join("");

  const hubHref = "/zh/guides";
  const hubLink = activeCategory
    ? `<a href="${hubHref}" style="display:inline-block;margin:0 8px 8px 0;padding:7px 14px;border-radius:999px;background:#ffffff;border:1px solid #e2e8f0;color:#334155;font-size:0.9rem;text-decoration:none;">全部中文指南</a>`
    : `<span aria-current="page" style="display:inline-block;margin:0 8px 8px 0;padding:7px 14px;border-radius:999px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:0.9rem;font-weight:700;">全部中文指南</span>`;

  return `<section id="${ZH_GUIDE_CATEGORY_NAV_ID}" style="padding:18px 0 4px;">
  <h2 style="margin:0 0 10px;font-size:1.05rem;color:#0f172a;">按品类浏览中文指南</h2>
  <div>${hubLink}${chips}</div>
</section>`;
}