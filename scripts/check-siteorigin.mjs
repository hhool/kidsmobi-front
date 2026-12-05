#!/usr/bin/env node
/**
 * Guard: every prerendered/assembled HTML page declares ONE site origin.
 *
 * Why this exists
 * ---------------
 * The site origin appears in canonical, og:url and a large amount of JSON-LD
 * (@id, url, logo, publisher.@id, BreadcrumbList items). Historically these
 * were 100+ independently hardcoded `https://balancebiketoddler.com` literals
 * across prerender-pages.ts and build-static-home.mjs. When the site was built
 * for a new domain, the homepage canonical changed but product/guide canonicals
 * and every JSON-LD @id kept pointing at the old domain — a silent, invasive
 * SEO failure that the existing length/TDK checks could not see.
 *
 * The fix rewrites the origin at the single HTML write points. This guard
 * proves it actually happened by inspecting the REAL built files in dist/:
 *
 *   1. no <link rel=canonical> or og:url points at the OLD origin (when a
 *      non-default target origin is expected);
 *   2. no JSON-LD origin field still carries the old origin;
 *   3. the media subdomain https://store.balancebiketoddler.com is PRESERVED
 *      (the literal rewrite must not have corrupted asset URLs).
 *
 * Usage
 *   node scripts/check-siteorigin.mjs                                    # current site build
 *   node scripts/check-siteorigin.mjs --expect-origin https://kidstravellab.com --expect-brand KidsTravelLab
 *   node scripts/check-siteorigin.mjs --expect-origin https://balancebiketoddler.com  # legacy build only
 *
 * Exit 0 = all checks pass; exit 1 = at least one hard failure.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

const ROOT = arg("--root", "dist");
// The default must be the origin the build actually targets, or this guard
// spends its life failing on the correct build (and a permanently-red guard is
// an ignored guard). kidstravellab.com is the current site since the 2026-11
// migration; the legacy origin is still the right value only when explicitly
// asked for, which is what the `OLD` constant below is for.
const EXPECT = (arg("--expect-origin", "https://kidstravellab.com") || "").replace(/\/$/, "");
const OLD = "https://balancebiketoddler.com";
const MEDIA = "https://store.balancebiketoddler.com";
const isCustom = EXPECT !== OLD;

// A published mail address is its own artifact: `hello@<host>` contains the
// legacy host but not the legacy ORIGIN, so every assertion below that looks
// for `https://balancebiketoddler.com` walks straight past it. That is not
// hypothetical — `dist/llms.txt` shipped `hello@balancebiketoddler.com` while
// this guard reported "no file references the legacy origin in any spelling".
// Measured before fixing: injecting the address back still left the run green.
const oldHost = (() => { try { return new URL(OLD).host; } catch { return null; } })();
const expectHost = (() => { try { return new URL(EXPECT).host; } catch { return null; } })();
/** `@oldhost` but not `@store.oldhost` — the media subdomain is storage, not the site. */
const legacyMailRE = oldHost
  ? new RegExp(`[A-Za-z0-9._%+-]+@${oldHost.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9.-])`, "gi")
  : null;

// Optional brand assertion: when --expect-brand is given, no <title> may carry
// the legacy brand token, and any title that DID carry it must now carry the
// expected brand. We do not require every title to carry a brand — product
// review titles ("<model> Review") intentionally have no brand suffix.
const EXPECT_BRAND = arg("--expect-brand", "");
const OLD_BRAND = "BalanceBikeToddler";

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith(".html")) out.push(p);
  }
  return out;
}

const files = walk(ROOT);

/**
 * Files served as text but not as HTML. `walk()` above collects only *.html,
 * and every origin rule below is applied inside that loop — so a shipped
 * llms.txt carrying the old origin in its H1, its policy links and its
 * trailing canonical was invisible to all of them. Eight mentions, on the one
 * file an answer engine is most likely to read in full. Coverage measured by
 * "which files does this check open" has to include the plain-text ones.
 */
const TEXT_ASSETS = ["llms.txt"];
const textFiles = TEXT_ASSETS.map((name) => join(ROOT, name)).filter((p) => existsSync(p));

const checks = [];
function record(ok, detail) {
  checks.push({ ok: Boolean(ok), detail });
}

record(files.length > 0, `found ${files.length} HTML files under ${ROOT}/`);
// A negative assertion ("no legacy origin anywhere") is trivially satisfied by
// finding no files, so the plain-text inputs are counted too.
record(textFiles.length === TEXT_ASSETS.length,
  textFiles.length ? `found ${textFiles.length} plain-text asset(s): ${textFiles.map((p) => p.slice(ROOT.length + 1)).join(", ")}`
    : `none of ${TEXT_ASSETS.join(", ")} found under ${ROOT}/ — the legacy-origin assertion below would pass by reading nothing`);

