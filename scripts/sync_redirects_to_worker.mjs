/**
 * Mirrors the front build's legacy-product redirect map into the backend Worker.
 *
 * Why the Worker owns these rules: Cloudflare Pages caps `_redirects` and drops
 * whatever overflows *without failing the build*. The retired-URL family is the
 * one part of that file that grows with the catalogue (every re-homed
 * `/products/other/<id>` listing needs its own line), so it now lives in the
 * Worker, whose route table has no budget. Pages keeps only the bare app roots
 * and the SPA prefix fallback.
 *
 * Source of truth stays in the front repo: the prerender computes the map from
 * live CMS data and publishes it as dist/data/legacy-redirects.json (exact
 * path -> path, plus 1:1 prefix pairs). This script mirrors that file into
 * backend/api/worker/src/legacyRedirects.generated.ts and keeps a marked block
 * of Worker routes in backend/api/worker/wrangler.toml in sync — without the
 * routes the Worker never sees the request, because Pages answers the SPA
 * shell first.
 *
 * Route patterns emitted (deliberately few — every pattern intercepts real
 * traffic, and the Worker answers 404 for anything it does not redirect):
 *   - one `<prefix>/*` per 1:1 prefix rule (also covers its trailing-slash
 *     form, because `*` matches the empty string);
 *   - one `/<prefix>/other/*` wildcard for the abolished other bucket, so its
 *     per-product 301s and their slash forms all reach the handler; unknown
 *     ids fall through to a scoped Pages passthrough in index.ts;
 *   - one exact pattern per remaining exact rule whose path is not already
 *     covered by one of the wildcards above.
 *
 * Run from front/ after any catalogue change:
 *   npm run build && node scripts/sync_redirects_to_worker.mjs
 * then redeploy the Worker (needs a Cloudflare API token; nothing is stored
 * locally). Re-running is idempotent: the wrangler.toml block is replaced
 * wholesale between its markers.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { routeBlocksFor } from "./workerRouteZones.mjs";
import {
  assertNoDuplicatePatterns,
  writeGeneratedBlocks,
} from "./wranglerRouteBlocks.mjs";

const root = process.cwd();

const mapPath = resolve(root, "dist", "data", "legacy-redirects.json");
if (!existsSync(mapPath)) {
  console.error(`missing ${mapPath} — run \`npm run build\` first (the prerender computes the map from live CMS data)`);
  process.exit(1);
}

const map = JSON.parse(readFileSync(mapPath, "utf8"));
const exact = Object.entries(map.exact || {}).map(([from, to]) => [String(from), String(to)]);
const prefix = (map.prefix || []).map(([from, to]) => [String(from), String(to)]);
// Directory-index families. Same 1:1 semantics as `prefix`, but every child URL
// ends in a slash and that slash is the canonical form, so the Worker appends
// the remainder and then terminates it. Emitted as a separate table for the
// same reason the front publishes it separately: one expansion rule cannot be
// correct for a file route and a directory index at the same time.
const prefixDir = (map.prefixDir || []).map(([from, to]) => [String(from), String(to)]);
// Rows the catalogue gate withheld: absolute per-id rules derived from "this
// record got no detail page". They are ordinary exact rules at the Worker's
// level — the separate key exists so the parity guard can distinguish them from
// curated 1:1 families and assert the destination is a hub that really exists.
const withheld = (map.withheld || []).map(([from, to]) => [String(from), String(to)]);
if (!exact.length && !prefix.length && !prefixDir.length) {
  console.error(`${mapPath} carries no rules — refusing to wipe the Worker's redirect table`);
  process.exit(1);
}

// Curated rules win over derived ones on a key collision: the curated table is
// the reviewed answer, the withheld table is a mechanical fallback.
const emittedExact = [...exact];
for (const [from, to] of withheld) if (!emittedExact.some(([f]) => f === from)) emittedExact.push([from, to]);

const OTHER_BUCKET = "/products/other";
const otherBucketExact = emittedExact.filter(([from]) => from.startsWith(`${OTHER_BUCKET}/`));
const needsOtherWildcard = otherBucketExact.length > 0;

// Which exact rules still need their own pattern. An exact rule is covered when
// a 1:1 prefix rule already intercepts everything beneath it (its trailing-
// slash form included), or when the other-bucket wildcard does.
const isCovered = (from) =>
  prefix.some(([prefixFrom]) => from.startsWith(`${prefixFrom}/`))
  || prefixDir.some(([prefixFrom]) => from === prefixFrom || from.startsWith(`${prefixFrom}/`))
  || (needsOtherWildcard && from.startsWith(`${OTHER_BUCKET}/`));

// Both slash shapes, because Cloudflare matches a route pattern literally: a
// rule keyed without the trailing slash (the shape the Worker looks up) does
// NOT intercept a request for the slash form, and a retired directory-style
// URL is exactly the one that gets requested with the slash. Emitting both is
// still exact — neither pattern widens onto paths the rule does not own, which
// is why this is not done with a `/*` pattern.
const uncoveredExactPaths = emittedExact.filter(([from]) => !isCovered(from)).map(([from]) => from);

// `from/*` and `from` are two different patterns and BOTH are required: `*`
// matches the remainder AFTER a slash, so `host/guides/bicycle/*` does not
// intercept `/guides/bicycle` — it intercepts `/guides/bicycle/` and everything
// deeper. On 2026-11-25 the guide families were emitted wildcard-only, and all
// four bare forms answered 404 in production while every slash form redirected
// correctly. The retired directories no longer exist, so Pages had no 308 to
// fall back on either. (This comment previously claimed `*` also covers the
// slash form "because `*` matches the empty string" — true for the slash form,
// false for the bare one, and the asymmetry is what shipped the bug.)
// Bare path patterns. The host is added per zone by routeBlocksFor(), because
// the same rules must be installed on BOTH zones: the old domain still serves
// its 301s, and the new domain needs the retired-URL rules or they are lost
// (see scripts/workerRouteZones.mjs for the incident that proved it).
const patterns = [
  ...prefix.map(([from]) => `${from}/*`),
  ...prefixDir.flatMap(([from]) => [`${from}`, `${from}/*`]),
  ...(needsOtherWildcard ? [`${OTHER_BUCKET}/*`] : []),
  ...uncoveredExactPaths.flatMap((from) => [`${from}`, `${from}/`]),
];

const header = `// AUTO-GENERATED by front/scripts/sync_redirects_to_worker.mjs — do not edit by hand.
// Source of truth: the front build's dist/data/legacy-redirects.json, computed
// by scripts/prerender-pages.ts from live CMS data. Cloudflare Pages caps
// _redirects, so this family lives here instead; re-sync after any catalogue
// change:  cd front && npm run build && node scripts/sync_redirects_to_worker.mjs
`;

const outFile = resolve(root, "..", "backend", "api", "worker", "src", "legacyRedirects.generated.ts");
writeFileSync(
  outFile,
  `${header}
/**
 * Exact retired path -> canonical path. Keyed on the no-trailing-slash form;
 * the handler strips the slash before lookup, and every slash form is covered
 * by a Worker route pattern (see wrangler.toml).
 */
