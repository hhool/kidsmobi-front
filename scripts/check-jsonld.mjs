#!/usr/bin/env node
/**
 * BreadcrumbList has to exist where Google renders a trail, and it has to end
 * at the page itself.
 *
 * A 2026-10-25 audit reported the guides/reviews family as shipping "only
 * Organization + WebSite" JSON-LD. That was wrong for the detail pages (they
 * have Article/NewsArticle + BreadcrumbList) but right for the five section
 * hubs: /guides, /news, /reviews and their Chinese editions declared no
 * BreadcrumbList at all, so the one place a "Home > section" trail is most
 * obvious was the one place it was missing. The hub emitter was fixed the
 * same day; this guard keeps it fixed.
 *
 * The audit also showed how easy that gap is to miss: the JSON-LD on these
 * pages is an ARRAY of objects, so a checker that reads only a top-level
 * "@type" sees nothing and reports the page as bare. Every extraction here
 * unwraps arrays first.
 *
 * Checks (over the built dist/):
 *   1. every page in the guides / news / reviews families (English and
 *      Chinese, hubs + channels + details) declares a BreadcrumbList;
 *   2. every trail ends at the page it sits on, and the five hub trails start
 *      at the homepage (Home > section);
 *   3. any page declaring Article or NewsArticle also declares a
 *      BreadcrumbList (the pair travels together).
 *
 * Run: npm run check:jsonld   (after `npm run build`)
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const DIST = resolve(process.env.CHECK_JSONLD_ROOT || "dist");
// Follow the deployment origin so the guard stays valid across a domain migration.
const SITE = (process.env.SITE_ORIGIN || "https://kidstravellab.com").replace(/\/$/, "");

const problems = [];
const fail = (where, msg) => problems.push(`${where} — ${msg}`);

if (!existsSync(DIST)) {
  console.error(JSON.stringify({ ok: false, failed: ["dist missing — run npm run build first"] }, null, 2));
  process.exit(1);
}

function walk(dir) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

/** Every JSON-LD object on the page. The payload is an array, so unwrap it. */
function jsonLdObjects(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let parsed;
    try {
      parsed = JSON.parse(m[1]);
    } catch {
      continue; // a malformed block is a different bug; not this guard's
    }
    for (const o of Array.isArray(parsed) ? parsed : [parsed]) {
      if (o && typeof o === "object") out.push(o);
    }
  }
  return out;
}

function breadcrumbOf(html) {
  return jsonLdObjects(html).find((o) => o["@type"] === "BreadcrumbList") || null;
}

const rel = (file) => file.slice(DIST.length + 1).split("\\").join("/");

/**
 * The five section hubs. `hubFile` sits next to the family directory
 * (dist/guides.html, not dist/guides/index.html), so it is checked apart from
 * the walk.
 */
const FAMILIES = [
  { dir: "guides", hubFile: "guides.html", url: `${SITE}/guides` },
  { dir: "news", hubFile: "news.html", url: `${SITE}/news` },
  { dir: "reviews", hubFile: "reviews.html", url: `${SITE}/reviews` },
  { dir: join("zh", "guides"), hubFile: join("zh", "guides.html"), url: `${SITE}/zh/guides` },
  { dir: join("zh", "news"), hubFile: join("zh", "news.html"), url: `${SITE}/zh/news` },
];

let pagesChecked = 0;

function checkTrail(file, pageUrl, { requireHomeStart = false } = {}) {
  const html = readFileSync(file, "utf8");
  const bc = breadcrumbOf(html);
  const where = rel(file);
  if (!bc) {
    fail(where, "no BreadcrumbList in the JSON-LD — the SERP trail comes from here");
    return;
  }
  const items = Array.isArray(bc.itemListElement) ? bc.itemListElement : [];
  if (items.length < 2) {
    fail(where, `BreadcrumbList carries ${items.length} item(s) — a trail needs at least two steps`);
    return;
  }
  // The trail has to end at the page it sits on, whatever shape it takes:
  // channel pages start at the homepage, article details start at their hub.
  const last = items[items.length - 1];
  if (String(last?.item || "") !== pageUrl) {
    fail(where, `the trail ends at "${last?.item}", expected the page itself "${pageUrl}"`);
  }
  if (requireHomeStart) {
    const first = items[0];
    if (String(first?.item || "") !== `${SITE}/`) {
      fail(where, `the hub trail starts at "${first?.item}", expected the homepage "${SITE}/"`);
    }
  }
}

for (const fam of FAMILIES) {
  for (const file of walk(join(DIST, fam.dir))) {
    pagesChecked += 1;
    // The page's own URL is whatever the trail should end at; derive it from
    // the canonical link rather than reimplementing the route table.
    const html = readFileSync(file, "utf8");
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
    checkTrail(file, canonical ? canonical[1] : fam.url);
  }
  const hubPath = join(DIST, fam.hubFile);
  if (!existsSync(hubPath)) {
    fail(fam.hubFile, "the hub page is missing from dist");
    continue;
  }
  pagesChecked += 1;
  checkTrail(hubPath, fam.url, { requireHomeStart: true });
}

