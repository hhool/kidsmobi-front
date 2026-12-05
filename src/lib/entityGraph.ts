/**
 * One entity graph for the whole site.
 *
 * R-928 asks for Organization JSON-LD that is *identical across pages*, with a
 * single `@id` an engine can merge on. The site had neither: the Organization
 * node was hand-written in 31 places in scripts/prerender-pages.ts and 35 more
 * under src/, so by 2026-11-06 the delivered tree carried 220 nodes with an
 * `@id` count of zero, and 223 of the 443 pages carried no Organization at all.
 * The SPA's copy also shipped a one-item `sameAs` (x.com/bbtreviews) while the
 * prerender shipped two, so the hydrated page disagreed with the HTML that
 * carried it.
 *
 * Editing those 66 sites would have fixed today and drifted tomorrow. Instead
 * every JSON-LD payload passes through `normalizeEntityGraph()` and every
 * prerendered document through `applyEntityGraphToHtml()`: the entity is
 * described once, by reference everywhere else, and a new template cannot
 * introduce a name-shaped Organization by accident.
 *
 * Which nodes are ours is decided by name or by url, never by position:
 *   - "BalanceBikeToddler"                        -> the site entity
 *   - "BalanceBikeToddler Editorial Team"         -> the editorial desk
 *   - any other Organization (CPSC, a cited body) -> left exactly as written
 */
import { OFFICIAL_X_URL } from "./socialShare";

/**
 * Site origin — single resolver for SPA and prerender.
 *
 * In the browser build, Vite's define injects `import.meta.env.VITE_SITE_ORIGIN`.
 * In Node (prerender's esbuild bundle) `process.env.SITE_ORIGIN` is available.
 * Both read the same deployment value so the two halves cannot disagree.
 */
export const SITE_ORIGIN =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_ORIGIN) ||
  (typeof process !== "undefined" && process.env?.SITE_ORIGIN) ||
  "https://kidstravellab.com";

/** Display brand name — single resolver shared by SPA titles, JSON-LD and UI. */
export const SITE_BRAND =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_BRAND) ||
  (typeof process !== "undefined" && process.env?.SITE_BRAND) ||
  "KidsTravelLab";

/**
 * The origin the page should declare itself to be at.
 *
 * This replaced 29 copies of the same four-term fallback chain in App.tsx
 * (`cmsSettings.seoGlobal.siteOrigin || cmsSettings.siteOrigin ||
 * import.meta.env.VITE_PRIMARY_SITE_ORIGIN || window.location.origin`).
 * Two of those terms were broken:
 *
 *  - `VITE_PRIMARY_SITE_ORIGIN` was never injected by vite.config.ts, so it
 *    was always undefined — 29 dead branches that looked like a real
 *    precedence rule.
 *  - The CMS term did work, and that was the problem: the `global` settings
 *    record still carried the pre-migration origin, so every hydrated page
 *    re-declared the OLD domain in canonical and og:url. The prerendered
 *    HTML was correct and the SPA overrode it — the exact failure shape the
 *    migration was supposed to end.
 *
 * So the CMS field is only honoured when it agrees with this deployment's
 * origin. A stale CMS value cannot outvote the build's own identity; the
 * build is the thing that knows where it is being served from.
 */
export function resolveSiteOrigin(cmsSettings: unknown): string {
  const fallback =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : SITE_ORIGIN;
  const declared = String(
    (cmsSettings as { seoGlobal?: { siteOrigin?: unknown } } | null)?.seoGlobal?.siteOrigin ||
      (cmsSettings as { siteOrigin?: unknown } | null)?.siteOrigin ||
      "",
  )
    .trim()
    .replace(/\/+$/, "");
  if (!declared) return fallback;
  const canonical = (origin: string) => origin.replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
  // A CMS record that names a different site is a stale record, not a
  // preference. Letting it win is what put the old domain in the canonical.
  return canonical(declared) === canonical(SITE_ORIGIN) || canonical(declared) === canonical(fallback)
    ? declared
    : fallback;
}

