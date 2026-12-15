/**
 * Live-vs-repo sitemap drift probe.
 *
 * WHY
 * ---
 * Two sitemaps exist and nothing checked that they agree with the repo:
 *   1. apex  https://kidstravellab.com/sitemap.xml
 *      Served by Cloudflare Pages from dist/sitemap.xml (NOT by the Worker —
 *      verified 2026-12-15: wrangler.toml has no sitemap route for this host).
 *   2. store https://store.balancebiketoddler.com/sitemap.xml
 *      Built and served by the Worker from D1.
 * `check:workerparity` reads the WORKSPACE, never the deployed artefact, so a
 * deployed Worker can drift from the repo without any guard noticing.
 *
 * WHAT IT ASSERTS
 * ---------------
 *   A. The apex sitemap is byte-identical to dist/sitemap.xml.
 *   B. The apex sitemap is served by Pages, not the Worker. The response shape
 *      names its implementer, so this is an assertion, not a guess.
 *   C. The Worker sitemap's URL set equals dist's, except for the routes
 *      declared in scripts/live-sitemap-baseline.json.
 *   D. The baseline itself is still accurate: a declared route that is no
 *      longer missing, or a missing route that is not declared, both fail.
 *   E. Old domain and www still redirect to the apex sitemap.
 *
 * EXIT CODES — a probe failure is NOT the same verdict as drift
 * ------------------------------------------------------------
 *   0  no drift
 *   1  drift found
 *   2  the probe could not read what it needed (network, missing dist, bad
 *      shape). Never report this as "no drift": an empty answer from a broken
 *      query is the failure mode this project keeps hitting.
 *
 * Usage: node scripts/check-live-sitemap-drift.mjs [--json]
 */
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const AS_JSON = process.argv.includes("--json");
const DIST = "dist/sitemap.xml";
const BASELINE = "scripts/live-sitemap-baseline.json";

const APEX = "https://kidstravellab.com/sitemap.xml";
const STORE = "https://store.balancebiketoddler.com/sitemap.xml";
const OLD_DOMAIN = "https://balancebiketoddler.com/sitemap.xml";
const WWW = "https://www.kidstravellab.com/sitemap.xml";

const findings = []; // drift
const probeProblems = []; // could not measure
const notes = [];

const fail = (msg) => findings.push(msg);
const broken = (msg) => probeProblems.push(msg);
const md5 = (buf) => createHash("md5").update(buf).digest("hex");
const norm = (u) => {
  const path = u.replace(/^https?:\/\/[^/]+/, "");
  return path === "/" ? "/" : path.replace(/\/$/, "");
};
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const lastmods = (xml) => {
  const out = new Map();
  for (const m of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g)) {
    out.set(norm(m[1]), m[2] || "");
  }
  return out;
};

async function get(url, { redirect = "manual" } = {}) {
  const res = await fetch(url, { redirect, headers: { "user-agent": "kidsmobi-drift-probe" } });
  const text = await res.text();
  return {
    status: res.status,
    text,
    location: res.headers.get("location") || "",
    cacheControl: res.headers.get("cache-control") || "",
    cfCacheStatus: res.headers.get("cf-cache-status") || "",
    contentType: res.headers.get("content-type") || "",
  };
}

/** A sitemap must parse and contain URLs, or the fetch proved nothing. */
function assertUsable(label, res) {
  if (res.status !== 200) { broken(`${label}: HTTP ${res.status}, expected 200`); return false; }
  const n = locs(res.text).length;
  if (n === 0) { broken(`${label}: 200 but 0 <loc> entries — the fetch did not return a usable sitemap`); return false; }
  if (!res.text.includes("<urlset")) { broken(`${label}: no <urlset> root element`); return false; }
  return true;
}