// Article and its breadcrumb travel together: a detail page that loses one
// loses the trail in the SERP while still looking fine on the page itself.
for (const fam of FAMILIES) {
  for (const file of walk(join(DIST, fam.dir))) {
    const html = readFileSync(file, "utf8");
    const isArticle = jsonLdObjects(html).some(
      (o) => o["@type"] === "Article" || o["@type"] === "NewsArticle",
    );
    if (isArticle && !breadcrumbOf(html)) {
      fail(rel(file), "declares Article/NewsArticle but no BreadcrumbList");
    }
  }
}

// SearchAction has to point at a real, parameterised search endpoint.
// Audit M13: the SPA's buildWebsiteSchema() appended a WebSite SearchAction
// targeting /products?search={search_term_string}, but the products view
// only reads age/type/size/power — the URL was decorative, and the sitelinks
// search box it advertises does not exist. The action was removed; this guard
// keeps it from coming back on either side until a ?q= consumer is wired.
let searchActionHits = 0;
for (const file of walk(DIST)) {
  const html = readFileSync(file, "utf8");
  if (/"@type"\s*:\s*"SearchAction"/.test(html)) {
    searchActionHits += 1;
    fail(rel(file), "declares a SearchAction, but the site has no parameterised search endpoint (audit M13)");
  }
}
for (const asset of existsSync(join(DIST, "assets")) ? readdirSync(join(DIST, "assets")) : []) {
  if (!/^index-.*\.js$/.test(asset)) continue;
  const bundle = readFileSync(join(DIST, "assets", asset), "utf8");
  if (/"SearchAction"/.test(bundle)) {
    searchActionHits += 1;
    fail(`assets/${asset}`, "SPA bundle still emits a SearchAction without a real search endpoint (audit M13)");
  }
}

// Organization.sameAs has to point at profiles, and every X reference has to
// use the ONE handle declared in src/lib/socialShare.ts. On 2026-11-03 the
// prerender copy-pasted the sameAs array into six renderers while the SPA read
// the constant, so the live HTML said BalanceBikeToddler and the hydrated page
// said bbtreviews — both valid URLs, so nothing failed loudly. This guard reads
// the built dist/ so it catches whichever side drifts next.
const xHandleMatch = readFileSync(resolve("src/lib/socialShare.ts"), "utf8").match(
  /OFFICIAL_X_HANDLE\s*=\s*"([^"]+)"/,
);
const officialX = xHandleMatch ? `https://x.com/${xHandleMatch[1]}` : null;
// A platform root is worse than no sameAs: it tells a crawler nothing and
// Google treats it as an unverified profile claim.
const BARE_PLATFORM_ROOTS = new Set([
  "https://www.facebook.com",
  "https://facebook.com",
  "https://www.instagram.com",
  "https://instagram.com",
  "https://x.com",
  "https://twitter.com",
  "https://www.youtube.com",
  "https://youtube.com",
  "https://www.tiktok.com",
]);

/** sameAs can hang off a nested publisher/author, so walk the whole tree. */
function collectSameAs(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) collectSameAs(item, out);
    return out;
  }
  if (Array.isArray(node.sameAs)) {
    for (const url of node.sameAs) if (typeof url === "string") out.push(url);
  }
  for (const value of Object.values(node)) {
    if (value && typeof value === "object") collectSameAs(value, out);
  }
  return out;
}

if (!officialX) {
  fail("src/lib/socialShare.ts", "cannot read OFFICIAL_X_HANDLE — the X handle guard is blind");
}

const sameAsSeen = new Set();
for (const file of walk(DIST)) {
  const where = rel(file);
  // Per page, deduped: the same Organization can appear standalone and again
  // as a nested publisher, and repeating one problem three times buries the
  // real count.
  for (const url of new Set(collectSameAs(jsonLdObjects(readFileSync(file, "utf8"))))) {
    sameAsSeen.add(url);
    const normalized = url.replace(/\/+$/, "");
    if (BARE_PLATFORM_ROOTS.has(normalized)) {
      fail(where, `sameAs points at the platform root "${url}" — name a real profile instead`);
    }
    if (officialX && /^https?:\/\/(www\.)?(x|twitter)\.com\//i.test(url) && normalized !== officialX) {
      fail(where, `sameAs says "${url}" but the official X handle is "${officialX}"`);
    }
  }
}

// --- Entity graph (R-928) ---------------------------------------------------
//
// Every page must file the site under ONE entity, and that entity has to be the
// first Organization on the page: the audit reads the first Organization and
// its first @id, so a citation that happens to precede ours would become the
// entity the site is filed under. src/lib/entityGraph.ts is what produces this;
// these are the literals it produces, repeated here on purpose — if the module
// ever renames the id, this guard fails instead of quietly agreeing with it.
const CANONICAL_ORG_ID = `${SITE}/#organization`;
const DESK_ORG_ID = `${SITE}/#editorial-desk`;
// Defaults to the brand the entity graph actually emits (src/lib/entityGraph.ts
// SITE_BRAND). Keeping the retired launch brand here meant the Organization
// name assertion could only ever be satisfied by a legacy build, so it silently
// stopped comparing anything once the site was rebranded.
const ORGANIZATION_NAME = process.env.SITE_BRAND || "KidsTravelLab";