export const LEGACY_PRODUCT_REDIRECTS: Record<string, string> = {
${emittedExact.map(([from, to]) => `  ${JSON.stringify(from)}: ${JSON.stringify(to)},`).join("\n")}
};

/**
 * Retired prefix -> canonical prefix. Anything under \`from\` maps 1:1, which is
 * what the old \`/products/<legacy>/* -> /products/<kebab>/:splat\` _redirects
 * rules did. The abolished /products/other/ bucket is deliberately absent: its
 * per-product targets are exact rules above, and unknown ids must keep hitting
 * the SPA shell rather than a misleading redirect.
 */
export const LEGACY_CATEGORY_PREFIX_REDIRECTS: ReadonlyArray<readonly [string, string]> = [
${prefix.map(([from, to]) => `  [${JSON.stringify(from)}, ${JSON.stringify(to)}],`).join("\n")}
];

/**
 * Retired prefix -> canonical prefix, over DIRECTORY indexes.
 *
 * Same 1:1 semantics as the file table above, but the expansion differs: every
 * child URL of these families ends in a slash and that slash is its canonical
 * form, so the Worker appends the remainder and then terminates it
 * (/guides/<old>/<rest> -> /guides/<new>/<rest>/). The file table appends the
 * remainder verbatim, because its children are filenames.
 *
 * Targets already carry the trailing slash; the handler strips the request's
 * trailing slash before lookup, so the remainder never begins with one and the
 * join cannot produce a double slash.
 */
export const LEGACY_GUIDE_PREFIX_REDIRECTS: ReadonlyArray<readonly [string, string]> = [
${prefixDir.map(([from, to]) => `  [${JSON.stringify(from)}, ${JSON.stringify(to)}],`).join("\n")}
];
`,
  "utf8",
);
console.log(
  `wrote ${outFile} (${emittedExact.length} exact incl. ${withheld.length} withheld-record fallback + ${prefix.length} file prefix + ${prefixDir.length} directory prefix rule(s), ${otherBucketExact.length} in the other bucket)`,
);

// --- keep the Worker routes in wrangler.toml in lockstep ---------------------
const MARKER = "# --- generated: legacy product URL routes (sync_redirects_to_worker.mjs) ---";
const END_MARKER = "# --- end legacy product URL routes ---";
const tomlPath = resolve(root, "..", "backend", "api", "worker", "wrangler.toml");
const routeBlock = [
  MARKER,
  "# Retired legacy product URLs (underscore category dirs + the abolished",
  "# /products/other/ bucket) 301 to their kebab-case successors — see",
  "# LEGACY_PRODUCT_REDIRECTS / LEGACY_CATEGORY_PREFIX_REDIRECTS in",
  "# src/legacyRedirects.generated.ts. Pages no longer carries these rules.",
  ...patterns.flatMap((pattern) =>
    routeBlocksFor(pattern).map(
      ({ pattern: full, zoneName }) => `[[routes]]
pattern = "${full}"
zone_name = "${zoneName}"`,
    ),
  ),
  END_MARKER,
  "",
].join("\n");

// Ownership is explicit, not positional: strip EVERY generated block, rewrite
// only this one, then emit all of them in the canonical order declared by
// wranglerRouteBlocks.mjs. Replacing "my range only" is what let the pruned
// block swallow the legacy block and silently drop 160 routes.
const toml = writeGeneratedBlocks(readFileSync(tomlPath, "utf8"), { legacy: routeBlock });
writeFileSync(tomlPath, toml, "utf8");

// Guard: duplicate patterns are exactly what broke `wrangler deploy` on
// 2026-10-18 (error 10020). Fail loudly here instead of at deploy time.
const routeCount = assertNoDuplicatePatterns(toml);
console.log(
  `updated legacy-product routes in ${tomlPath} (${patterns.length} patterns x ${routeBlocksFor("").length} zone(s), ${routeCount} route(s) total)`,
);
