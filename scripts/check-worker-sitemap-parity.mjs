/**
 * Local pre-deploy guard for the front -> Worker sitemap/redirect hand-off.
 *
 * NOT wired into CI: the backend repo is not public, so the CI runner cannot
 * check it out and this comparison cannot run there. Run it as part of the
 * manual release sequence instead:
 *
 *   cd front && npm run build
 *           && node scripts/sync_sitemap_paths_to_worker.mjs
 *           && node scripts/sync_redirects_to_worker.mjs
 *           && npm run check:workerparity
 *
 * What it protects against, all three seen on 2026-10-22:
 *
 *  1. the Worker's sitemap lists drifting from the prerender (it served a
 *     retired URL and omitted its replacement — invisible to every guard,
 *     because they read dist and the live check only counts URLs);
 *  2. a redirect rule keyed with a trailing slash, which the Worker can never
 *     match because it normalises the path before lookup;
 *  3. a Worker route pattern emitted in only one slash shape, which leaves the
 *     other shape falling through to Pages.
 *
 * Everything here is derived from dist plus the two generated backend files, so
 * it fails on drift rather than restating the prerender's own output back at
 * itself.
 */
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { createRequire } from 'module';

import { deriveSitemapPaths, deriveWithheldProductIds, deriveMergedProductIds } from './lib/sitemap-paths.mjs';
import { WORKER_ROUTE_ZONES } from './workerRouteZones.mjs';
// Same audit as check:legacyroutexzones, imported rather than re-implemented.
// It used to be a CI step of its own; it cannot be, because it reads the
// backend repo and CI does not check that out (51cc966 turned job ③ red on
// exactly that). The release sequence runs this guard, so it belongs here.
import { auditLegacyZones } from './check-legacy-route-zones.mjs';

const root = process.cwd();
const backendWorker = resolve(root, '..', 'backend', 'api', 'worker');
const sitemapPath = resolve(root, 'dist', 'sitemap.xml');
const redirectsPath = resolve(root, 'dist', 'data', 'legacy-redirects.json');
const generatedPath = resolve(backendWorker, 'src', 'workerSitemapPaths.generated.ts');
const wranglerPath = resolve(backendWorker, 'wrangler.toml');

const missing = [sitemapPath, redirectsPath, generatedPath, wranglerPath].filter((p) => !existsSync(p));
if (missing.length > 0) {
  console.error(
    JSON.stringify(
      {
        ok: false,
        failed: [
          {
            name: 'inputs-present',
            detail:
              'missing input(s): ' +
              missing.join(', ') +
              ' — run `npm run build` then both sync_redirects/sync_sitemap_paths scripts before this guard',
          },
        ],
      },
      null,
      2,
    ),
  );
  process.exit(1);
}

// The two path lists are derived by the same module the generator writes with.
// They used to be re-implemented here, and the copy that lived here only knew
// the older "no <lastmod>" proxy — so on 2026-11-06 this guard reported 54
// stale Worker paths on a tree that had just been regenerated correctly. One
// definition, imported twice, is the only version of this that cannot drift.
const { assetPaths: distAssetPaths, staticNoCmsPaths: distNoCmsPaths,
        staticLastmod: distStaticLastmod, source: nocmsSource, urlCount } =
  deriveSitemapPaths(resolve(root, 'dist'));

// --- parse the generated backend lists ---------------------------------------
const generated = readFileSync(generatedPath, 'utf8');
const parseList = (name) => {
  const m = generated.match(new RegExp(`export const ${name}: ReadonlyArray<string> = \\[([\\s\\S]*?)\\];`));
  if (!m) return null;
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};
const workerAssetPaths = parseList('SITEMAP_ASSET_PATHS');
const workerNoCmsPaths = parseList('STATIC_NO_CMS_PATHS');
const parseMap = (name) => {
  const m = generated.match(
    new RegExp(`export const ${name}: Readonly<Record<string, string>> = \\{([\\s\\S]*?)\\n\\};`),
  );
  if (!m) return null;
  const out = {};
  for (const [, k, v] of m[1].matchAll(/"([^"]*)":\s*"([^"]*)"/g)) out[k] = v;
  return out;
};
const workerStaticLastmod = parseMap('STATIC_PATH_LASTMOD');
const workerContentFloorLastmod = parseMap('CONTENT_FLOOR_LASTMOD');
const workerWithheldProductIds = parseList('WITHHELD_PRODUCT_IDS');
const workerMergedProductIds = parseList('MERGED_PRODUCT_IDS');

// --- parse the retired-URL table ---------------------------------------------
const redirects = JSON.parse(readFileSync(redirectsPath, 'utf8'));
const exactPairs = [
  ...(Array.isArray(redirects.exact) ? redirects.exact : Object.entries(redirects.exact || {})),
  ...(redirects.withheld || []),
];
const retiredSources = exactPairs.map(([from]) => from);
// The redirect family is bigger than its exact table: 10 file prefixes + 4
// directory-index prefixes fan out onto everything beneath them, and those are
// the families that carried the 109-impression page. Asserting only the exact
// keys would leave the prefixes — the majority of the retired surface — untested
// on the current zone, which is precisely the shape of the 2026-11-29 defect.
const retiredPrefixes = [
  ...(redirects.prefix || []).map(([from]) => String(from)),
  ...(redirects.prefixDir || []).map(([from]) => String(from)),
];
/**
 * Every retired route the Worker must intercept on every zone.
 *
 * The prefixes are expanded into a representative child, because that is the
 * only shape that exercises the wildcard: a bare prefix pattern covers the
 * prefix itself, so asserting just the root would pass while every child URL
 * (the actual surfacing pages — `/products/balance_bike/<id>`) fell through to
 * Pages and answered 404. Testing only the root is how this guard stayed green
 * during the outage it exists to prevent.
 */
const retiredRoutes = [
  ...new Set([
    ...retiredSources,
    ...retiredPrefixes,
    ...retiredPrefixes.map((from) => `${from.replace(/\/+$/, '')}/__child__`),
  ]),
];

// Does dist/ actually emit a page at this path? Deliberately spelled out rather
// than reusing a routing helper: the question is "is there a file on disk", and
// answering it through the same resolver that produced the redirect would let
// one wrong assumption validate itself.
const distEmitted = (path) => {
  const clean = String(path).replace(/^\/+/, '').replace(/\/+$/, '');
  if (!clean) return existsSync(resolve(root, 'dist', 'index.html'));
  return (
    existsSync(resolve(root, 'dist', clean, 'index.html')) ||
    existsSync(resolve(root, 'dist', `${clean}.html`)) ||
    existsSync(resolve(root, 'dist', clean))
  );
};
/** [source, target] pairs whose target dist/ does not emit. */
const missingTargets = [...exactPairs, ...(redirects.prefix || []), ...(redirects.prefixDir || [])].filter(
  ([, to]) => !distEmitted(to),
);
/**
 * Product ids reachable from more than one retired path, mapped to the set of
 * destinations those paths claim. A set larger than 1 means the table
 * disagrees with itself about where that product lives.
 */
const conflictingIds = (() => {
  const byId = new Map();
  for (const [from, to] of exactPairs) {
    const id = String(from).split('/').pop();
    if (!id || !/^[a-z0-9_]+-[a-z0-9]{10}$/i.test(id)) continue;
    if (!byId.has(id)) byId.set(id, new Set());
    byId.get(id).add(String(to));
  }
  return [...byId].filter(([, targets]) => targets.size > 1);
})();

