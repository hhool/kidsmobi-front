/**
 * Prerender bodies for the category guide pages (pillar / cluster / comparison).
 * Mirrors the family-page pattern: one module returns the static HTML for every
 * page, and the prose lives in src/data/categoryGuides.ts so the SPA component
 * and this script read from one source.
 *
 * RETIRED HUBS (S8): the 20 thin pillars that carried no product links are
 * retired into the seven directory hubs and 301 there — see
 * RETIRED_CATEGORY_GUIDE_REDIRECTS. They are filtered out by
 * ACTIVE_CATEGORY_GUIDE_LIST, so this module cannot resurrect a URL the Worker
 * now redirects.
 *
 * The HTML skeleton is shared (eyebrow chip, h1, lead, sections, related-guides
 * nav, byline footer). The prose inside is NOT shared — each guide carries its
 * own topic text, which is what keeps check-topic-pair-drift quiet.
 *
 * The byline footer carries class="byline" so the R-424 author audit passes on
 * the prerendered HTML (the same rule the SPA footer follows).
 */
import { ACTIVE_CATEGORY_GUIDE_LIST, type CategoryGuide } from "../src/data/categoryGuides";
import { renderHubRichMediaBlocksHtml } from "./richMediaHtml";
import type { HubRichMediaBlock } from "../src/lib/cmsD1Service";

// This file is imported by the prerender bundle, which runs under Node where
// SITE_ORIGIN is set. A literal here put the old domain into JSON-LD item URLs;
// it survived only because the HTML rewriter happens to rewrite the literal
// form too, which is luck rather than a source of truth.
const ORIGIN = (process.env.SITE_ORIGIN || "https://kidstravellab.com").replace(/\/+$/, "");

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Match the site's Breadcrumbs component (lucide Home + ChevronRight, 14px,
// currentColor) so the prerendered hub HTML looks identical to /products and
// /guides breadcrumbs.
const ICON_HOME = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;
const ICON_CHEVRON = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;

/** Short category label for the current-crumb, e.g. "Balance Bike". */
export function hubCrumbShort(title: string): string {
  return title.split(":")[0].trim();
}

export interface CategoryGuideRoutePage {
  route: string;
  title: string;
  description: string;
  body: string;
  keywords: string[];
  h1En: string;
  skipTitleH1: boolean;
  jsonLd: Array<Record<string, unknown>>;
}

function bodyFor(g: CategoryGuide, mediaHtml = ""): string {
  const crumbShort = hubCrumbShort(g.title);
  const breadcrumb = `
  <nav aria-label="Breadcrumb" style="display:flex;align-items:center;gap:8px;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#475569;margin-bottom:18px;">
    <a href="/" style="display:inline-flex;align-items:center;gap:6px;color:#475569;text-decoration:none;">${ICON_HOME}<span>Home</span></a>
    <span style="color:#cbd5e1;display:inline-flex;">${ICON_CHEVRON}</span>
    <a href="${esc(g.route)}" style="color:#475569;text-decoration:none;">${esc(crumbShort)}</a>
    <span style="color:#cbd5e1;display:inline-flex;">${ICON_CHEVRON}</span>
    <span style="color:#ea580c;">Toddler first-wheels family</span>
  </nav>`;

  const sections = g.sections
    .map(
      (s) => `
      <section style="margin-top:32px;">
        <h2 style="font-size:22px;font-weight:900;color:#0f172a;margin:0 0 12px;line-height:1.3;">${esc(s.heading)}</h2>
        ${s.paragraphs
          .map(
            (p) =>
              `<p style="font-size:15px;line-height:1.8;color:#334155;margin:0 0 12px;max-width:48rem;">${esc(p)}</p>`,
          )
          .join("\n")}
      </section>`,
    )
    .join("\n");

  const links = g.internalLinks
    .map(
      (href) =>
        `<li style="margin:0;"><a href="${esc(href)}" style="display:inline-block;border:1px solid #e2e8f0;background:#fff;border-radius:999px;padding:4px 12px;font-size:13px;color:#ea580c;text-decoration:none;">${esc(href)}</a></li>`,
    )
    .join("\n");

  return `
  ${breadcrumb}
  <header style="padding-bottom:28px;border-bottom:1px solid #e2e8f0;">
    <div style="display:inline-block;border:1px solid #bae6fd;background:#f0f9ff;border-radius:999px;padding:4px 12px;font-size:10px;font-weight:900;letter-spacing:.2em;text-transform:uppercase;color:#0284c7;margin-bottom:14px;">${esc(g.eyebrow)}</div>
    <h1 style="font-size:30px;font-weight:900;color:#020617;line-height:1.2;margin:0 0 14px;max-width:48rem;">${esc(g.h1)}</h1>
    <p style="font-size:16px;line-height:1.8;color:#475569;font-weight:500;margin:0;max-width:48rem;">${esc(g.lead)}</p>
  </header>
  <p style="font-size:15px;line-height:1.8;color:#334155;margin:28px 0 0;max-width:48rem;">${esc(g.intro)}</p>
  ${mediaHtml}
  ${sections}
  <nav aria-label="Related guides" style="margin-top:36px;padding:20px;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
    <h2 style="font-size:12px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;color:#64748b;margin:0 0 12px;">Related guides</h2>
    <ul style="list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;">${links}</ul>
  </nav>
  <footer style="margin-top:36px;padding-top:24px;border-top:1px solid #e2e8f0;">
    <p class="byline" style="font-size:13px;color:#64748b;margin:0;">
      Content by <a href="/transparency/editorial-team/" style="color:#ea580c;text-decoration:none;">BalanceBikeToddler Editorial Team</a>
    </p>
    ${
      g.draft
        ? `<p style="font-size:12px;color:#b45309;margin:8px 0 0;">Draft copy — authored by ${esc(g.author)}, pending editorial review.</p>`
        : ""
    }
  </footer>`;
}

export function renderCategoryGuidePages(mediaMap: Record<string, HubRichMediaBlock[]> = {}): CategoryGuideRoutePage[] {
  return ACTIVE_CATEGORY_GUIDE_LIST.map((g) => ({
    route: g.route,
    title: g.title,
    description: g.description,
    keywords: g.keywords,
    h1En: g.h1,
    skipTitleH1: true,
    body: bodyFor(g, renderHubRichMediaBlocksHtml(mediaMap[g.route])),
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: g.title,
        url: `${ORIGIN}${g.route}`,
        description: g.description,
        inLanguage: "en",
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: hubCrumbShort(g.title), item: `${ORIGIN}${g.route}` },
          { "@type": "ListItem", position: 3, name: "Toddler first-wheels family", item: `${ORIGIN}${g.route}` },
        ],
      },
    ],
  }));
}
