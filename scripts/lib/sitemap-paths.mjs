/**
 * The one definition of the path lists the Worker's sitemap is built from.
 *
 * There used to be two. The generator preferred `dist/sitemap-static-paths.json`
 * — the prerender's own statement of "these routes have no CMS record" — and
 * fell back to a "no <lastmod>" proxy when that manifest was missing. The guard
 * re-implemented only the proxy. Once the static pages got honest lastmods from
 * their source files, the proxy counted zero such routes while the manifest
 * still listed 56, so the guard went red on a tree the generator had just
 * refreshed (2026-11-06). A false alarm is not harmless: it teaches the
 * operator to ignore the guard, and the next real drift goes unnoticed. A rule
 * with two implementations has two answers.
 *
 * So both scripts import this module, and which signal was used is reported in
 * `source` rather than being implicit in each caller.
 */
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

export const STATIC_MANIFEST = 'sitemap-static-paths.json';
export const STATIC_LASTMOD_MANIFEST = 'sitemap-static-lastmod.json';

/** Parse `dist/sitemap.xml` into one string per `<url>` element. */
export function readSitemap(distDir) {
  const sitemapPath = resolve(distDir, 'sitemap.xml');
  const sitemap = readFileSync(sitemapPath, 'utf8');
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  return { sitemapPath, entries };
}

const locOf = (entry) => (entry.match(/<loc>([^<]+)<\/loc>/) || [])[1];
const pathOf = (loc) => new URL(loc).pathname;

/**
 * The two lists the Worker keeps, derived from what the prerender emitted.
 *
 * - `assetPaths`: every URL at `<priority>0.9`, the tier the prerender reserves
 *   for the pages this domain stands behind. Read out of the XML instead of
 *   re-deriving `sitemapPriority()`, so a change there shows up here for free.
 * - `staticNoCmsPaths`: routes with no CMS record. The manifest is the honest
 *   signal; the `<lastmod>` proxy is kept only for builds that predate it.
 */
export function deriveSitemapPaths(distDir) {
  const { entries } = readSitemap(distDir);
  const assetPaths = entries
    .filter((e) => e.includes('<priority>0.9</priority>'))
    .map((e) => pathOf(locOf(e)));

  const manifestPath = resolve(distDir, STATIC_MANIFEST);
  const source = existsSync(manifestPath) ? 'manifest' : 'lastmod-proxy';
  const staticNoCmsPaths = source === 'manifest'
    ? JSON.parse(readFileSync(manifestPath, 'utf8'))
    : entries.filter((e) => !e.includes('<lastmod>')).map((e) => pathOf(locOf(e)));

  // Route -> the <lastmod> this build gave it, for the routes the prerender
  // dated from a source other than the CMS (data modules, family constants).
  // The Worker used to hard-code a second copy of these and drifted.
  const staticLastmod = sitemapLastmod(distDir, entries);

  return { assetPaths, staticNoCmsPaths, staticLastmod, source, urlCount: entries.length };
}

/**
 * Product ids the build withheld from the catalogue (stage-2 gate:
 * categoryId disagrees with the id prefix), derived from the `withheld` block
 * of dist/data/legacy-redirects.json. Those rows have no detail page (the
 * prerender drops them and the Worker 301s every one of their candidate URLs to
 * the registry hub), so neither sitemap may advertise them.
 *
 * The list is derived from the same file the redirects are built from, not
 * retyped, so it can only be wrong in the same commit as the redirect table.
 */
export function deriveWithheldProductIds(distDir) {
  const redirectsPath = resolve(distDir, 'data', 'legacy-redirects.json');
  if (!existsSync(redirectsPath)) return null;
  const redirects = JSON.parse(readFileSync(redirectsPath, 'utf8'));
  const ids = new Set();
  for (const pair of redirects.withheld || []) {
    const from = Array.isArray(pair) ? pair[0] : pair;
    const id = String(from || '').split('/').pop();
    if (id) ids.add(id);
  }
  return [...ids].sort();
}

/**
 * Product ids whose detail URL was merged into a review (the Worker 301s the
 * product URL to /reviews/single/...; source: src/data/mergedReviewPages.ts,
 * published into the `exact` block of dist/data/legacy-redirects.json). A
 * product URL whose destination is a review has no page of its own, so neither
 * sitemap may advertise it and the Worker must skip the D1 row when emitting
 * product detail URLs.
 *
 * Found on 2026-12-20: the Cubsala product URL was still in both live 547-URL
 * sitemaps and linked from the /products/kids-bikes/ hub + ItemList while the
 * Worker answered 301 — Google kept the review query on the retired URL.
 */
export function deriveMergedProductIds(distDir) {
  const redirectsPath = resolve(distDir, 'data', 'legacy-redirects.json');
  if (!existsSync(redirectsPath)) return null;
  const redirects = JSON.parse(readFileSync(redirectsPath, 'utf8'));
  const exact = Array.isArray(redirects.exact) ? redirects.exact : Object.entries(redirects.exact || {});
  const ids = new Set();
  for (const [from, to] of exact) {
    const source = String(from || '');
    const target = String(to || '');
    if (source.startsWith('/products/') && target.startsWith('/reviews/')) {
      const id = source.split('/').pop();
      if (id) ids.add(id);
    }
  }
  return [...ids].sort();
}

/**
 * `dist/sitemap-static-lastmod.json` — the prerender's own statement of which
 * routes it dated without a CMS record, and with what date.
 *
 * When the manifest is absent (a build that predates it) this returns `{}`, and
 * the Worker falls back to its own legacy tables, which check:workerparity then
 * reports as a mismatch. An empty map is never mistaken for "no static dates".
 */
export function sitemapLastmod(distDir, entries) {
  const manifestPath = resolve(distDir, STATIC_LASTMOD_MANIFEST);
  if (!existsSync(manifestPath)) return {};

  const declared = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const emitted = {};
  for (const entry of entries || readSitemap(distDir).entries) {
    const loc = locOf(entry);
    if (!loc) continue;
    const mod = (entry.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1];
    if (mod) emitted[pathOf(loc)] = mod;
  }

  // The manifest is a claim about this build, so check it against the XML the
  // same build emitted. A route listed with a date the sitemap does not carry
  // means the two writers disagree — fail here rather than ship the claim.
  const mismatched = Object.entries(declared).filter(([route, mod]) => emitted[route] !== mod);
  if (mismatched.length > 0) {
    throw new Error(
      `${STATIC_LASTMOD_MANIFEST} disagrees with dist/sitemap.xml for ` +
        mismatched
          .slice(0, 5)
          .map(([route, mod]) => `${route} (declared ${mod}, sitemap ${emitted[route] ?? 'no lastmod'})`)
          .join('; '),
    );
  }
  return declared;
}