// --- parse the Worker's retired-GUIDE module ---------------------------------
// S4: CMS guides retired into a non-guide page are excluded from the Worker's
// D1 sitemap build by their own generated module, not by the two static path
// lists above — a guide comes from a D1 row, so no static list can cover it.
// This asserts the module exists and carries every retired route from the
// front's registry, so the Worker cannot silently start advertising a URL the
// front already 301s.
const retiredGuidesPath = resolve(backendWorker, 'src', 'retiredGuides.generated.ts');
const frontRetiredGuidesPath = resolve(root, 'src/data/balanceBikeStability.ts');
let retiredGuideCheck = { name: 'worker-sitemap-no-retired-guide', ok: true, detail: 'no retired CMS guides declared' };
if (existsSync(retiredGuidesPath) && existsSync(frontRetiredGuidesPath)) {
  const workerRetired = readFileSync(retiredGuidesPath, 'utf8');
  const workerRetiredSources = [...workerRetired.matchAll(/^\s*"(\/[^"]+)":\s*"/gm)].map((m) => m[1]);
  const frontSrc = readFileSync(frontRetiredGuidesPath, 'utf8');
  const frontBlock = /RETIRED_STABILITY_GUIDE_PATHS[^=]*=\s*\[([\s\S]*?)\n\];/.exec(frontSrc);
  const frontRetired = frontBlock
    ? [...frontBlock[1].matchAll(/\[\s*"(\/[^"]+)"\s*,/g)].map((m) => m[1].replace(/\/+$/, ''))
    : [];
  retiredGuideCheck = {
    name: 'worker-sitemap-no-retired-guide',
    ok: frontRetired.every((from) => workerRetiredSources.includes(from)),
    detail:
      `the Worker's retiredGuides.generated.ts [${workerRetiredSources.join(' ')}] must carry every ` +
      `retired guide route declared in the front [${frontRetired.join(' ')}]` +
      `${existsSync(retiredGuidesPath) ? '' : ' — missing file; run scripts/sync_retired_guides_to_worker.mjs'}`,
  };
}

// --- parse the Worker route patterns -----------------------------------------
// Routes are zone-scoped: the same bare path may be installed on several zones.
// Keeping only a flat `Set` of full patterns was enough to hide the 2026-11-29
// outage, where every retired-URL redirect existed on the OLD zone only and the
// current site answered 404 for the whole family — the bridge the old domain's
// 301s land on. So the lookup is (zone, path) and generated rules are required
// on EVERY zone in WORKER_ROUTE_ZONES, not on whichever one came first.
const wrangler = readFileSync(wranglerPath, 'utf8');
const routeEntries = [...wrangler.matchAll(/^pattern = "([^"]+)"\nzone_name = "([^"]+)"/gm)].map(
  ([, pattern, zone]) => [pattern, zone],
);
const patterns = new Set(routeEntries.map(([pattern]) => pattern));
/** Zones that carry a route whose pattern is exactly `zoneBase + path`. */
const zonesFor = (path) => {
  const hits = routeEntries.filter(([, zone]) => path.startsWith(`${zone}/`));
  return new Set(hits.filter(([pattern, zone]) => pattern === `${zone}${path}`).map(([, zone]) => zone));
};
const hasPattern = (path) => WORKER_ROUTE_ZONES.every((zone) => patterns.has(`${zone}${path}`));
/** True when the path is routed on at least one zone (used where a rule may be old-zone-only). */
const hasPatternAnywhere = (path) => WORKER_ROUTE_ZONES.some((zone) => patterns.has(`${zone}${path}`));

// Reachability is not the same as having a pattern of one's own: the abolished
// /products/other/ bucket deliberately gives its per-product rules no pattern
// and relies on the single `other/*` wildcard. So "is this retired URL handled
// on this zone" must replay the generator's own coverage rule, which is exactly
// what the redirect handler does at runtime.
const coveredOn = (zone, path) => {
  const p = `${zone}${path}`;
  if (patterns.has(p)) return true;
  if (patterns.has(`${p}/`)) return true;
  if (/(?:^|\/)products\/other\//.test(path) && patterns.has(`${zone}/products/other/*`)) return true;
  return [...patterns].some((pattern) => {
    if (!pattern.startsWith(`${zone}/`)) return false;
    const bare = pattern.slice(zone.length);
    if (!bare.endsWith('/*')) return false;
    const from = bare.slice(0, -2);
    return path === from || path.startsWith(`${from}/`);
  });
};

// --- parse the directory-index prefix families -------------------------------
// The 2026-11-25 guides rename shipped two defects that no existing check could
// see, because both live in the *expansion* of the table rather than in the
// table itself:
//
//   1. The Worker emits `<from>/*` zone routes, and Cloudflare's `*` matches the
//      remainder AFTER a slash — so `/guides/bicycle/*` intercepts
//      `/guides/bicycle/` and everything below it, but NOT `/guides/bicycle`.
//      The bare form fell through to Pages, the directory no longer existed,
//      and all four bare URLs answered 404. The product families were never
//      exposed to this because their entries are also exact rules, which get a
//      bare pattern of their own.
//   2. The prefix targets were emitted without a trailing slash and the handler
//      expanded them verbatim, so every one of the 35 composites 301'd to its
//      no-slash form and then took a second 308 back to the slash.
//
// Both are asserted here against the generated artefact, so a change to the
// prerender or the sync script fails before the Worker is deployed.
const prefixDirPairs = (redirects.prefixDir || []).map(([from, to]) => [String(from), String(to)]);
const rawFilePrefixes = (redirects.prefix || []).map(([from]) => String(from));

const guidePrefixChecks = [
  {
    // Defect 1. A `*`-suffixed pattern does not cover the bare prefix.
    name: 'redirect-guide-prefix-bare-route',
    ok: prefixDirPairs.every(([from]) => hasPattern(from)),
    detail:
      `every guide category prefix needs a BARE Worker route as well as its wildcard, because ` +
      `Cloudflare's "*" does not match the empty remainder without a slash — missing: ` +
      `${prefixDirPairs.filter(([from]) => !hasPattern(from)).map(([from]) => from).join(' ') || 'none'} ` +
      `(re-run scripts/sync_redirects_to_worker.mjs)`,
  },
  {
    // Defect 2. Directory children are directory indexes; their canonical URL
    // ends in a slash, so a slashless target guarantees a second hop.
    name: 'redirect-guide-prefix-target-terminated',
    ok: prefixDirPairs.every(([, to]) => to.endsWith('/')),
    detail:
      `every guide category prefix target must end with "/" — the children are directory indexes and ` +
      `a slashless target costs an extra 308 per URL: ` +
      `${prefixDirPairs.filter(([, to]) => !to.endsWith('/')).map(([f, t]) => `${f} -> ${t}`).join(' ') || 'none'}`,
  },
  {
    // The two families must stay disjoint. A path in both tables would be
    // expanded twice with different shapes and the winner would depend on loop
    // order — the exact class of bug this split exists to prevent.
    name: 'redirect-prefix-families-disjoint',
    ok: prefixDirPairs.every(([from]) => !rawFilePrefixes.includes(from)),
    detail:
      `no path may appear in both the file and the directory prefix tables: ` +
      `${prefixDirPairs.filter(([from]) => rawFilePrefixes.includes(from)).map(([from]) => from).join(' ') || 'none'}`,
  },
];

const sameSet = (a, b) =>
  Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x) => b.includes(x));