let canonicalCount = 0;
let ogUrlCount = 0;
let mediaRefCount = 0;
let titleCount = 0;
let titledBrandCount = 0;
let jsonldExpectedCount = 0;
const canonicalViolations = [];
const ogViolations = [];
const jsonldViolations = [];
const brandViolations = [];
// Legacy-origin scan that also catches percent-encoded spellings.
let encodedOriginCount = 0;
let encodedExpectedCount = 0;
let allowedTotal = 0;
const encodedViolations = [];
const missingExpected = [];
const allowedReasons = new Map();
const legacyToken = /balancebiketoddler\.com/g;

// Deliberate, truthful mentions of the legacy domain. Each entry is a narrow
// pattern with a reason; anything not matching one of these is a leak.
const LEGACY_ALLOWED = [
  {
    // Three mailboxes. kidstravellab.com has no MX record, so these are the
    // only addresses that actually receive mail.
    pattern: /(?:contact|hello|privacy)@balancebiketoddler\.com/g,
    why: "contact mailbox on a domain with working MX",
  },
  {
    // The recorded filename of a GSC export shown on a transparency page.
    pattern: /balancebiketoddler\.com-Performance-on-Search-[\d-]+\.zip/g,
    why: "GSC export filename (historical record)",
  },
];

for (const file of files) {
  const html = readFileSync(file, "utf8");
  const rel = relative(ROOT, file);

  // title brand token: only flag legacy brand presence, never require a brand.
  if (EXPECT_BRAND) {
    const tm = /<title>([\s\S]*?)<\/title>/i.exec(html);
    if (tm) {
      titleCount += 1;
      const title = tm[1];
      if (title.includes(EXPECT_BRAND)) titledBrandCount += 1;
      if (title.includes(OLD_BRAND)) brandViolations.push(`${rel}: legacy brand in <title>: ${title.slice(0, 60)}`);
    }
  }

  // canonical host
  for (const m of html.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi)) {
    const href = (/href=["']([^"']+)["']/i.exec(m[0]) || [])[1];
    if (!href) continue;
    canonicalCount += 1;
    const host = href.startsWith("http") ? new URL(href).origin : "";
    if (host !== EXPECT) canonicalViolations.push(`${rel}: ${href} (host=${host}, want=${EXPECT})`);
  }

  // og:url host
  for (const m of html.matchAll(/<meta\b[^>]*property=["']og:url["'][^>]*>/gi)) {
    const content = (/content=["']([^"']+)["']/i.exec(m[0]) || [])[1];
    if (!content) continue;
    ogUrlCount += 1;
    const host = content.startsWith("http") ? new URL(content).origin : "";
    if (host !== EXPECT) ogViolations.push(`${rel}: ${content} (host=${host}, want=${EXPECT})`);
  }

  // JSON-LD origin fields.
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const raw = m[1];
    if (raw.includes(EXPECT) && /"(?:@id|url)"/.test(raw)) jsonldExpectedCount += 1;
    if (isCustom && raw.includes(OLD)) {
      // Ignore text that merely mentions the old brand URL in prose; we only
      // care about machine-readable origin fields. Cheap heuristic: any
      // `"key": "https://balancebiketoddler.com...` occurrence inside JSON-LD.
      const fieldHits = [...raw.matchAll(/"(?:@id|url|logo|item|target)"\s*:\s*"(https:\/\/balancebiketoddler\.com[^"]*)"/g)].map((x) => x[1]);
      for (const hit of fieldHits) jsonldViolations.push(`${rel}: ${hit}`);
    }
  }

  // media subdomain must survive the literal rewrite
  mediaRefCount += (html.match(/https:\/\/store\.balancebiketoddler\.com/g) || []).length;

  // ENCODED FORMS of the old origin.
  //
  // The rewrites above only see the literal `https://balancebiketoddler.com`.
  // A share intent carries the page URL inside a query string, so the same
  // origin also travels as https%3A%2F%2F… and https%3A//… . The footer's
  // Facebook button shipped that shape on every page and this guard reported
  // zero legacy origins, because it was grepping for one spelling.
  //
  // Strip the preserved media subdomain first, then look for ANY appearance of
  // the legacy host token — encoded or not. If a legacy origin is somewhere we
  // have not thought of, this still catches it.
  if (isCustom) {
    const withoutMedia = html.split(MEDIA).join("");
    // store.balancebiketoddler.com may also appear percent-encoded inside an
    // image URL param; that is a media reference too, not an origin.
    const encodedMedia = MEDIA.replace(/:/g, "%3A").replace(/\//g, "%2F");
    const withoutEncodedMedia = withoutMedia.split(encodedMedia).join("").split(MEDIA.replace(/:/g, "%3A")).join("");

    // TRUTHFUL mentions are not leaks. Two categories survive on purpose:
    //  1. the three contact mailboxes, which live on a domain that has MX;
    //     kidstravellab.com publishes none, so rewriting them would make every
    //     contact link bounce;
    //  2. a Google Search Console export FILENAME recorded on a transparency
    //     page — that is the name of a file that was really exported.
    // They are listed here rather than deleted, so the count is visible and a
    // NEW spelling cannot hide behind them.
    let allowed = 0;
    let residue = withoutEncodedMedia;
    for (const { pattern, why } of LEGACY_ALLOWED) {
      const found = residue.match(pattern);
      if (!found) continue;
      allowed += found.length;
      allowedReasons.set(why, (allowedReasons.get(why) || 0) + found.length);
      residue = residue.replace(pattern, "");
    }

    const encodedHits = [...residue.matchAll(legacyToken)].length;
    encodedOriginCount += encodedHits;
    if (encodedHits > 0) {
      const at = residue.search(legacyToken);
      const sample = residue.slice(Math.max(0, at - 60)).slice(0, 140);
      encodedViolations.push(`${rel}: ${encodedHits} legacy origin reference(s): …${sample.replace(/\s+/g, " ")}`);
    }
    allowedTotal += allowed;
    // Positive truth: the file must actually name the expected origin, so a
    // rewritten-but-empty artifact cannot pass by containing nothing at all.
    if (html.includes(EXPECT)) encodedExpectedCount += 1;
    else missingExpected.push(rel);
  }
}

// Plain-text assets are a third write point, and one that the HTML loop above
// could not reach. llms.txt is assembled from the public/ frame (written
// against the source anchor) and used to be copied verbatim, so its H1,
// contact block, policy links and trailing canonical all shipped the old
// domain on the new site. Assert the shipped files, with a positive count so a
// missing file cannot pass by being empty.
for (const p of textFiles) {
  const rel = p.slice(ROOT.length + 1);
  const text = readFileSync(p, "utf8");
  if (isCustom) {
    // `.split(undefined)` returns the whole string, so a misspelled constant
    // here would count 1 hit on every file — or, with `!== 0` inverted, pass
    // everything. Measure with a real literal.
    const legacyHits = text.split(OLD).length - 1;
    const sample = [...text.matchAll(new RegExp(`[^\\n]*${OLD.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^\\n]*`, "g"))]
      .slice(0, 3).map((m) => m[0].trim().slice(0, 90)).join(" | ");
    record(legacyHits === 0,
      legacyHits
        ? `${rel} still names the legacy origin ${OLD} (${legacyHits}x): ${sample}`
        : `${rel} does not name the legacy origin`);
  }
  record(text.includes(EXPECT), `${rel} names the expected origin ${EXPECT}`);
  if (legacyMailRE) {
    const hits = [...text.matchAll(legacyMailRE)].map((m) => m[0]);
    record(hits.length === 0,
      hits.length
        ? `${rel} still publishes a legacy mail address on ${oldHost} (${hits.length}x): ${[...new Set(hits)].slice(0, 3).join(", ")}`
        : `${rel} publishes no mail address on ${oldHost}`);
    if (expectHost) {
      const onTarget = [...text.matchAll(new RegExp(`@${expectHost.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9.-])`, "gi"))].length;
      if (onTarget > 0) record(true, `${rel} publishes ${onTarget} mail address(es) on ${expectHost}`);
    }
  }
  if (EXPECT_BRAND) {
    const legacyBrandHits = text.split(OLD_BRAND).length - 1;
    record(legacyBrandHits === 0,
      legacyBrandHits ? `${rel} still carries the legacy brand "${OLD_BRAND}" (${legacyBrandHits}x)` : `${rel} does not carry the legacy brand`);
    record(text.includes(EXPECT_BRAND), `${rel} names the expected brand "${EXPECT_BRAND}"`);
  }
}

// The sitemap is a second write point with its own identity fields: <loc>
// (origin) and <image:title> (brand, inherited from the CMS/HTML title). The
// 2026-11-27 migration rewrote all 547 HTML files yet left 10 legacy-brand
// image titles in sitemap.xml — invisible to an HTML-only guard. Assert the
// actual built XML, with positive counts so an empty/missing file cannot pass.
const sitemapPath = arg("--sitemap", join(ROOT, "sitemap.xml"));
if (existsSync(sitemapPath)) {
  const xml = readFileSync(sitemapPath, "utf8");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const wrongLoc = locs.filter((loc) => !loc.startsWith(`${EXPECT}/`) && loc !== EXPECT);
  record(locs.length > 0, `asserted ${locs.length} sitemap <loc> entries`);
  record(wrongLoc.length === 0,
    wrongLoc.length ? `sitemap <loc> on unexpected origin (${wrongLoc.length}): ${wrongLoc.slice(0, 5).join(", ")}` : "every sitemap <loc> is on the expected origin");

  const imageTitles = [...xml.matchAll(/<image:title>([^<]*)<\/image:title>/g)].map((m) => m[1]);
  if (EXPECT_BRAND) {
    const titled = imageTitles.filter((t) => t.includes(EXPECT_BRAND));
    const legacy = imageTitles.filter((t) => t.includes(OLD_BRAND));
    record(imageTitles.length > 0, `asserted ${imageTitles.length} sitemap <image:title> entries`);
    record(titled.length > 0, `asserted ${titled.length} sitemap image titles actually carry "${EXPECT_BRAND}" (proves XML rewrite ran)`);
    record(legacy.length === 0,
      legacy.length ? `sitemap <image:title> carries legacy brand (${legacy.length}): ${legacy.slice(0, 5).join(" | ")}` : `no sitemap image title carries the legacy brand "${OLD_BRAND}"`);
  }
} else {
  record(false, `expected sitemap at ${sitemapPath} but file is missing`);
}

// Pages serves the static robots.txt in preference to the Worker's handler, so
// a stale Sitemap: line here silently advertises the old domain's sitemap.
const robotsPath = join(ROOT, "robots.txt");
if (existsSync(robotsPath)) {
  const robots = readFileSync(robotsPath, "utf8");
  const declared = (/^Sitemap:\s*(\S+)/im.exec(robots) || [])[1] || "";
  const declaredOrigin = declared.startsWith("http") ? new URL(declared).origin : "";
  record(declaredOrigin === EXPECT,
    `robots.txt Sitemap directive: ${declared || "(missing)"} (want origin ${EXPECT})`);
}

record(canonicalCount > 0, `asserted ${canonicalCount} canonical tags`);
record(ogUrlCount > 0, `asserted ${ogUrlCount} og:url tags`);
record(canonicalViolations.length === 0,
  canonicalViolations.length ? `canonical not on expected origin ${EXPECT} (${canonicalViolations.length}):\n    ${canonicalViolations.slice(0, 8).join("\n    ")}` : `every canonical is on ${EXPECT}`);
record(ogViolations.length === 0,
  ogViolations.length ? `og:url not on expected origin ${EXPECT} (${ogViolations.length}):\n    ${ogViolations.slice(0, 8).join("\n    ")}` : `every og:url is on ${EXPECT}`);
record(jsonldViolations.length === 0,
  jsonldViolations.length ? `JSON-LD origin field still on OLD origin (${jsonldViolations.length}):\n    ${jsonldViolations.slice(0, 8).join("\n    ")}` : "no JSON-LD origin field points at the old origin");
record(jsonldExpectedCount > 0, `asserted ${jsonldExpectedCount} JSON-LD nodes on ${EXPECT} (proves origin rewrite ran)`);
if (EXPECT_BRAND) {
  record(titleCount > 0, `asserted ${titleCount} <title> tags for brand`);
  record(titledBrandCount > 0, `asserted ${titledBrandCount} titles actually carry "${EXPECT_BRAND}" (proves rewrite ran)`);
  record(brandViolations.length === 0,
    brandViolations.length ? `title brand mismatch (${brandViolations.length}):\n    ${brandViolations.slice(0, 8).join("\n    ")}` : `no <title> carries the legacy brand "${OLD_BRAND}"`);
}
// Only require media presence when the built tree actually references R2 media.
// (An empty/zero build would be caught by the canonical/og count checks above.)
if (isCustom && mediaRefCount > 0) {
  record(true, `media subdomain preserved (${mediaRefCount} references)`);
}

if (isCustom) {
  record(encodedOriginCount === 0,
    encodedOriginCount ? `legacy origin still referenced, any spelling (${encodedViolations.length} file(s)):\n    ${encodedViolations.slice(0, 8).join("\n    ")}`
      : "no file references the legacy origin in any spelling (literal, percent-encoded, lower-cased)");
  record(allowedTotal > 0,
    `counted ${allowedTotal} deliberate legacy-domains mention(s): ${[...allowedReasons].map(([w, n]) => `${n}x ${w}`).join("; ") || "none"}`);
  record(encodedExpectedCount > 0, `asserted ${encodedExpectedCount} files positively name ${EXPECT}`);
  record(missingExpected.length === 0,
    missingExpected.length ? `${missingExpected.length} file(s) never name the expected origin: ${missingExpected.slice(0, 5).join(", ")}`
      : "every file names the expected origin");
}

let failed = 0;
console.log(`check-siteorigin  expect=${EXPECT}  files=${files.length}`);
for (const c of checks) {
  console.log(`  ${c.ok ? "PASS" : "FAIL"}  ${c.detail}`);
  if (!c.ok) failed += 1;
}
if (failed) {
  console.error(`\nFAILED: ${failed} check(s).`);
  process.exit(1);
}
console.log("\nAll origin checks passed.");