/**
 * The accountable mailboxes behind the contact buttons.
 *
 * Two facts had to be established before these could move to the domain the
 * site now serves. Neither implies the other, which is why it took two passes.
 *
 * First: "the domain has an MX record" is not "the address receives mail".
 * Cloudflare Email Routing matches each address literally and drops whatever
 * falls through to catch-all. `hello@` and `privacy@` were in that gap on the
 * old domain — published on the 404 page, the homepage and the privacy policy,
 * with no delivery path at all. Both now forward to the same verified
 * destination as `contact@`.
 *
 * Second: the new domain had no apex MX and, more to the point, was missing
 * from the account's Email Routing zone list. Writing the three MX records by
 * hand made DNS look right while every probe bounced with
 * `550 5.1.1 Address does not exist`. It only became reachable once Cloudflare
 * added the zone itself (`Add missing records`), which allocated this zone's
 * own priorities and wrote DKIM. Delivery was then proven with probes to all
 * four published local parts — three rounds, not one sample.
 *
 * The old domain keeps the same four forwards, so mail sent to a legacy address
 * (a bookmark, an old invoice, a mail client that cached a page) still arrives.
 * Both domains 301 to kidstravellab.com, so the page a reader sees and the
 * address a reader writes to finally agree.
 *
 * These three constants remain the only place the published local parts live.
 */
export const CONTACT_EMAIL = "contact@kidstravellab.com";
export const SUPPORT_EMAIL = "hello@kidstravellab.com";
export const PRIVACY_EMAIL = "privacy@kidstravellab.com";

export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const EDITORIAL_DESK_ID = `${SITE_ORIGIN}/#editorial-desk`;
export const ORGANIZATION_NAME = SITE_BRAND;
export const ORGANIZATION_LOGO = `${SITE_ORIGIN}/favicon-512x512.png`;
export const EDITORIAL_DESK_NAME = `${SITE_BRAND} Editorial Team`;
/** The page that says who checks these guides — the desk's resolvable address. */
export const EDITORIAL_DESK_URL = `${SITE_ORIGIN}/transparency/editorial-team/`;

/**
 * Profiles the site claims. Only URLs that resolve to a profile: a platform
 * root is worse than no sameAs at all, and check-jsonld.mjs fails on one.
 * The X handle is read from socialShare.ts so the footer, the share intent and
 * the entity cannot disagree about it.
 */
export const SITE_SAME_AS: string[] = ["https://www.youtube.com/@kidsmobi", OFFICIAL_X_URL];

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: ORGANIZATION_NAME,
  url: `${SITE_ORIGIN}/`,
  logo: ORGANIZATION_LOGO,
  sameAs: SITE_SAME_AS,
};

/**
 * The desk is a child entity, not a second brand: it carries the site as
 * `parentOrganization`, so "who wrote this" resolves upward to one operator
 * instead of inventing a peer organization. It is an Organization and not a
 * Person on purpose — nobody has been named as the author, and a Person node
 * with an invented name is the one thing this site's own transparency page
 * promises not to do.
 *
 * No `@context`: this node is always emitted nested (as `author`), where the
 * enclosing block already sets one. Repeating it there would make the same
 * entity byte-different between a page that nests it twice and one that nests
 * it once.
 */
const editorialDeskSchema = {
  "@type": "Organization",
  "@id": EDITORIAL_DESK_ID,
  name: EDITORIAL_DESK_NAME,
  url: EDITORIAL_DESK_URL,
  parentOrganization: { "@id": ORGANIZATION_ID },
};

export const ORGANIZATION_SCHEMA = organizationSchema;
export const EDITORIAL_DESK_SCHEMA = editorialDeskSchema;

function typesOf(node: Record<string, unknown>): string[] {
  const type = node["@type"];
  if (typeof type === "string") return [type];
  if (Array.isArray(type)) return type.filter((item): item is string => typeof item === "string");
  return [];
}

function resolvesToSite(node: Record<string, unknown>): boolean {
  const url = node.url;
  if (typeof url !== "string") return false;
  return url === SITE_ORIGIN || url === `${SITE_ORIGIN}/`;
}

// Historical copy is normalized BEFORE the finished document is rewritten to
// the new brand. Recognizing only the current name would let an old-brand bare
// Organization slip through normalizeEntityGraph(), then the write-point
// rewrite would rename it to the current brand *after* normalization — leaving
// a duplicate site entity with no @id (exactly what check:jsonld caught on the
// 2026-11-27 rebuild).
const LEGACY_ORGANIZATION_NAME = "BalanceBikeToddler";
const LEGACY_DESK_NAME = "BalanceBikeToddler Editorial Team";

/** The editorial desk: matched by name (current or legacy) or by its own `@id`. */
export function isEditorialDesk(node: Record<string, unknown>): boolean {
  if (node["@id"] === EDITORIAL_DESK_ID) return true;
  return node.name === EDITORIAL_DESK_NAME || node.name === LEGACY_DESK_NAME;
}

/** The site entity: matched by name, by its `@id`, or by pointing at the origin. */
export function isSiteOrganization(node: Record<string, unknown>): boolean {
  if (!typesOf(node).includes("Organization")) return false;
  if (isEditorialDesk(node)) return false;
  if (node["@id"] === ORGANIZATION_ID) return true;
  if (node.name === ORGANIZATION_NAME || node.name === LEGACY_ORGANIZATION_NAME) return true;
  return resolvesToSite(node);
}