/** Every Organization node on the page, in document order, nested ones included. */
function collectOrganizations(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    for (const item of node) collectOrganizations(item, out);
    return out;
  }
  const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
  if (types.includes("Organization")) out.push(node);
  for (const value of Object.values(node)) {
    if (value && typeof value === "object") collectOrganizations(value, out);
  }
  return out;
}

let entityPages = 0;
let entityTotal = 0;
for (const file of walk(DIST)) {
  const where = rel(file);
  const html = readFileSync(file, "utf8");
  entityTotal += 1;
  const firstBlock = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!firstBlock) {
    fail(where, "no JSON-LD at all — the entity graph reaches every page");
    continue;
  }

  let first;
  try {
    const parsed = JSON.parse(firstBlock[1]);
    first = Array.isArray(parsed) ? parsed[0] : parsed;
  } catch {
    fail(where, "the first JSON-LD block is not valid JSON");
    continue;
  }
  if (!first || first["@type"] !== "Organization" || first["@id"] !== CANONICAL_ORG_ID) {
    fail(
      where,
      `the first JSON-LD node is ${JSON.stringify(first?.["@type"])} / ${JSON.stringify(first?.["@id"])} — ` +
        "the site Organization has to lead the page",
    );
  } else {
    entityPages += 1;
  }

  const organizations = collectOrganizations(jsonLdObjects(html));
  const described = organizations.filter((node) => node["@id"] === CANONICAL_ORG_ID);
  if (described.length !== 1) {
    fail(where, `${described.length} descriptions of ${CANONICAL_ORG_ID} — the entity is described once and referenced elsewhere`);
  }
  // A node that names the site but carries a different identity is the exact
  // drift R-928 is about: two graphs for one operator.
  for (const node of organizations) {
    if (node.name !== ORGANIZATION_NAME || node["@id"] === CANONICAL_ORG_ID) continue;
    fail(where, `an Organization names "${ORGANIZATION_NAME}" but carries @id ${JSON.stringify(node["@id"])}`);
  }
  for (const node of organizations) {
    if (node["@id"] !== DESK_ORG_ID) continue;
    if (typeof node.url !== "string" || !node.parentOrganization) {
      fail(where, "the editorial desk is a bare name — give it a url and a parentOrganization");
    }
  }
  // The desk is a team. Dressing it as a Person would be the one claim this
  // site's transparency page promises never to make.
  for (const node of jsonLdObjects(html)) {
    const walkPersons = (value) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) return value.forEach(walkPersons);
      if (value["@type"] === "Person" && /editorial team/i.test(String(value.name || ""))) {
        fail(where, "the editorial team is marked up as a Person — name a real person or keep it an Organization");
      }
      Object.values(value).forEach(walkPersons);
    };
    walkPersons(node);
  }
}

// --- Dataset license (GSC "Missing field license") ------------------------
//
// google_search_console's Datasets report lists `license` as a recommended
// field; 2026-12-14's export flagged one item. Three of the Dataset emitters
// (sizing, kids sizing, recall record) shipped without it while a dozen others
// carried CC BY 4.0. A crawler sees one cold HTML doc per page, so the check
// runs over the built dist/ — both the prerendered and the SPA-injected nodes —
// and requires every Dataset to declare a non-empty license URL.
const LICENSE_URL = /^https?:\/\//i;
let datasetNodes = 0;
let datasetLicensed = 0;
for (const file of walk(DIST)) {
  const where = rel(file);
  const html = readFileSync(file, "utf8");
  for (const node of jsonLdObjects(html)) {
    const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
    if (!types.includes("Dataset")) continue;
    datasetNodes += 1;
    const license = node.license;
    if (typeof license === "string" && LICENSE_URL.test(license.trim())) {
      datasetLicensed += 1;
    } else {
      fail(where, `Dataset "${String(node.name || "").slice(0, 60)}" has no valid license URL`);
    }
  }
}
// A positive count keeps this guard from passing vacuously when no Dataset is
// found at all (e.g. a build that stopped emitting them).
if (datasetNodes === 0) {
  fail("dist", "no Dataset node found anywhere — the license guard is blind");
}

const ok = problems.length === 0;
console.log(
  JSON.stringify(
    {
      ok,
      pagesChecked,
      entityPages,
      entityTotal,
      entityId: CANONICAL_ORG_ID,
      datasetNodes,
      datasetLicensed,
      searchActionHits,
      families: FAMILIES.map((f) => f.url),
      sameAs: [...sameAsSeen].sort(),
      officialX,
      problems,
    },
    null,
    2,
  ),
);
process.exit(ok ? 0 : 1);
