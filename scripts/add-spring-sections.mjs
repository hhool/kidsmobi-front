/**
 * B-plan: add a spring-season section to the articles that already carry the
 * A-plan upgrade. Grounded in the same published catalog snapshot, no new thin
 * pages, no invented figures — the seasonal angle is a reader need (post-winter
 * restart), not a claim about search volume.
 *
 * Usage:
 *   source ~/.sextant/kidsmobi-cms.env
 *   node scripts/add-spring-sections.mjs            # dry run
 *   node scripts/add-spring-sections.mjs --apply    # write D1
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();
const SNAPSHOT = "scripts/cms-snapshots/guides.json";
const BACKUP = join(process.cwd(), ".workbuddy", "tmp", "spring-sections");
const MARK = "<!-- B-plan:spring-section 2026-12-15 -->";

const SECTIONS = {
  "best-balance-bike-2026": [
    "Spring is when a stored balance bike gets its first real use, and the fit check changes because the child grew over winter. Re-check seat height before the first ride: both feet should still plant flat with a slight knee bend. Check that the tyres hold air (or that EVA foam wheels are intact), that the fasteners are still tight after storage, and that the helmet still sits level — children outgrow helmets faster than bikes.",
    "Surface choice matters more in early spring. Start on flat, dry pavement or short grass; wet leaves and mud hide the surface a balance bike needs to push against. The [where to ride guide](/guides/scenario/where-to-ride-balance-bike) covers surfaces, and the [safety checks guide](/guides/risk/balance-bike-safety-checks) is the five-minute pre-ride routine.",
  ],
  "best-electric-car-for-kids-2026": [
    "After a winter in storage, a ride-on's battery is the part to check before the first spring drive. Charge it fully, then confirm the charger is not unusually hot and the pack shows no swelling — both are stop-use signals regardless of the listing. A pack stored flat all winter may not hold its charge; [battery care](/guides/maintenance/kids-ride-on-battery-care) covers the daily habits that preserve it.",
    "Re-check the weight limit in spring too: a child who grew over winter may now be near the car's limit, which changes acceleration, braking and run time. Start the season on flat, dry pavement with the parental remote in your hand, and read the [weight-limit guide](/guides/risk/kids-ride-on-weight-limit) before letting a heavier child drive.",
  ],
  "stroller-travel-airplane": [
    "Spring travel is the first real test of a stored travel stroller. Before a trip, open and fold it a few times to confirm the hinge and latch still work, check the tyres and brakes, and measure the folded size again rather than trusting last year's number. If it has been in a damp store, air the fabric and check the harness straps before putting a child in it.",
    "If the stroller spent winter at the back of a closet, re-read the folded dimensions against the airline's current rule — cabin allowance changes — and keep the stroller bag handy for gate check. The [safety tips guide](/guides/risk/stroller-safety-tips) covers the checks that apply on every trip.",
  ],
};

function unwrap(p) {
  if (Array.isArray(p?.data)) return p.data;
  if (Array.isArray(p)) return p;
  return null;
}
async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { Accept: "application/json", "x-cms-admin-token": TOKEN, "user-agent": "Mozilla/5.0", ...(options.headers || {}) },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  try { return JSON.parse(text); } catch { return {}; }
}
function additions(slug) {
  const ps = SECTIONS[slug];
  return [MARK, "", "## Spring: first rides after storage", "", ...ps.flatMap((p) => [p, ""])].join("\n");
}
function check(planned) {
  const bad = [];
  for (const { slug, before, next } of planned) {
    if (!next.en.content.includes(MARK)) bad.push(`${slug}: marker missing`);
    if (!next.en.content.startsWith(String(before.en.content || "").replace(/\s+$/, ""))) bad.push(`${slug}: original body altered`);
    for (const k of Object.keys(next)) {
      if (k === "en" || k === "updatedAt") continue;
      if (JSON.stringify(next[k]) !== JSON.stringify(before[k])) bad.push(`${slug}: ${k} changed`);
    }
    for (const k of Object.keys(next.en)) {
      if (k === "content") continue;
      if (JSON.stringify(next.en[k]) !== JSON.stringify(before.en[k])) bad.push(`${slug}: en.${k} changed`);
    }
  }
  return bad;
}

async function main() {
  if (!TOKEN) { console.error("CMS_ADMIN_ALL_TOKEN is required."); process.exit(1); }
  const guides = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`));
  if (!guides) { console.error("Unexpected CMS response"); process.exit(1); }
  const planned = [];
  for (const [slug] of Object.entries(SECTIONS)) {
    const r = guides.find((x) => x.slug === slug);
    if (!r) { console.error(`[FAIL] missing ${slug}`); process.exitCode = 1; continue; }
    if (String(r.en?.content || "").includes(MARK)) { console.log(`[skip] ${slug}`); continue; }
    const before = r;
    const next = { ...r, en: { ...r.en, content: `${String(r.en.content).replace(/\s+$/, "")}\n\n${additions(slug)}` }, updatedAt: new Date().toISOString() };
    planned.push({ slug, before, next });
    console.log(`[plan] ${slug.padEnd(38)} +${next.en.content.length - String(r.en.content).length} chars`);
  }
  if (process.exitCode) { console.error("Plan aborted."); process.exit(1); }
  if (!planned.length) { console.log("Nothing to do."); return; }
  const bad = check(planned);
  if (bad.length) { console.error("Refusing:"); bad.forEach((b) => console.error("  -", b)); process.exit(1); }
  console.log("truth/shape check OK");
  if (!APPLY) { console.log(`Dry run: ${planned.length} article(s). Re-run --apply.`); return; }
  mkdirSync(BACKUP, { recursive: true });
  const f = join(BACKUP, `guides-before-${Date.now()}.json`);
  writeFileSync(f, JSON.stringify(planned.map((p) => p.before), null, 2));
  console.log(`backup: ${f}`);
  let ok = 0;
  for (const { slug, next } of planned) {
    const saved = await request("/api/cms/guides/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
    if (!saved?.data?.saved) { console.error(`[FAIL] ${slug}: ${JSON.stringify(saved).slice(0, 160)}`); process.exitCode = 1; }
    else { ok++; console.log(`[ok] ${slug}`); }
  }
  console.log(`Applied ${ok}/${planned.length}.`);
}
main().catch((e) => { console.error(e); process.exit(1); });