export interface NormalizeOptions {
  /**
   * Replace a site Organization with `{"@id": ...}` instead of a full node.
   * Used by the document pass, where the canonical node is emitted once at the
   * top of the head: a page that describes the same entity three times is the
   * inconsistency R-928 is about, even when the three copies agree.
   */
  demoteSiteNodes?: boolean;
}

/**
 * Rewrite every node of ours into its canonical shape. Other Organizations,
 * Persons and everything else are returned untouched — a cited body such as
 * CPSC keeps its own identity.
 */
export function normalizeEntityGraph<T>(value: T, options: NormalizeOptions = {}): T {
  const demote = options.demoteSiteNodes === true;

  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (!node || typeof node !== "object") return node;

    const source = node as Record<string, unknown>;
    const copy: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(source)) copy[key] = walk(item);

    if (isEditorialDesk(copy)) return { ...editorialDeskSchema };
    if (isSiteOrganization(copy)) {
      if (demote) return { "@id": ORGANIZATION_ID };
      // A multi-typed node (["Organization", "Brand"]) keeps its type list: the
      // extra type is a claim the data made, not drift.
      const type = copy["@type"];
      return Array.isArray(type)
        ? { ...organizationSchema, "@type": type }
        : { ...organizationSchema };
    }
    return copy;
  };

  return walk(value) as T;
}

const LD_BLOCK = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
const CANONICAL_BLOCK = `<script type="application/ld+json">${JSON.stringify(organizationSchema)}</script>`;

interface Block {
  start: number;
  end: number;
  body: string;
}

function findBlocks(html: string): Block[] {
  const out: Block[] = [];
  for (const match of html.matchAll(LD_BLOCK)) {
    const start = match.index ?? 0;
    out.push({ start, end: start + match[0].length, body: match[1] });
  }
  return out;
}

function firstEntryIsCanonical(body: string): boolean {
  try {
    const parsed = JSON.parse(body);
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!first || typeof first !== "object") return false;
    return JSON.stringify(first) === JSON.stringify(organizationSchema);
  } catch {
    return false;
  }
}

/**
 * Give every prerendered document the same entity graph.
 *
 * 1. the canonical Organization block goes first, because R-928's detector
 *    reads the first Organization on the page and a citation that happens to
 *    precede ours must not become the entity the site is filed under;
 * 2. every other node of ours becomes a reference to it, so the description
 *    exists exactly once and cannot disagree with itself;
 * 3. a page with no Organization at all (223 of 443) gets one.
 *
 * Idempotent: running it over its own output returns the same bytes.
 */
export function applyEntityGraphToHtml(html: string): string {
  const blocks = findBlocks(html);
  if (blocks.length === 0) {
    return html.includes("</head>")
      ? html.replace("</head>", `${CANONICAL_BLOCK}</head>`)
      : `${CANONICAL_BLOCK}${html}`;
  }

  const pieces: Array<{ start: number; end: number; text: string }> = [];
  let out = html;
  // Rewrite from the back so earlier offsets stay valid.
  for (const block of [...blocks].reverse()) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(block.body);
    } catch {
      continue; // a malformed block is check-jsonld's problem, not a reason to drop it
    }
    // A top-level node of ours is *replaced* by the canonical block, not
    // demoted: keeping `{"@id": ...}` at the head of the page would leave a
    // dangling reference where a description used to be.
    let next: unknown;
    if (Array.isArray(parsed)) {
      const kept = parsed.filter(
        (entry) => !(entry && typeof entry === "object" && isSiteOrganization(entry as Record<string, unknown>)),
      );
      next = kept.length ? normalizeEntityGraph(kept, { demoteSiteNodes: true }) : null;
    } else if (parsed && typeof parsed === "object" && isSiteOrganization(parsed as Record<string, unknown>)) {
      next = null;
    } else {
      next = normalizeEntityGraph(parsed, { demoteSiteNodes: true });
    }
    const text =
      next === null
        ? ""
        : `<script type="application/ld+json">${JSON.stringify(next)}</script>`;
    pieces.push({ start: block.start, end: block.end, text });
  }
  for (const piece of pieces.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, piece.start) + piece.text + out.slice(piece.end);
  }

  const first = findBlocks(out)[0];
  if (first && firstEntryIsCanonical(first.body)) return out;
  const at = first ? first.start : out.lastIndexOf("</head>");
  if (at < 0) return `${CANONICAL_BLOCK}${out}`;
  return out.slice(0, at) + CANONICAL_BLOCK + out.slice(at);
}