async function main() {
  if (!existsSync(DIST)) {
    broken(`${DIST} not found — build first. Comparing live against a missing reference is not a pass.`);
    return report();
  }
  const distBuf = readFileSync(DIST);
  const distXml = distBuf.toString("utf8");
  const distMd5 = md5(distBuf);
  const distLocs = locs(distXml);
  if (distLocs.length === 0) broken(`${DIST} contains 0 <loc> entries — the local artefact is broken`);
  notes.push(`dist ${DIST}: ${distLocs.length} URLs, md5 ${distMd5}`);

  // ---- A + B: apex sitemap ------------------------------------------------
  let apex;
  try { apex = await get(APEX); } catch (e) { broken(`apex fetch failed: ${e.message}`); return report(); }
  if (assertUsable("apex sitemap", apex)) {
    const liveMd5 = md5(Buffer.from(apex.text, "utf8"));
    notes.push(`apex ${APEX}: ${locs(apex.text).length} URLs, md5 ${liveMd5}`);
    if (liveMd5 !== distMd5) {
      const liveSet = new Set(locs(apex.text).map(norm));
      const distSet = new Set(distLocs.map(norm));
      const onlyLive = [...liveSet].filter((u) => !distSet.has(u));
      const onlyDist = [...distSet].filter((u) => !liveSet.has(u));
      fail(`apex sitemap differs from ${DIST} (live md5 ${liveMd5} vs dist ${distMd5}); `
        + `only-live ${onlyLive.length}, only-dist ${onlyDist.length}`);
      onlyLive.slice(0, 10).forEach((u) => fail(`  only on live: ${u}`));
      onlyDist.slice(0, 10).forEach((u) => fail(`  only in dist: ${u}`));
      const dl = lastmods(distXml), ll = lastmods(apex.text);
      const changed = [...dl.keys()].filter((k) => ll.has(k) && dl.get(k) !== ll.get(k));
      changed.slice(0, 10).forEach((k) => fail(`  lastmod differs ${k}: live ${ll.get(k)} vs dist ${dl.get(k)}`));
    }
    // B: implementer fingerprint. Worker responses carry a long max-age; Pages
    // static assets come back DYNAMIC and must-revalidate.
    if (/max-age=31536000/.test(apex.cacheControl)) {
      fail(`apex sitemap is Worker-served (cache-control: ${apex.cacheControl}). `
        + "It is expected to be the Pages static asset; a Worker route would silently take over.");
    }
    if (apex.cfCacheStatus !== "DYNAMIC") {
      notes.push(`apex cf-cache-status is "${apex.cfCacheStatus}" (expected DYNAMIC). `
        + "If this ever stops being DYNAMIC, the purge workflow — which purges a different zone — stops working.");
    }
  }

  // ---- C + D: Worker sitemap ---------------------------------------------
  let store;
  try { store = await get(STORE); } catch (e) { broken(`store fetch failed: ${e.message}`); return report(); }
  if (assertUsable("worker sitemap", store)) {
    const workerLocs = locs(store.text);
    notes.push(`worker ${STORE}: ${workerLocs.length} URLs, md5 ${md5(Buffer.from(store.text, "utf8"))}`);
    const distSet = new Set(distLocs.map(norm));
    const workerSet = new Set(workerLocs.map(norm));
    const missingFromWorker = [...distSet].filter((u) => !workerSet.has(u));
    const extraInWorker = [...workerSet].filter((u) => !distSet.has(u));

    let declared = [];
    if (existsSync(BASELINE)) {
      declared = JSON.parse(readFileSync(BASELINE, "utf8"))?.workerMissingFromDist?.routes || [];
    } else {
      broken(`${BASELINE} not found — cannot tell accepted drift from real drift`);
    }
    const declaredSet = new Set(declared.map(norm));

    const undeclaredMissing = missingFromWorker.filter((u) => !declaredSet.has(u));
    const staleDeclarations = declared.filter((u) => !missingFromWorker.includes(u));

    undeclaredMissing.forEach((u) => fail(`worker sitemap is missing ${u} and it is not declared in ${BASELINE}`));
    extraInWorker.forEach((u) => fail(`worker sitemap has ${u}, which dist does not`));
    staleDeclarations.forEach((u) => fail(`${BASELINE} declares ${u} as missing, but it is no longer missing — update the baseline`));

    const declaredPresent = declared.filter((u) => missingFromWorker.includes(u));
    if (declaredPresent.length) {
      notes.push(`accepted worker gap (declared in ${BASELINE}): ${declaredPresent.length} route(s) — ${declaredPresent.join(", ")}`);
    }

    // F: on the URLs both sitemaps carry, the DATES must agree too. The
    // URL-set comparison above cannot see a date that drifted while the URL
    // stayed put — which is how /kids-bike-size-chart/ kept advertising
    // 2026-12-02 on the Worker after the front had moved it, and how a
    // per-language stamp could be honoured by one builder and ignored by the
    // other.
    const distDates = lastmods(distXml);
    const workerDates = lastmods(store.text);
    const shared = [...distDates.keys()].filter((k) => workerDates.has(k));
    const dateDrift = shared.filter((k) => distDates.get(k) !== workerDates.get(k));
    dateDrift.slice(0, 10).forEach((k) =>
      fail(`worker lastmod differs for ${k}: worker "${workerDates.get(k)}" vs dist "${distDates.get(k)}"`));
    if (dateDrift.length > 10) fail(`  ... and ${dateDrift.length - 10} more lastmod differences`);
    notes.push(`lastmod compared on ${shared.length} shared URLs, ${dateDrift.length} differ`);
  }

  // ---- E: redirects -------------------------------------------------------
  for (const [label, url] of [["old domain", OLD_DOMAIN], ["www", WWW]]) {
    try {
      const r = await get(url);
      if (r.status !== 301 && r.status !== 308) fail(`${label} ${url} returned ${r.status}, expected a redirect to the apex sitemap`);
      else if (norm(r.location) !== norm(APEX)) fail(`${label} ${url} redirects to "${r.location}", expected ${APEX}`);
      else notes.push(`${label} ${url} -> ${r.location} (${r.status})`);
    } catch (e) { broken(`${label} fetch failed: ${e.message}`); }
  }

  return report();
}

function report() {
  if (AS_JSON) {
    console.log(JSON.stringify({ ok: findings.length === 0 && probeProblems.length === 0, findings, probeProblems, notes }, null, 2));
  } else {
    notes.forEach((n) => console.log(`  ${n}`));
    if (probeProblems.length) {
      console.error("\n[PROBE FAILURE] could not measure — this is NOT a pass:");
      probeProblems.forEach((p) => console.error("  -", p));
    }
    if (findings.length) {
      console.error("\n[DRIFT]");
      findings.forEach((f) => console.error("  -", f));
    }
    if (!findings.length && !probeProblems.length) console.log("\n[ok] live sitemaps agree with the repo.");
  }
  if (probeProblems.length) process.exit(2);
  if (findings.length) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(2); });