let hubDetail = 'product hub slugs could not be compared';
const checks = [
  retiredGuideCheck,
  ...guidePrefixChecks,
  {
    name: 'worker-sitemap-asset-parity',
    ok: sameSet(distAssetPaths, workerAssetPaths),
    detail: `dist priority-0.9 URLs [${(distAssetPaths || []).join(' ')}] must equal the Worker's SITEMAP_ASSET_PATHS [${(workerAssetPaths || []).join(' ')}] — re-run scripts/sync_sitemap_paths_to_worker.mjs`,
  },
  {
    name: 'worker-sitemap-nocms-parity',
    ok: sameSet(distNoCmsPaths, workerNoCmsPaths),
    detail: `dist no-CMS routes (via ${nocmsSource}) [${(distNoCmsPaths || []).join(' ')}] must equal the Worker's STATIC_NO_CMS_PATHS [${(workerNoCmsPaths || []).join(' ')}] — re-run scripts/sync_sitemap_paths_to_worker.mjs`,
  },
  {
    // 2026-12-18 goal change ("大量出词"): product detail pages are back in both
    // sitemaps. The Worker's D1 scan now emits one URL per published product
    // row minus the pruned set AND minus the 33 withheld rows (no detail page
    // exists; every candidate URL 301s to a hub). The withheld id list is
    // generated from the build's legacy-redirects.json, and the two sitemaps
    // must agree on the resulting detail set: the distance between "front
    // emits 140 product detail URLs" and "the Worker emits a different number"
    // is exactly the 2026-12-15 hub gap again, one collection over.
    name: 'worker-product-detail-sitemap-parity',
    ...(() => {
      const distXml = readFileSync(sitemapPath, 'utf8');
      const distDetails = [
        ...new Set(
          [...distXml.matchAll(/<loc>[^<]*?(\/products\/[^/<]+\/[^/<]+)<\/loc>/g)].map((m) => m[1]),
        ),
      ].sort();
      const derivedWithheld = deriveWithheldProductIds(resolve(root, 'dist'));
      if (derivedWithheld === null || !Array.isArray(workerWithheldProductIds)) {
        return {
          ok: false,
          detail:
            'cannot compare withheld product ids: dist/data/legacy-redirects.json or the generated WITHHELD_PRODUCT_IDS is missing — run a full build and scripts/sync_sitemap_paths_to_worker.mjs',
        };
      }
      const withheldSet = new Set(derivedWithheld);
      const leaked = distDetails.filter((p) => withheldSet.has(p.split('/').pop()));
      if (leaked.length) {
        return { ok: false, detail: `withheld product ids present in dist/sitemap.xml: ${leaked.slice(0, 5).join(' ')}` };
      }
      if (!sameSet(derivedWithheld, workerWithheldProductIds)) {
        return {
          ok: false,
          detail:
            `the Worker's WITHHELD_PRODUCT_IDS (${workerWithheldProductIds.length}) must equal the ids in ` +
            `dist/data/legacy-redirects.json withheld (${derivedWithheld.length}) — re-run scripts/sync_sitemap_paths_to_worker.mjs`,
        };
      }
      // Merged listings (product URL 301'd into a review — the Cubsala URL was
      // still in both 547-URL sitemaps on 2026-12-20). Neither sitemap may list
      // one and the Worker must skip the D1 row alongside the withheld set.
      const derivedMerged = deriveMergedProductIds(resolve(root, 'dist'));
      if (derivedMerged === null || !Array.isArray(workerMergedProductIds)) {
        return {
          ok: false,
          detail:
            'cannot compare merged product ids: dist/data/legacy-redirects.json or the generated MERGED_PRODUCT_IDS is missing — run a full build and scripts/sync_sitemap_paths_to_worker.mjs',
        };
      }
      if (derivedMerged.length === 0) {
        return {
          ok: false,
          detail:
            'derived 0 merged product ids from dist/data/legacy-redirects.json — the product -> review 301 rule is missing from the exact redirect table (mergedReviewPages.ts)',
        };
      }
      const mergedSet = new Set(derivedMerged);
      const mergedLeaked = distDetails.filter((p) => mergedSet.has(p.split('/').pop()));
      if (mergedLeaked.length) {
        return { ok: false, detail: `merged (retired-into-review) product ids present in dist/sitemap.xml: ${mergedLeaked.slice(0, 5).join(' ')}` };
      }
      if (!sameSet(derivedMerged, workerMergedProductIds)) {
        return {
          ok: false,
          detail:
            `the Worker's MERGED_PRODUCT_IDS (${workerMergedProductIds.length}) must equal the product->review ids in ` +
            `dist/data/legacy-redirects.json exact (${derivedMerged.length}) — re-run scripts/sync_sitemap_paths_to_worker.mjs`,
        };
      }
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      if (/if\s*\(\s*collection\s*===\s*["']products["']\s*\)\s*\{\s*continue;\s*\}/.test(workerSrc)) {
        return {
          ok: false,
          detail: 'the Worker sitemap still skips the products collection (products are back in the sitemap since 2026-12-18)',
        };
      }
      if (!/WITHHELD_PRODUCT_ID_SET\.has\(|WITHHELD_PRODUCT_IDS\.has\(/.test(workerSrc)) {
        return { ok: false, detail: 'the Worker does not skip WITHHELD_PRODUCT_IDS when emitting product detail rows' };
      }
      if (!/MERGED_PRODUCT_ID_SET\.has\(|MERGED_PRODUCT_IDS\.has\(/.test(workerSrc)) {
        return { ok: false, detail: 'the Worker does not skip MERGED_PRODUCT_IDS when emitting product detail rows' };
      }
      if (distDetails.length === 0) {
        return { ok: false, detail: 'dist/sitemap.xml contains no product detail URLs — the sitemap filter change did not take effect' };
      }
      return {
        ok: true,
        detail: `${distDetails.length} product detail URLs in dist/sitemap.xml, ${derivedWithheld.length} withheld + ${derivedMerged.length} merged ids skipped by the Worker and matching the build`,
      };
    })(),
  },
  {
    // 2026-12-18, found while shipping the product-detail reversal: the Worker
    // carried its own copy of the product slug table + category resolver, and
    // both had drifted from src/lib/productCategoryPaths.ts since the
    // 2026-10-25 kebab-case split. The Worker still re-homed wagons, ride-ons
    // and playards onto "kids-tricycles" and lacked the id-prefix override, so
    // 16 of 140 detail URLs it derived pointed at directories the front never
    // serves (scooters under /products/electric-cars/, wagons under
    // /products/kids-tricycles/). Those 16 were invisible while the Worker
    // withheld products (2026-11-10) and went straight into the sitemap the
    // moment products returned. The Worker's maps and the prefix override must
    // equal the front's; the D1 payload comparison in the release notes
    // confirmed 140/140 identical paths after the fix.
    name: 'worker-product-detail-dir-parity',
    ...(() => {
      const frontSrc = readFileSync(resolve(root, 'src', 'lib', 'productCategoryPaths.ts'), 'utf8');
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      const parseObjectTable = (src, name) => {
        const m = src.match(new RegExp(`const ${name}[^=]*=\\s*\\{([\\s\\S]*?)\\n\\};`));
        if (!m) return null;
        const out = {};
        // Bare keys (stroller: "strollers") and quoted keys ("kids-bikes": ...)
        // both occur; matching only quoted keys parsed 9 of 26 entries on the
        // first try and the sabotage test (flip kids_push_ride_ons back to
        // kids-tricycles) stayed green.
        for (const [, q, bare, v] of m[1].matchAll(
          /(?:"([^"]+)"|([A-Za-z_][A-Za-z0-9_ ]*)):\s*"([^"]*)"/g,
        )) {
          out[q || bare.trim()] = v;
        }
        return out;
      };
      const frontSlugs = parseObjectTable(frontSrc, 'PRODUCT_CATEGORY_URL_SLUGS');
      const workerSlugs = parseObjectTable(workerSrc, 'PRODUCT_CATEGORY_SLUGS');
      const frontAliases = parseObjectTable(frontSrc, 'PRODUCT_CATEGORY_PRIMARY_ALIASES');
      const workerAliases = parseObjectTable(workerSrc, 'PRODUCT_ROUTE_ALIASES');
      if (!frontSlugs || !workerSlugs || !frontAliases || !workerAliases) {
        return {
          ok: false,
          detail:
            'cannot compare product detail slug tables: expected PRODUCT_CATEGORY_URL_SLUGS + PRODUCT_CATEGORY_PRIMARY_ALIASES in src/lib/productCategoryPaths.ts and PRODUCT_CATEGORY_SLUGS + PRODUCT_ROUTE_ALIASES in the Worker',
        };
      }
      // Positive control on the parser itself: a table that parsed as {} would
      // compare equal to anything. The front table has 26 entries and the
      // alias table 33 today; floor at 20 / 25 so a parser regression fails
      // loudly instead of passing on empty objects.
      if (
        Object.keys(frontSlugs).length < 20 ||
        Object.keys(workerSlugs).length < 20 ||
        Object.keys(frontAliases).length < 25 ||
        Object.keys(workerAliases).length < 25
      ) {
        return {
          ok: false,
          detail:
            `product slug tables parsed implausibly small (front slugs ${Object.keys(frontSlugs).length}, ` +
            `worker slugs ${Object.keys(workerSlugs).length}, front aliases ${Object.keys(frontAliases).length}, ` +
            `worker aliases ${Object.keys(workerAliases).length}) — the guard's table parser no longer matches the source shape`,
        };
      }
      const diffTables = (a, b) => {
        const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
        return [...keys].filter((k) => a[k] !== b[k]).sort();
      };
      const slugDiff = diffTables(frontSlugs, workerSlugs);
      const aliasDiff = diffTables(frontAliases, workerAliases);
      if (slugDiff.length || aliasDiff.length) {
        const fmt = (keys, a, b) =>
          keys
            .slice(0, 6)
            .map((k) => `${k}: front=${JSON.stringify(a[k])} worker=${JSON.stringify(b[k])}`)
            .join('; ');
        return {
          ok: false,
          detail:
            (slugDiff.length
              ? `PRODUCT_CATEGORY_SLUGS drifted from PRODUCT_CATEGORY_URL_SLUGS (${slugDiff.length}): ${fmt(slugDiff, frontSlugs, workerSlugs)}. `
              : '') +
            (aliasDiff.length
              ? `PRODUCT_ROUTE_ALIASES drifted from PRODUCT_CATEGORY_PRIMARY_ALIASES (${aliasDiff.length}): ${fmt(aliasDiff, frontAliases, workerAliases)}. `
              : '') +
            'Mirror front/src/lib/productCategoryPaths.ts in the Worker sitemap derivation.',
        };
      }
      // The stale copy also lacked step 2 of resolveProductDetailCategorySlug
      // (id-prefix override). Assert the override exists in the Worker source,
      // not just the table values: with the table fixed but the override gone,
      // rows whose categoryId disagrees with their id prefix go to the wrong
      // directory again (scooters-* under electric_vehicles is the live case).
      if (!/const prefixCategory = PRODUCT_ROUTE_ALIASES\[idPrefix\]/.test(workerSrc)) {
        return {
          ok: false,
          detail:
            'the Worker product category resolver is missing the id-prefix override (PRODUCT_ROUTE_ALIASES[idPrefix]) that resolveProductDetailCategorySlug applies',
        };
      }
      if (!/prefixCategory !== normalized && normalized !== "stroller"/.test(workerSrc) && !/prefixCategory !== normalized && normalized !== 'stroller'/.test(workerSrc)) {
        return {
          ok: false,
          detail:
            'the Worker id-prefix override must yield to the "stroller" inference like the front (normalized !== "stroller"), or stroller rows get re-homed by prefix',
        };
      }
      return {
        ok: true,
        detail: `Worker slug table (${Object.keys(workerSlugs).length} keys) equals PRODUCT_CATEGORY_URL_SLUGS and aliases (${Object.keys(workerAliases).length} keys) equal PRODUCT_CATEGORY_PRIMARY_ALIASES; id-prefix override present`,
      };
    })(),
  },
  {
    // Behavioural version of the check above: transpile the Worker's OWN
    // deriveProductDetailPath out of backend/api/worker/src/index.ts and run it
    // over the front's product snapshot (published rows), skipping the same
    // pruned + withheld ids the Worker skips, then compare the resulting set
    // to the product detail URLs dist/sitemap.xml carries. Reading source for
    // a pattern only proves a line exists — a resolver wrapped in `false &&`
    // still contains the line. This runs the code, so the 16 misdirected URLs
    // from 2026-12-18 (scooters→electric-cars, wagons/ride-ons/playards→
    // kids-tricycles) cannot come back quietly.
    name: 'worker-product-detail-path-parity',
    ...(() => {
      let ts;
      try {
        ts = createRequire(import.meta.url)('typescript');
      } catch (err) {
        return { ok: false, detail: `cannot load typescript to run the Worker resolver: ${err && err.message}` };
      }
      const workerPath = resolve(backendWorker, 'src', 'index.ts');
      const workerSrc = readFileSync(workerPath, 'utf8');
      const segMatch = workerSrc.match(/function routeSegment\(input: unknown\): string \{[\s\S]*?\n\}/);
      const startIdx = workerSrc.indexOf('const PRODUCT_CATEGORY_SLUGS');
      const endIdx = workerSrc.indexOf('type SitemapEntry = {');
      if (!segMatch || startIdx < 0 || endIdx <= startIdx) {
        return {
          ok: false,
          detail:
            'cannot extract the Worker product detail resolver from src/index.ts (routeSegment / PRODUCT_CATEGORY_SLUGS .. type SitemapEntry)',
        };
      }
      const block = workerSrc.slice(startIdx, endIdx);
      const js = ts.transpileModule(
        `${segMatch[0]}\n${block}\nmodule.exports = { deriveProductDetailPath };`,
        { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } },
      ).outputText;
      const mod = { exports: {} };
      let deriveProductDetailPath;
      try {
        new Function('module', 'exports', js)(mod, mod.exports);
        deriveProductDetailPath = mod.exports.deriveProductDetailPath;
      } catch (err) {
        return { ok: false, detail: `Worker product resolver failed to evaluate: ${err && err.message}` };
      }
      if (typeof deriveProductDetailPath !== 'function') {
        return { ok: false, detail: 'Worker module did not export deriveProductDetailPath' };
      }

      const snapshotPath = resolve(root, 'scripts', 'cms-snapshots', 'products.json');
      if (!existsSync(snapshotPath)) {
        return { ok: false, detail: `product snapshot missing: ${snapshotPath}` };
      }
      const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
      const rows = (Array.isArray(snapshot) ? snapshot : snapshot.data || snapshot.items || []).filter(
        (p) => String(p.status || '').trim().toLowerCase() === 'published',
      );
      const pruned = new Set();
      const prunedGenPath = resolve(backendWorker, 'src', 'prunedProducts.generated.ts');
      if (existsSync(prunedGenPath)) {
        const prunedGen = readFileSync(prunedGenPath, 'utf8');
        // PRUNED_PRODUCT_ID_SET = keys of the STAGE_1 + STAGE_2 maps. Read only
        // that span: the PRUNED_PRODUCT_REDIRECTS table below it keys on full
        // paths and would not match ids anyway.
        const spanEnd = prunedGen.indexOf('PRUNED_PRODUCT_ID_SET');
        const span = spanEnd > 0 ? prunedGen.slice(0, spanEnd) : prunedGen;
        for (const m of span.matchAll(/^  "([^"]+)":/gm)) pruned.add(m[1]);
      }
      const withheldIds = new Set(workerWithheldProductIds || []);
      const mergedIds = new Set(workerMergedProductIds || []);
      // Mirror the Worker's row loop: published rows only, skip the pruned set,
      // WITHHELD_PRODUCT_IDS and MERGED_PRODUCT_IDS, then derive the detail
      // path from the row.
      const derives = new Set();
      for (const row of rows) {
        const id = String(row.id || '');
        if (pruned.has(id) || withheldIds.has(id) || mergedIds.has(id)) continue;
        const p = deriveProductDetailPath(row);
        if (p) derives.add(p);
      }

      const distXml = readFileSync(sitemapPath, 'utf8');
      const distDetails = new Set(
        [...distXml.matchAll(/<loc>[^<]*?(\/products\/[^/<]+\/[^/<]+)<\/loc>/g)].map((m) => m[1]),
      );
      if (distDetails.size === 0) {
        return { ok: false, detail: 'dist/sitemap.xml has no product detail URLs to compare against' };
      }
      const onlyWorker = [...derives].filter((p) => !distDetails.has(p)).sort();
      const onlyDist = [...distDetails].filter((p) => !derives.has(p)).sort();
      if (onlyWorker.length || onlyDist.length) {
        return {
          ok: false,
          detail:
            `Worker-derived product detail paths differ from dist/sitemap.xml: worker ${derives.size} vs dist ${distDetails.size}; ` +
            `worker-only [${onlyWorker.slice(0, 6).join(' ')}] dist-only [${onlyDist.slice(0, 6).join(' ')}] — ` +
            'the Worker resolver must mirror resolveProductDetailCategorySlug + productDetailUrlSlug',
        };
      }
      return {
        ok: true,
        detail: `${derives.size}/${distDetails.size} product detail paths identical between the Worker resolver (run over ${rows.length} published snapshot rows) and dist/sitemap.xml`,
      };
    })(),
  },
  {
    // The product category hubs are the one sitemap family that is NOT covered
    // by the generated lists: the Worker emits them from a hand-maintained
    // PRODUCT_CATEGORY_HUB_SLUGS array. That array silently fell behind the
    // prerender — /products/kids-ride-ons/, /products/kids-wagons/ and
    // /products/kids-playards/ were prerendered from 2026-10-25 and missing
    // from the Worker's sitemap until 2026-12-15, so the Worker served 404
    // URLs where Pages served 407. No guard read this list, which is why it
    // stayed wrong for seven weeks.
    name: 'worker-product-hub-slugs',
    ok: (() => {
      const xml = readFileSync(sitemapPath, 'utf8');
      const distHubs = [
        ...new Set(
          [...xml.matchAll(/<loc>[^<]*?(\/products\/[^/<]+\/)<\/loc>/g)].map((m) => m[1]),
        ),
      ].sort();
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      const m = workerSrc.match(/const PRODUCT_CATEGORY_HUB_SLUGS[^=]*=\s*\[([\s\S]*?)\];/);
      if (!m) return false;
      const workerHubs = [...m[1].matchAll(/"([^"]+)"/g)]
        .map((x) => `/products/${x[1]}/`)
        .sort();
      hubDetail = `dist product hubs [${distHubs.join(' ')}] must equal the Worker's PRODUCT_CATEGORY_HUB_SLUGS [${workerHubs.join(' ')}]`;
      return sameSet(distHubs, workerHubs);
    })(),
    get detail() {
      return hubDetail;
    },
  },
  {
    // Named separately even though the parity checks above imply it: this is
    // the failure that actually reached production, and it is worth seeing by
    // name. The Worker serves the sitemap Google crawls, so a retired path here
    // means telling Google to index a URL that 301s.
    name: 'worker-sitemap-no-retired-url',
    ok: [...(workerAssetPaths || []), ...(workerNoCmsPaths || [])].every(
      (p) => !retiredSources.includes(p) && !retiredSources.includes(p.replace(/\/+$/, '')),
    ),
    detail: 'no Worker sitemap path may be the source of a retired-URL 301',
  },
  {
    // LASTMOD COVERAGE, the class of drift that shipped on 2026-11-25.
    //
    // The parity checks above compare which URLs each side lists. They do not
    // compare whether each side can DATE them — and that gap is exactly what
    // went wrong: the front's prerender dated all 38 guides axis/composite
    // pages, the Worker had no rule for them, so the live sitemap (the one
    // Google fetches) emitted 38 undated URLs. Google's URL Inspection then
    // reported all 38 as "URL is unknown to Google" — never seen at all.
    //
    // This asserts the reverse direction on the paths the Worker builds itself:
    // every no-CMS path the front dates must be datable by a rule named in the
    // Worker source. It reads the source for the rule FUNCTION names rather
    // than re-implementing the matching, so a renamed/removed rule fails here
    // instead of silently leaving URLs undated again.
    name: 'worker-sitemap-lastmod-coverage',
    // NOTE on shape: this returns a BOOLEAN, not an Error. An earlier version
    // returned `new Error(msg)` as `ok`, and an Error object is truthy — so
    // `checks.filter(c => !c.ok)` never fired and the check passed while
    // reporting nothing. Caught by sabotage: renaming the Worker's dating rule
    // left the guard green. Boolean in `ok`, reason in `detail`.
    ...(() => {
      const fail = (detail) => ({ ok: false, detail });
      const distXml = readFileSync(sitemapPath, 'utf8');
      const dated = new Set();
      for (const block of distXml.match(/<url>[\s\S]*?<\/url>/g) || []) {
        const loc = (block.match(/<loc>([^<]*)<\/loc>/) || [])[1];
        if (loc && block.includes('<lastmod>')) {
          // Strip whatever origin the build used. Pinning the launch domain
          // here made every dated URL keep its full origin after migration, so
          // none matched the Worker's path keys and this guard failed forever.
          dated.add(loc.replace(/^https?:\/\/[^/]+/, ''));
        }
      }
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      // A rule must be both DEFINED and CALLED in the static-path fallback
      // chain. Looking for the name anywhere is not enough — the call site
      // satisfies a substring search on its own.
      // The asset-family / family-hub rules that used to be listed here were
      // hand-written tables holding the same dates the front already knew. They
      // are gone: the Worker now reads the dates the build emitted
      // (STATIC_PATH_LASTMOD), so the only remaining runtime rules are the two
      // whose dates come from D1 and cannot be snapshotted at build time.
      const ruleNames = ['recallLastmod', 'guidesAxisLastmod'];
      const broken = ruleNames.filter(
        (n) => !workerSrc.includes(`const ${n} =`) || !workerSrc.includes(`${n}(staticPath)`),
      );
      if (broken.length) {
        return fail(`Worker dating rule(s) missing or uncalled in the static-path chain: ${broken.join(' ')}`);
      }
      // And the generated map must be the FIRST thing the chain consults: a
      // static path dated by a later rule means the build's own date was
      // ignored in favour of a remembered one, which is the 2026-12-02 defect.
      if (!/lastmod:\s*STATIC_PATH_LASTMOD\[staticPath\]/.test(workerSrc)) {
        return fail('the Worker static-path chain does not date paths from STATIC_PATH_LASTMOD (generated) — a hand-written date rule came back');
      }
      // The guides axis + composite shapes have no CMS record and no
      // asset-family prefix, so they depend entirely on guidesAxisLastmod.
      // Assert the front dates all of them (the Worker side is covered by the
      // rule-exists check above plus the workerparity list comparison).
      const AXIS_SLUGS = ['stroller', 'balance-bike', 'kids-bikes', 'kids-scooter', 'kids-electric-car'];
      const TOPICS = ['beginner', 'budget', 'special', 'best', 'scenario', 'risk', 'maintenance'];
      const axisPaths = (distNoCmsPaths || []).filter((p) => {
        // Chinese category hubs (M4, 2026-12-31) are the same shape under /zh.
        // The Worker's guidesAxisLastmod strips /zh before matching, so this
        // guard must strip it the same way or those five paths escape the
        // "front dates what the Worker can date" assertion entirely.
        const tier = p.startsWith('/zh/') ? p.slice(3) : p;
        return AXIS_SLUGS.some((s) => tier === `/guides/${s}/` || TOPICS.some((t) => tier === `/guides/${s}/${t}/`));
      });
      const undated = axisPaths.filter((p) => !dated.has(p));
      if (undated.length) {
        return fail(
          `guides axis/composite paths in the Worker's no-CMS list that the front sitemap leaves undated: ${undated.join(' ')}`,
        );
      }
      if (axisPaths.length === 0) {
        return fail('found no guides axis/composite paths to check — the derivation is broken, not the site');
      }
      return {
        ok: true,
        detail: `all ${axisPaths.length} guides axis/composite no-CMS paths are dated by the front and the Worker has a rule for them`,
      };
    })(),
  },
  {
    // R55. The sitemap dates each collection's hubs with that collection's
    // "latest edit". The front derives it from its published-only snapshot;
    // the Worker scanned every row. The two agreed only while every row
    // happened to be published, so the first withhold (one product flipped to
    // draft) pushed 9 product URLs' lastmod to the withhold timestamp on the
    // live sitemap while the front kept the real date. That is the R52 shape
    // again: a sitemap signal Google reads, silently disagreeing with the one
    // this repo builds.
    //
    // The assertion is on the Worker source because that is the side that
    // cannot be imported here. It checks that pickRecordLastmod is called
    // INSIDE a published-status branch — a bare `includes('pickRecordLastmod')`
    // would pass on the call site alone, and reading the comment above would
    // pass on prose. Both of those are how the last two guards in this family
    // lied, so the shape is asserted, not the vocabulary.
    name: 'worker-collection-lastmod-published-only',
    ...(() => {
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      // Narrow to buildSitemapXml's collection loop so a published-only
      // filter anywhere else in the file cannot satisfy this.
      const start = workerSrc.indexOf('async function buildSitemapXml');
      const end = workerSrc.indexOf('Phase 2: collect category hubs', start);
      if (start < 0 || end < 0) {
        return { ok: false, detail: 'could not locate the buildSitemapXml collection loop to inspect' };
      }
      const loopSrc = workerSrc.slice(start, end);
      // The gate must be both present and guarding the max tracking.
      const gate = /const\s+isPublishedRow\s*=\s*rowStatus\s*===\s*"published"/.test(loopSrc);
      const guardedMax = /if\s*\(\s*isPublishedRow\s*\)\s*\{[^}]*pickRecordLastmod/.test(loopSrc);
      const skipsDrafts = /if\s*\(\s*!\s*isPublishedRow\s*\)\s*\{[^}]*continue;/.test(loopSrc);
      const missingParts = [
        !gate && 'no `isPublishedRow = rowStatus === "published"` gate',
        !guardedMax && 'pickRecordLastmod is not called inside the isPublishedRow branch',
        !skipsDrafts && 'non-published rows are not skipped before path derivation',
      ].filter(Boolean);
      if (missingParts.length) {
        return { ok: false, detail: `Worker sitemap collection loop must count only published rows: ${missingParts.join('; ')}` };
      }
      return {
        ok: true,
        detail: 'the Worker derives each collection\'s latest-edit date from published rows only, matching the front snapshot',
      };
    })(),
  },
  {
    // Sixth instance of the front/Worker divergence family (2026-11-25): the
    // live sitemap carried 43 <image:loc> entries as
    //   https://store.balancebiketoddler.com/scrape_store/<key>
    // and every one of them 404s, because the bucket serves <key>. The pages
    // were fixed in the front prerender but the Worker builds its own image
    // URLs from D1 and kept the marker.
    //
    // Asserts the SHAPE of sitemapCoverImage, not the presence of a string:
    //   - the helper must be DEFINED, and separately CALLED on the absolute
    //     branch (a definition alone satisfies a substring grep while the call
    //     site stays broken — that is how an earlier guard in this file lied);
    //   - segments must go through encodeUrlSegment, not encodeURIComponent,
    //     because re-encoding an already-escaped segment yields %2520.
    name: 'worker-sitemap-image-url-clean',
    ...(() => {
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      const start = workerSrc.indexOf('function sitemapCoverImage');
      const end = workerSrc.indexOf('function sitemapCoverTitle', start);
      if (start < 0 || end < 0) {
        return { ok: false, detail: 'could not locate sitemapCoverImage to inspect' };
      }
      const fnSrc = workerSrc.slice(start, end);
      const helperDefined = /function\s+dropStoreBucketPrefix\s*\(/.test(workerSrc);
      const segDefined = /function\s+encodeUrlSegment\s*\(/.test(workerSrc);
      // The call must sit on the absolute-URL branch: it is the branch that
      // returns early, which is exactly where the marker used to survive.
      const helperCalled =
        /if\s*\(\s*\/\^https\?[\s\S]{0,80}?\)\s*return\s+encodeUnsafeUrlChars\s*\(\s*dropStoreBucketPrefix\s*\(/.test(
          fnSrc,
        );
      const idempotentSegments = /\.map\(\s*encodeUrlSegment\s*\)/.test(fnSrc);
      const naiveSegments = /\.map\([^)]*encodeURIComponent/.test(fnSrc);
      const missingParts = [
        !helperDefined && 'dropStoreBucketPrefix is not defined',
        !segDefined && 'encodeUrlSegment is not defined',
        !helperCalled && 'the absolute-URL branch does not strip the bucket marker',
        !idempotentSegments && 'segments are not encoded through encodeUrlSegment',
        naiveSegments && 'a branch still calls encodeURIComponent on whole segments (double-encoding risk)',
      ].filter(Boolean);
      if (missingParts.length) {
        return { ok: false, detail: `Worker sitemap image URLs must be store-clean: ${missingParts.join('; ')}` };
      }
      return {
        ok: true,
        detail: 'Worker strips the scrape_store marker and encodes segments idempotently, matching the front prerender',
      };
    })(),
  },
  {
    // The Worker builds its own sitemap from D1. Its <image:title> values come
    // from CMS titles that still carry the launch brand. Without a second
    // brand rewriter here, a rename fixes the front's 547 HTML files and the
    // XML but leaves the Worker's sitemap permanently stale (same family as
    // the sitemapCoverImage drift). Assert both the definition and the call:
    // a substring-only check would pass on the definition alone.
    name: 'worker-sitemap-image-title-brand',
    ...(() => {
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      const start = workerSrc.indexOf('function sitemapCoverTitle');
      if (start < 0) return { ok: false, detail: 'sitemapCoverTitle is not defined' };
      const end = workerSrc.indexOf('\n}', start);
      const fnSrc = workerSrc.slice(start, end < 0 ? undefined : end);
      const envTyped = /SITE_BRAND\?:/.test(workerSrc);
      const brandAware = /SITE_BRAND/.test(fnSrc) && /split\(["']BalanceBikeToddler["']\)/.test(fnSrc);
      const calledWithEnv = /sitemapCoverTitle\(\s*row\s*,\s*env\s*\)/.test(workerSrc);
      const wrangler = readFileSync(resolve(backendWorker, 'wrangler.toml'), 'utf8');
      const varDeclared = /^SITE_BRAND\s*=\s*["'][^"']+["']/m.test(wrangler);
      const missing = [
        !envTyped && 'Env has no SITE_BRAND field',
        !brandAware && 'sitemapCoverTitle does not normalize the legacy brand from env',
        !calledWithEnv && 'sitemapCoverTitle call site does not pass env',
        !varDeclared && 'wrangler.toml has no SITE_BRAND var',
      ].filter(Boolean);
      return missing.length
        ? { ok: false, detail: `Worker sitemap image titles must follow the site brand: ${missing.join('; ')}` }
        : { ok: true, detail: 'Worker normalizes sitemap image titles through SITE_BRAND at both definition and call site' };
    })(),
  },
  {
    // The Worker strips the trailing slash before looking a path up, so a key
    // written with one can never match and the old URL 404s instead of
    // redirecting.
    name: 'redirect-keys-no-trailing-slash',
    ok: retiredSources.every((from) => from === '/' || !from.endsWith('/')),
    detail: `retired-URL keys must not end with "/": ${retiredSources.filter((f) => f !== '/' && f.endsWith('/')).join(' ') || 'none'}`,
  },
  {
    // Cloudflare matches a route pattern literally: `host/foo` does not
    // intercept `/foo/`, and a retired directory URL is requested with the
    // slash. Whichever shape is present, the other must be too.
    name: 'redirect-routes-both-slash-forms',
    ok: retiredSources.every(
      (from) => !hasPattern(from) || hasPattern(`${from.replace(/\/+$/, '')}/`),
    ),
    detail: `every Worker route for a retired URL must exist in both slash shapes; missing: ${retiredSources.filter((f) => hasPattern(f) && !hasPattern(`${f.replace(/\/+$/, '')}/`)).map((f) => `${f}/`).join(' ') || 'none'}`,
  },
  {
    // The 2026-11-29 defect. Every retired-URL rule was emitted with
    // `zone_name = "balancebiketoddler.com"` hardcoded, so on the current site
    // the whole family answered 404 — including `/products/balance_bike`, which
    // had 109 impressions and 2 clicks in the old property. The pre-checks for
    // Google's change-of-address demand that old URLs redirect to the new site,
    // so a zone-local rule is not a redirect at all: it is a dead end.
    //
    // Asserted three ways, because "the rule exists somewhere" is the exact
    // shape of assertion that already failed here once:
    //   a. every retired source is routed on ALL declared zones;
    //   b. no zone is silently missing from the generated blocks;
    //   c. the current site's zone is present explicitly (not implied by a loop
    //      that could be emptied).
    name: 'redirect-retired-family-on-every-zone',
    ok:
      retiredRoutes.every((from) => WORKER_ROUTE_ZONES.every((zone) => coveredOn(zone, from))) &&
      WORKER_ROUTE_ZONES.length >= 2 &&
      WORKER_ROUTE_ZONES.includes('kidstravellab.com'),
    detail:
      `every retired-URL rule must be reachable on every zone in WORKER_ROUTE_ZONES ` +
      `[${WORKER_ROUTE_ZONES.join(' ')}], or the family 404s on that zone: ` +
      `${retiredRoutes
        .filter((from) => WORKER_ROUTE_ZONES.some((zone) => !coveredOn(zone, from)))
        .map((from) => `${from}@${WORKER_ROUTE_ZONES.filter((zone) => !coveredOn(zone, from)).join(',')}`)
        .slice(0, 8)
        .join(' ') || 'none'} (re-run scripts/sync_redirects_to_worker.mjs + scripts/sync_prune_map_to_worker.mjs)`,
  },
  {
    // And the reciprocal: no generated rule may be zone-local, because the only
    // thing a zone-local rule can do here is strand a URL on one host.
    name: 'redirect-generated-rules-not-zone-local',
    ok: [...new Set(retiredRoutes.flatMap((from) => [from, `${from.replace(/\/+$/, '')}/`]))].every(
      (path) => {
        const onZones = zonesFor(path);
        return onZones.size === 0 || onZones.size === WORKER_ROUTE_ZONES.length;
      },
    ),
    detail: `a retired-URL route routed on some zones but not all: ${
      [...new Set(retiredRoutes.flatMap((from) => [from, `${from.replace(/\/+$/, '')}/`]))]
        .map((path) => [path, zonesFor(path)])
        .filter(([, z]) => z.size > 0 && z.size !== WORKER_ROUTE_ZONES.length)
        .map(([path, z]) => `${path}(on ${[...z].join(',')})`)
        .slice(0, 6)
        .join(' ') || 'none'
    }`,
  },
  {
    // 2026-11-29: a redirect is only a redirect if its DESTINATION exists. The
    // /products/strollers/ re-home rules were written against a hardcoded
    // /products/kids-tricycles/<id> target, while the sibling /products/other/
    // rules resolved the same product with productDetailSlugDir(). When the
    // catalogue split that bucket into kids-wagons / kids-playards /
    // kids-ride-ons, only the resolved side followed: seven ids 301'd into a
    // 404 on both hosts, and no guard noticed because every existing check
    // inspected the SOURCE table and none asked whether the source had a page.
    //
    // Targets are checked against dist/, i.e. against the built site, so this
    // fails on "the target page was never emitted" rather than on the table
    // merely changing. Prefix targets are directory indexes; their children
    // cannot be enumerated here, but a prefix whose own root is missing is
    // already wrong.
    name: 'redirect-targets-exist-in-dist',
    ok: missingTargets.length === 0,
    detail:
      `every redirect target must be a page dist/ actually emits — a 301 into a 404 strands the ranking worse than the 404 it replaced: ` +
      `${missingTargets.slice(0, 8).map(([from, to]) => `${from} -> ${to}`).join(' ')}` +
      `${missingTargets.length > 8 ? ` (+${missingTargets.length - 8} more)` : ''}`,
  },
  {
    // And no product id may resolve to two different destinations. The seven
    // broken rules were not random: each id was reachable from two old paths and
    // the two halves of the table disagreed, so which old URL a crawler followed
    // decided whether the product survived. Two answers for one id IS the
    // defect, and it is checkable without knowing in advance which one is right.
    name: 'redirect-one-target-per-product-id',
    ok: conflictingIds.length === 0,
    detail:
      `a product id reachable from several retired paths must resolve to ONE destination: ` +
      `${conflictingIds.slice(0, 5).map(([id, targets]) => `${id} -> [${[...targets].join(' | ')}]`).join(' ')}`,
  },
  {
    // The two sides used to hold the same static dates twice: the front in
    // ASSET_FAMILY_LASTMOD / FAMILY_HUB_LASTMOD / TRANSPARENCY_LASTMOD, the
    // Worker in copies of all three. They agreed when written and stopped
    // agreeing on 2026-12-02 — /kids-bike-recalls/ and /kids-bike-size-chart/
    // were rewritten, the front was bumped, the Worker kept advertising
    // 2026-10-23, and that is the sitemap Google fetches. Comparing VALUES is
    // the only version of this check that could have failed then; every earlier
    // check asked whether a URL had *a* lastmod, never which one.
    name: 'static-lastmod-matches-dist',
    ...(() => {
      if (!workerStaticLastmod) {
        return {
          ok: false,
          detail: 'STATIC_PATH_LASTMOD is missing from the generated Worker module — re-run scripts/sync_sitemap_paths_to_worker.mjs',
        };
      }
      const dist = distStaticLastmod || {};
      if (Object.keys(dist).length === 0) {
        return {
          ok: false,
          detail:
            'dist/sitemap-static-lastmod.json is missing or empty. An empty map would make this comparison pass while proving nothing.',
        };
      }
      const keys = [...new Set([...Object.keys(dist), ...Object.keys(workerStaticLastmod)])];
      const diffs = keys.filter((k) => dist[k] !== workerStaticLastmod[k]);
      return diffs.length
        ? {
            ok: false,
            detail:
              'static <lastmod> differs between dist/sitemap.xml and the Worker: ' +
              diffs
                .slice(0, 6)
                .map((k) => `${k} (dist ${dist[k] ?? 'none'}, worker ${workerStaticLastmod[k] ?? 'none'})`)
                .join('; '),
          }
        : { ok: true, detail: `${keys.length} static route date(s) identical in dist and the Worker` };
    })(),
  },
  {
    // Content-change floor (2026-12-26). A CMS-backed page's lastmod comes from
    // the row's updatedAt, which only moves when someone re-saves the record.
    // The 2026-12-21 front commits materially changed the rendered HTML of 149
    // CMS routes (review FAQ + score table, product FAQ age/weight copy, the
    // Besrey merge) without touching a single row: the sitemap kept advertising
    // 2026-09-27 / 2026-10-25 and Google had no reason to refetch. The floor is
    // the honest change date, declared in scripts/content-change-lastmod.json,
    // audited against git by check:staticpagelastmod, and handed to the Worker
    // as CONTENT_FLOOR_LASTMOD so both builders date these routes the same.
    //
    // What is asserted: (a) the Worker map equals the build's resolved floor
    // map, value for value — the same "compare VALUES, not presence" rule that
    // caught the 2026-12-02 static-date drift; (b) the Worker applies it as a
    // POST-PASS over entryMap, so no branch (CMS row, zh edition, static path)
    // can bypass it; (c) the post-pass takes max(), so a later real row edit
    // still moves the date forward and the floor never regresses it; (d) the
    // floor map is non-empty, so a sync that silently emitted {} fails instead
    // of passing vacuously.
    name: 'content-floor-lastmod-parity',
    ...(() => {
      const floorPath = resolve(root, 'dist', 'sitemap-content-floor-lastmod.json');
      if (!existsSync(floorPath)) {
        return { ok: false, detail: 'dist/sitemap-content-floor-lastmod.json is missing — run a full build then sync:sitemappaths' };
      }
      const distFloor = JSON.parse(readFileSync(floorPath, 'utf8'));
      if (Object.keys(distFloor).length === 0) {
        return { ok: false, detail: 'dist floor map is empty — that would make the comparison pass while proving nothing' };
      }
      if (!workerContentFloorLastmod) {
        return { ok: false, detail: 'CONTENT_FLOOR_LASTMOD is missing from the generated Worker module — re-run scripts/sync_sitemap_paths_to_worker.mjs' };
      }
      const keys = [...new Set([...Object.keys(distFloor), ...Object.keys(workerContentFloorLastmod)])];
      const diffs = keys.filter((k) => distFloor[k] !== workerContentFloorLastmod[k]);
      if (diffs.length) {
        return {
          ok: false,
          detail:
            'content-floor <lastmod> differs between dist and the Worker: ' +
            diffs.slice(0, 6).map((k) => `${k} (dist ${distFloor[k] ?? 'none'}, worker ${workerContentFloorLastmod[k] ?? 'none'})`).join('; '),
        };
      }
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      const postPass = new RegExp(
        'for \\(const \\[loc, entry\\] of entryMap\\) \\{[\\s\\S]{0,600}?GENERATED_CONTENT_FLOOR_LASTMOD\\[path\\][\\s\\S]{0,200}?entry\\.lastmod < floor[\\s\\S]{0,120}?entry\\.lastmod = floor',
      ).test(workerSrc);
      if (!postPass) {
        return { ok: false, detail: 'the Worker no longer applies the content floor as a max() post-pass over entryMap — a branch can bypass it' };
      }
      // The floor map must never move a date BACKWARD: every key must be a
      // route the build sitemap emits, and its value must equal that route's
      // emitted <lastmod> (the build already took max()).
      const distXml = readFileSync(sitemapPath, 'utf8');
      const emitted = {};
      for (const block of distXml.match(/<url>[\s\S]*?<\/url>/g) || []) {
        const loc = (block.match(/<loc>([^<]*)<\/loc>/) || [])[1];
        const lm = (block.match(/<lastmod>([^<]*)<\/lastmod>/) || [])[1];
        if (loc) emitted[loc.replace(/^https?:\/\/[^/]+/, '')] = lm || null;
      }
      const notEmitted = keys.filter((k) => emitted[k] === undefined);
      const valueDrift = keys.filter((k) => emitted[k] !== undefined && emitted[k] !== distFloor[k]);
      if (notEmitted.length || valueDrift.length) {
        return {
          ok: false,
          detail:
            `content floor must describe the emitted sitemap: ` +
            `${notEmitted.length ? `not emitted: ${notEmitted.slice(0, 4).join(' ')}` : ''} ` +
            `${valueDrift.length ? `emitted date differs: ${valueDrift.slice(0, 4).map((k) => `${k} (floor ${distFloor[k]}, sitemap ${emitted[k]})`).join(' ') }` : ''}`.trim(),
        };
      }
      return { ok: true, detail: `${keys.length} content-floor route date(s) identical in dist and the Worker, applied as a max() post-pass` };
    })(),
  },
  {
    // The hand-written LEGACY_URL_REDIRECTS family, audited against the route
    // list. The generated blocks already have the zone check above; this table
    // is written by hand and was the one that shipped old-zone only.
    name: 'legacy-redirect-table-on-both-zones',
    ...(() => {
      const workerIndex = resolve(backendWorker, 'src', 'index.ts');
      const toml = resolve(backendWorker, 'wrangler.toml');
      if (!existsSync(workerIndex) || !existsSync(toml)) {
        return { ok: false, detail: 'backend worker sources not found — this guard must run with front/ and backend/ side by side' };
      }
      const { findings, keys } = auditLegacyZones({
        indexSource: readFileSync(workerIndex, 'utf8'),
        tomlSource: readFileSync(toml, 'utf8'),
      });
      return findings.length
        ? { ok: false, detail: `LEGACY_URL_REDIRECTS zone coverage: ${findings.slice(0, 8).join('; ')}` }
        : { ok: true, detail: `${keys.length} hand-written retired-URL keys each routed on ${WORKER_ROUTE_ZONES.length} zones` };
    })(),
  },
  {
    // A route is the only thing that makes the canonical-host 301 run at all:
    // without `www.<zone>/*` the request is answered by Pages, and the hostname
    // comparison in the Worker's fetch entry never executes. The rule existed on
    // the old zone only, so the live domain kept serving duplicate HTML at 200
    // and Google settled on www as canonical for /guides (measured 2026-12-02:
    // 32 www URLs, 91 impressions/28d). A route with no 301 behind it, or a 301
    // with no route in front of it, are the two halves of the same defect.
    name: 'www-host-redirect-on-every-zone',
    ...(() => {
      const missing = WORKER_ROUTE_ZONES.filter((zone) => !patterns.has(`www.${zone}/*`));
      if (missing.length) {
        return {
          ok: false,
          detail:
            `no www.<zone>/* route on ${missing.join(', ')} — that host is answered by Pages (200, duplicate HTML) ` +
            `instead of the Worker's 301 to the apex`,
        };
      }
      const src = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      if (!/hostname === wwwHost/.test(src)) {
        return {
          ok: false,
          detail:
            'the Worker fetch entry no longer compares requestUrl.hostname to wwwHost — the www route now reaches a handler that ignores it',
        };
      }
      return { ok: true, detail: `www -> apex 301 route present on ${WORKER_ROUTE_ZONES.length} zone(s)` };
    })(),
  },
  {
    // And the Worker must not grow a fourth copy. The date tables were removed
    // from the Worker on 2026-12-02; this fails if any of them is defined again
    // by name, so "restore the old constant" cannot quietly undo the single
    // source. Comments may still talk about them — only definitions count.
    name: 'no-hand-written-static-date-tables',
    ...(() => {
      const workerSrc = readFileSync(resolve(backendWorker, 'src', 'index.ts'), 'utf8');
      const banned = [
        'ASSET_FAMILY_LASTMOD',
        'FAMILY_HUB_LASTMOD',
        'TRANSPARENCY_LASTMOD',
        'assetFamilyLastmod',
        'familyHubLastmod',
      ].filter((n) => new RegExp(`const\\s+${n}\\b`).test(workerSrc));
      return banned.length
        ? {
            ok: false,
            detail:
              `the Worker must date static pages from the build's STATIC_PATH_LASTMOD, not a remembered copy; ` +
              `re-introduced: ${banned.join(', ')}`,
          }
        : { ok: true, detail: 'no hand-written static date table in the Worker' };
    })(),
  },
];

const failed = checks.filter((c) => !c.ok);
if (failed.length > 0) {
  console.error(JSON.stringify({ ok: false, failed }, null, 2));
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      checked: checks.map((c) => c.name),
      counts: {
        sitemapUrls: urlCount,
        assetPaths: distAssetPaths.length,
        noCmsPaths: distNoCmsPaths.length,
        retiredExactRules: retiredSources.length,
        workerRoutePatterns: patterns.size,
      },
    },
    null,
    2,
  ),
);
