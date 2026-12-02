/**
 * Every retired-URL 301 must be installed on BOTH zones.
 *
 * Why this guard exists
 * ---------------------
 * `[[routes]]` is scoped to a zone. A pattern declared only on
 * balancebiketoddler.com does not run on kidstravellab.com: the request falls
 * through to Pages, which has no file for a retired slug, and answers 404. The
 * old zone then 301s to the new one and lands on that 404 — a two-hop dead end
 * that looks like a redirect in wrangler.toml and behaves like a 404 in the
 * browser.
 *
 * That exact defect shipped once (6bfc6e6) for the 200 generated blocks, but
 * the hand-written LEGACY_URL_REDIRECTS family in src/index.ts was missed: all
 * 19 of its exact-path routes were old-zone only (verified live 2026-12-02 —
 * /reviews/single/single-review-balance-bike-performance-fit returned 404 on
 * kidstravellab.com and 301 on balancebiketoddler.com).
 *
 * Nothing in `dist/` can see this: the table is correct, the redirect handler
 * is correct, only the shipping route list is short. So the check has to read
 * the two files the Worker actually deploys.
 *
 * Where it runs
 * -------------
 * NOT in CI. The two files it reads live in the backend repo, which the CI
 * runner does not check out, so a CI step here can only fail on the missing
 * checkout — it did exactly that on 51cc966, three minutes after being wired
 * into job ③. It is reachable from the manual release sequence instead: the
 * audit is exported and check:workerparity calls it, and that guard is already
 * a documented pre-deploy step (same repository-visibility constraint).
 *
 * If it is ever wired into CI again, the missing-input branch exits 2 with a
 * message that says so, rather than a stack trace.
 *
 * Usage:
 *   node scripts/check-legacy-route-zones.mjs
 *   node scripts/check-legacy-route-zones.mjs --self-test   (proves it can fail)
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const selfTest = process.argv.includes("--self-test");

const indexTsPath = resolve(root, "..", "backend", "api", "worker", "src", "index.ts");
const tomlPath = resolve(root, "..", "backend", "api", "worker", "wrangler.toml");

/** Keys of LEGACY_URL_REDIRECTS — the hand-written exact-path family. */
function legacyKeys(indexSource) {
  const start = indexSource.indexOf("const LEGACY_URL_REDIRECTS: Record<string, string> = {");
  if (start === -1) return null;
  const end = indexSource.indexOf("\n};", start);
  if (end === -1) return null;
  const body = indexSource.slice(start, end);
  return [...body.matchAll(/^\s{2}"(\/[^"]+)":/gm)].map((m) => m[1]);
}

/** All `[[routes]]` pattern/zone pairs, in file order. */
function routeBlocks(tomlSource) {
  return [...tomlSource.matchAll(/\[\[routes\]\]\s*\npattern = "([^"]+)"\s*\nzone_name = "([^"]+)"/g)].map(
    (m) => ({ pattern: m[1], zone: m[2] }),
  );
}

function audit({ indexSource, tomlSource }) {
  const findings = [];
  const keys = legacyKeys(indexSource);
  if (!keys) {
    findings.push("could not locate LEGACY_URL_REDIRECTS in src/index.ts (renamed? the guard reads it by literal)");
    return { findings, keys: [], blocks: [] };
  }
  const blocks = routeBlocks(tomlSource);
  if (!blocks.length) {
    findings.push("no [[routes]] blocks parsed from wrangler.toml");
    return { findings, keys, blocks };
  }
  const byPattern = new Map(blocks.map((b) => [b.pattern, b.zone]));

  const zones = ["kidstravellab.com", "balancebiketoddler.com"];
  for (const key of keys) {
    for (const zone of zones) {
      const pattern = `${zone}${key}`;
      if (!byPattern.has(pattern)) {
        findings.push(`LEGACY_URL_REDIRECTS["${key}"] has no route on ${zone} — that zone answers 404`);
      }
    }
  }

  const seen = new Set();
  for (const b of blocks) {
    if (seen.has(b.pattern)) findings.push(`duplicate route pattern: ${b.pattern}`);
    seen.add(b.pattern);
  }

  return { findings, keys, blocks };
}

/** The two files this needs, relative to the front repo root. */
export const LEGACY_ZONE_INPUTS = {
  indexTsPath: resolve(process.cwd(), "..", "backend", "api", "worker", "src", "index.ts"),
  tomlPath: resolve(process.cwd(), "..", "backend", "api", "worker", "wrangler.toml"),
};

/**
 * The audit, without any I/O of its own, so check:workerparity can run the same
 * implementation instead of a second copy of the rule.
 */
export function auditLegacyZones({ indexSource, tomlSource }) {
  return audit({ indexSource, tomlSource });
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (!isMain) {
  // Imported (by check-worker-sitemap-parity): export only, no exit().
} else {
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : null);

let indexSource = read(indexTsPath);
let tomlSource = read(tomlPath);

if (selfTest) {
  // Negative control: drop one new-zone route from an in-memory copy and prove
  // the audit reports it. A guard that cannot fail is not a guard.
  if (!indexSource || !tomlSource) {
    console.error("check:legacyroutexzones self-test cannot run — source files missing");
    process.exit(1);
  }
  const keys = legacyKeys(indexSource) || [];
  if (!keys.length) {
    console.error("check:legacyroutexzones self-test cannot run — no legacy keys parsed");
    process.exit(1);
  }
  const victim = `pattern = "kidstravellab.com${keys[0]}"`;
  if (!tomlSource.includes(victim)) {
    console.error(`check:legacyroutexzones self-test cannot run — ${victim} not present`);
    process.exit(1);
  }
  const sabotaged = tomlSource.replace(
    `[[routes]]\n${victim}\nzone_name = "kidstravellab.com"`,
    "",
  );
  const { findings } = audit({ indexSource, tomlSource: sabotaged });
  if (!findings.some((f) => f.includes(keys[0]) && f.includes("kidstravellab.com"))) {
    console.error("check:legacyroutexzones self-test FAILED — removing a route did not produce a finding");
    process.exit(1);
  }
  const clean = audit({ indexSource, tomlSource });
  if (clean.findings.length) {
    console.error("check:legacyroutexzones self-test FAILED — the real files do not pass");
    for (const f of clean.findings) console.error("  - " + f);
    process.exit(1);
  }
  console.log(`check:legacyroutexzones self-test OK — ${keys.length} keys x 2 zones; removing one route is detected`);
  process.exit(0);
}

if (!indexSource || !tomlSource) {
  // Exit 2, not 1: this is "cannot look", not "looked and found a defect". The
  // distinction is what tells the next person that a CI step here proves
  // nothing instead of telling them the routes are broken.
  console.error(JSON.stringify({
    ok: false,
    exit: 2,
    failed: [{
      name: "inputs-present",
      detail: `missing ${[!indexSource && indexTsPath, !tomlSource && tomlPath].filter(Boolean).join(", ")} — ` +
        "this guard reads the backend repo, which CI does not check out. Run it from a workstation with front/ and backend/ side by side.",
    }],
  }, null, 2));
  process.exit(2);
}

const { findings, keys, blocks } = audit({ indexSource, tomlSource });

if (findings.length) {
  console.error(`check:legacyroutexzones FAILED — ${findings.length} finding(s)`);
  for (const f of findings.slice(0, 40)) console.error("  - " + f);
  if (findings.length > 40) console.error(`  … and ${findings.length - 40} more`);
  process.exit(1);
}

console.log(
  `check:legacyroutexzones OK — ${keys.length} LEGACY_URL_REDIRECTS keys each routed on both zones; ${blocks.length} route blocks total`,
);
}
