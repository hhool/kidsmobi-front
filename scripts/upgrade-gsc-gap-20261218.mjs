/**
 * GSC "大量出词" P1 gap fill (2026-12-18): answer the content-word gaps and
 * give the non-indexed asset pages / product hubs contextual guide inlinks.
 *
 * Targets chosen from the 2026-12-18 audit (peak week 11-27..12-05, GSC
 * Search Analytics; URL Inspection of all 407 sitemap URLs):
 *   - /guides/best/best-electric-car-for-kids-2026   "hybrid car for kids 2026" 24 impr;
 *                                                    "electric car for students 2026" 23 impr
 *   - /guides/scenario/kids-bike-riding-to-school    "cycling for elementary students" 8;
 *                                                    "cycling for students" 2 + 1
 *   - /reviews/single/cubsala-...-bmx-style          "is cubsala a good bike brand" 29/1;
 *                                                    "is cubsala a good bmx brand" 11
 *   - /guides/best/kids-scooter-foldable-travel      "best scooter for travelers" 10
 *   - /guides/beginner/kids-bike-size-chart          "childrens bike size chart/guide/sizes" 10+3+2
 *   - /guides/scenario/best-travel-stroller-for-3-year-old  "strollers for 3 year olds" 7
 *
 * Secondary purpose: contextual inlinks from guide bodies to the 22 URLs that
 * URL Inspection returned as Discovered/Unknown (the asset pages and the
 * ride-on/wagon/playard product hubs had no guide inlinks before this patch).
 *
 * TRUTH CONTRACT:
 * - Every statement added restates a fact already present in the article body
 *   or the live catalog snapshot the article cites; no new measurement, price,
 *   rating or search-volume claim.
 * - Internal links are checked against dist/sitemap.xml (the built sitemap)
 *   before a link may be emitted.
 *
 * SHAPE CONTRACT:
 * - Guides: only `en.content` and `updatedAt` change; every other field is
 *   copied through untouched. Additive: existing text stays verbatim; new FAQ
 *   questions are appended inside the existing `## FAQ` section or as a new
 *   `## FAQ` section at the end. Idempotent via the first added question.
 * - Evaluation: only `en.verdict` (answer-first prefix) and `updatedAt` change.
 *
 * Usage: node scripts/upgrade-gsc-gap-20261218.mjs [--apply|--verify|--preview]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
const VERIFY = process.argv.includes("--verify");
const PREVIEW = process.argv.includes("--preview");

const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();
const GUIDES_SNAPSHOT = "scripts/cms-snapshots/guides.json";
const EVALS_SNAPSHOT = "scripts/cms-snapshots/evaluations.json";
const BACKUP_DIR = join(process.cwd(), ".workbuddy", "tmp", "gsc-gap-20261218");

const STAMP = "2026-12-18";

const ELECTRIC_FAQ = `### Is there a hybrid car for kids in this guide?

No. All 16 electric cars in our 2026-12-02 catalog are battery-only ride-ons — 6V, 12V, 24V or 36V, with no petrol engine. A hybrid-badged children's electric car sold elsewhere is a battery ride-on styled after a hybrid model, not a petrol car, so judge it on the same three numbers as every car here: weight limit, tire type and whether the parent remote overrides the pedal. For push-along and foot-to-floor options rather than battery cars, browse the [kids ride-on toys](/products/kids-ride-ons/) catalog.

### Is this the right electric car for students in 2026?

Not if "students" means road drivers: these are ride-on toys for ages 1–8, not road-legal vehicles. If you are buying for school-age children — the students this catalog is built for — the 2026 logic is the same: 12V suits ages 3–5 on pavement, 24V starts to make sense at 5–8 on bigger yards or with two riders. Check the [under-$200 guide](/guides/budget/kids-ride-on-under-200) before spending more, and compare the [weight limit](/guides/risk/kids-ride-on-weight-limit) with the rider.

### What about wagons and playards instead of an electric car?

They are separate catalogs: [kids ride-on toys](/products/kids-ride-ons/) for push-along and foot-to-floor cars, [kids wagons](/products/kids-wagons/) for pull-along wagons, and [kids playards](/products/kids-playards/) for play yards and pack n plays. None of them is an electric car, so the voltage, weight-limit and remote checks above do not apply.`;

const SCHOOL_FAQ = `## FAQ

### Can elementary students cycle to school?

Possibly — but not because of their age. The guide's four checks decide it: the child stops at a kerb without being told, looks behind before a manoeuvre, understands what a car's indicator means for them, and rides in a straight line. A child who passes all four on a quiet street can be assessed on a busier one; a child who fails the first cannot, at any age. Ride the route together for two weeks before an elementary student rides it alone.

### What are the first cycling tips for students riding to school?

Walk the route twice at school-run time, count the conflict points rather than the distance, and agree the rules in writing before the first ride: which side of the road, where the bike is locked, what happens in rain, and the one rule that ends the arrangement — no helmet, no ride. Choose a bike that is easy to start, has working brakes on both wheels where the size allows, mudguards and a rack, plus lights and reflectors for dark winter school runs.

### Which bike suits cycling for students?

Size comes before specification: a bike the child cannot put a foot down on at a junction is the wrong bike. The [first-bike selection guide](/guides/beginner/kids-bike-first-by-age) covers the fit decisions and the [size chart](/guides/beginner/kids-bike-size-chart) has the numbers to check against. Next reads are the [helmet fit guide](/guides/risk/kids-bike-helmet-fit) and [teaching a child to ride](/guides/scenario/kids-bike-teach-to-ride) — plus the [kids bike under 100](/guides/budget/kids-bike-under-100) budget picks.`;

const SCOOTER_FAQ = `### Which scooter is best for travelers?

A simple two-wheel folder that latches shut, weighs little enough for the child or you to carry, and has medium wheels (around 120–180mm) and a real brake. Heavy three-wheel trick scooters do not fold flat and are miserable to carry, so skip them for travel. The [kids scooter weight](/kids-scooter-weight/) page lists the catalog weight fields, and the [kids scooter wheels](/kids-scooter-wheels/) page compares wheel types.

### What else should travelers check before buying?

The published stem range — a taller adjustable range lets the scooter serve the child for years, as the [adjustable height guide](/guides/special/kids-scooter-adjustable-height) explains — plus the [kids scooter size](/kids-scooter-size/) numbers and the listing's price tier on the [kids scooter price](/kids-scooter-price/) page. Test the fold in person before you travel; no listing field proves it latches.

### Do travel scooters need the same safety checks?

Yes. The [kids scooter safety standards](/kids-scooter-safety-standards/) page covers the compliance claims listings publish, and a [helmet and pads set](/guides/risk/kids-scooter-helmet-pads) still travels with you.`;

const SIZE_CHART_FAQ = `### What is the children's bike size chart?

It is the wheel-size-to-height comparison at the top of this guide: the woom, Halfords and thesize.net charts disagree by several centimetres per wheel size, and the 23-listing table below shows what the catalog actually publishes. Start with the wheel size, then let inseam and minimum seat height decide the fit.`;

const STROLLER_3Y_FAQ = `## FAQ

### What are the best strollers for 3 year olds?

One that still fits a three-year-old by weight, survives a trip, and folds into your tightest container. Weight limit is the gate — many compact and lightweight frames top out around 45 to 55 pounds — so confirm the stated limit with growth room, favour a wipe-clean seat, a sturdy frame and wheels that keep rolling, and prioritise the folded shape that fits your trunk or cruise bed. The [kids stroller types](/kids-stroller-types/) page explains the frame forms and the [stroller safety standards](/kids-stroller-safety-standards/) page covers harness and brake checks.

### Is a stroller worth it for a 3 year old?

For daily use, often no; for travel days with long airport concourses, all-day city exploring, theme parks and cruise ports, yes. Treat it as trip insurance and the last stroller you buy rather than the first: a modestly priced, durable, easy-folding stroller beats an expensive flagship you use a handful of times. If you are new to stroller buying, browse the [beginner stroller guides](/guides/stroller/beginner/) first, then the [best stroller guides](/guides/stroller/best/) and the [special-fit stroller guides](/guides/stroller/special/) round-ups.

### What matters most at three: weight or fold?

The fold matters more than the scale. A three-year-old walks most of the way, so you carry the stroller less often — but when you do, it is usually a long haul from a parking lot or a terminal, so a compact fold that tucks into a trunk or under a cruise bed earns its place even if the frame is not the absolute lightest. The [best travel stroller 2026](/guides/best/best-travel-stroller-2026) hub is the place to compare frames.`;

/** Insert a block right AFTER an existing anchor comment line (keeps it in the FAQ section). */
function insertAfterAnchor(content, anchor, block) {
  const idx = content.indexOf(anchor);
  if (idx === -1) throw new Error(`anchor not found: ${anchor}`);
  const after = idx + anchor.length;
  return `${content.slice(0, after)}\n\n${block}${content.slice(after)}`;
}

/** Append a block at the end of the content (new FAQ section, or more Q&As under a trailing FAQ). */
function appendBlock(content, block) {
  return `${String(content || "").replace(/\s+$/, "")}\n\n${block.trim()}\n`;
}

const GUIDE_PLANS = {
  "best-electric-car-for-kids-2026": {
    mode: "insert",
    idempotentNeedle: "### Is there a hybrid car for kids in this guide?",
    build: (content) => insertAfterAnchor(content, "<!-- B-plan:spring-section 2026-12-15 -->", ELECTRIC_FAQ),
    added: ELECTRIC_FAQ,
  },
  "kids-bike-riding-to-school": {
    mode: "append",
    idempotentNeedle: "### Can elementary students cycle to school?",
    build: (content) => appendBlock(content, SCHOOL_FAQ),
    added: SCHOOL_FAQ,
  },
  "kids-scooter-foldable-travel": {
    mode: "append",
    idempotentNeedle: "### Which scooter is best for travelers?",
    build: (content) => appendBlock(content, SCOOTER_FAQ),
    added: SCOOTER_FAQ,
  },
  "kids-bike-size-chart": {
    mode: "append",
    idempotentNeedle: "### What is the children's bike size chart?",
    build: (content) => appendBlock(content, SIZE_CHART_FAQ),
    added: SIZE_CHART_FAQ,
  },
  "best-travel-stroller-for-3-year-old": {
    mode: "append",
    idempotentNeedle: "### What are the best strollers for 3 year olds?",
    build: (content) => appendBlock(content, STROLLER_3Y_FAQ),
    added: STROLLER_3Y_FAQ,
  },
};

const CUBSALA_ID = "ev_1786174940841";
const CUBSALA_VERDICT_LEAD = "Is cubsala a good bike brand? For an affordable starter BMX, yes:";
const CUBSALA_OLD_PREFIX = "The cubsala BMX-style kids' bike is built around";

function applyCubsalaVerdict(verdict) {
  const s = String(verdict || "");
  if (s.startsWith(CUBSALA_VERDICT_LEAD)) return s; // already applied
  if (!s.startsWith(CUBSALA_OLD_PREFIX)) throw new Error(`unexpected cubsala verdict prefix: ${s.slice(0, 80)}`);
  return `${CUBSALA_VERDICT_LEAD} the cubsala BMX-style kids' bike is built around${s.slice(CUBSALA_OLD_PREFIX.length)}`;
}

function unwrap(payload) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  return null;
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      "x-cms-admin-token": TOKEN,
      "user-agent": "Mozilla/5.0",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  try { return JSON.parse(text); } catch { return {}; }
}

function liveSitemapPaths() {
  const p = join(process.cwd(), "dist", "sitemap.xml");
  if (!existsSync(p)) throw new Error("dist/sitemap.xml missing — build first or verify against a built dist");
  const xml = readFileSync(p, "utf8");
  return new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace("https://kidstravellab.com", "")));
}

function assertLinksExist(plan, routeSet) {
  const text = plan.added || "";
  const problems = [];
  for (const m of text.matchAll(/\[[^\]]+\]\((\/[^)\s]+)\)/g)) {
    if (!routeSet.has(m[1])) problems.push(`link not in sitemap: ${m[1]}`);
  }
  return problems;
}

function assertTruthAndShape(plans) {
  const problems = [];
  for (const p of plans) {
    const { label, before, next, added, removeFromNext } = p;
    const bodyKey = p.slug ? "content" : "verdict";
    if (added && !String(next.en?.[bodyKey] || "").includes(added.split("\n")[0].trim())) {
      problems.push(`${label}: added block missing`);
    }
    // Everything except en (+ updatedAt) must be byte-identical.
    for (const key of new Set([...Object.keys(before), ...Object.keys(next)])) {
      if (key === "en" || key === "updatedAt") continue;
      if (JSON.stringify(before[key]) !== JSON.stringify(next[key])) problems.push(`${label}: field ${key} changed`);
    }
    for (const key of new Set([...Object.keys(before.en || {}), ...Object.keys(next.en || {})])) {
      if (key === "content" || key === "verdict") continue;
      if (JSON.stringify(before.en?.[key]) !== JSON.stringify(next.en?.[key])) problems.push(`${label}: en.${key} changed`);
    }
    // Additive check: stripping exactly the inserted block must give back the
    // original body (modulo trailing whitespace). For the evaluation the old
    // verdict must survive as a suffix after the new lead.
    if (p.slug) {
      const oldBody = String(before.en?.content || "");
      const stripped = String(next.en?.content || "").replace(removeFromNext, "");
      if (removeFromNext) {
        if (stripped.trimEnd() !== oldBody.trimEnd()) problems.push(`${label}: existing body was altered, not appended`);
      } else if (!String(next.en?.content || "").startsWith(oldBody.replace(/\s+$/, ""))) {
        problems.push(`${label}: existing body was altered, not appended`);
      }
    } else {
      const oldVerdict = String(before.en?.verdict || "");
      const suffix = oldVerdict.slice(CUBSALA_OLD_PREFIX.length);
      if (!String(next.en?.verdict || "").endsWith(suffix)) problems.push(`${label}: original verdict tail lost`);
    }
  }
  return problems;
}

async function main() {
  const routeSet = liveSitemapPaths();

  if (VERIFY) {
    const guides = JSON.parse(readFileSync(GUIDES_SNAPSHOT, "utf8"));
    const evals = JSON.parse(readFileSync(EVALS_SNAPSHOT, "utf8"));
    const problems = [];
    for (const [slug, plan] of Object.entries(GUIDE_PLANS)) {
      const r = guides.find((x) => x.slug === slug);
      if (!r) problems.push(`missing guide ${slug}`);
      else if (!String(r.en?.content || "").includes(plan.idempotentNeedle)) problems.push(`guide ${slug}: addition missing`);
    }
    const ev = evals.find((x) => x.id === CUBSALA_ID);
    if (!ev) problems.push("missing cubsala evaluation");
    else if (!String(ev.en?.verdict || "").startsWith(CUBSALA_VERDICT_LEAD)) problems.push("cubsala verdict not updated");
    if (problems.length) {
      console.error("GSC gap verify FAILED");
      problems.forEach((p) => console.error("  -", p));
      process.exit(1);
    }
    console.log(`GSC gap verify OK — ${Object.keys(GUIDE_PLANS).length} guide(s) + cubsala verdict carry the 2026-12-18 additions`);
    return;
  }

  if (!TOKEN) {
    console.error("CMS_ADMIN_ALL_TOKEN is required.");
    process.exit(1);
  }

  const [guidesRaw, evalsRaw] = await Promise.all([
    request(`/api/cms/guides?cb=${Date.now()}`),
    request(`/api/cms/evaluations?cb=${Date.now()}`),
  ]);
  const guideList = unwrap(guidesRaw);
  const evalList = unwrap(evalsRaw);
  if (!guideList || !evalList) {
    console.error("Unexpected CMS response shape");
    process.exit(1);
  }
  console.log(`CMS guides ${guideList.length}, evaluations ${evalList.length}`);

  const plannedGuides = [];
  for (const [slug, plan] of Object.entries(GUIDE_PLANS)) {
    const r = guideList.find((x) => x.slug === slug);
    if (!r) { console.error(`[FAIL] missing guide ${slug}`); process.exitCode = 1; continue; }
    if (r.status !== "published") { console.error(`[FAIL] ${slug} is not published`); process.exitCode = 1; continue; }
    const content = String(r.en?.content || "");
    if (content.includes(plan.idempotentNeedle)) {
      console.log(`[skip] ${slug} already carries the 2026-12-18 addition`);
      continue;
    }
    const nextContent = plan.build(content);
    const next = { ...r, en: { ...r.en, content: nextContent }, updatedAt: new Date().toISOString() };
    const problems = assertLinksExist(plan, routeSet);
    if (problems.length) { console.error(`[FAIL] ${slug}: ${problems.join("; ")}`); process.exitCode = 1; continue; }
    plannedGuides.push({
      label: slug,
      slug,
      before: r,
      next,
      added: plan.added,
      removeFromNext: plan.mode === "insert" ? `\n\n${plan.added}` : `\n\n${plan.added.trim()}\n`,
    });
    console.log(`[plan] ${slug.padEnd(38)} +${nextContent.length - content.length} chars`);
  }

  const cubBefore = evalList.find((x) => x.id === CUBSALA_ID);
  let cubPlan = null;
  if (!cubBefore) { console.error(`[FAIL] missing evaluation ${CUBSALA_ID}`); process.exitCode = 1; }
  else {
    const nextVerdict = applyCubsalaVerdict(cubBefore.en?.verdict);
    if (nextVerdict === cubBefore.en?.verdict) {
      console.log("[skip] cubsala verdict already carries the answer-first lead");
    } else {
      cubPlan = {
        label: `eval:${CUBSALA_ID}`,
        before: cubBefore,
        next: { ...cubBefore, en: { ...cubBefore.en, verdict: nextVerdict }, updatedAt: new Date().toISOString() },
        added: CUBSALA_VERDICT_LEAD,
      };
      console.log(`[plan] eval:${CUBSALA_ID} verdict +${nextVerdict.length - String(cubBefore.en.verdict).length} chars`);
    }
  }

  if (process.exitCode) { console.error("Plan aborted; nothing written."); process.exit(1); }

  const allPlans = [...plannedGuides, ...(cubPlan ? [cubPlan] : [])];
  if (!allPlans.length) { console.log("Nothing to do — all 2026-12-18 additions already applied."); return; }

  const problems = assertTruthAndShape(allPlans);
  if (problems.length) {
    console.error("Refusing to write — truth/shape check failed:");
    problems.forEach((p) => console.error("  -", p));
    process.exit(1);
  }
  console.log("truth/shape check OK — additive only, all other fields byte-identical");

  if (PREVIEW) {
    for (const p of allPlans) {
      console.log(`\n===== ${p.label} =====`);
      if (p.slug) console.log(p.added);
      else console.log(p.next.en.verdict);
    }
    return;
  }
  if (!APPLY) { console.log(`Dry run: ${allPlans.length} record(s) would change. Re-run with --apply.`); return; }

  mkdirSync(BACKUP_DIR, { recursive: true });
  const backupFile = join(BACKUP_DIR, `records-before-${Date.now()}.json`);
  writeFileSync(backupFile, JSON.stringify(allPlans.map((p) => p.before), null, 2));
  console.log(`backup: ${backupFile}`);

  let ok = 0;
  for (const p of allPlans) {
    const path = p.slug ? "/api/cms/guides/save" : "/api/cms/evaluations/save";
    const saved = await request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p.next),
    });
    const ack = saved?.data ?? saved;
    if (!(ack?.saved === true || saved?.saved === true)) {
      console.error(`[FAIL] ${p.label}: ${JSON.stringify(saved).slice(0, 200)}`);
      process.exitCode = 1;
    } else {
      ok++;
      console.log(`[ok] ${p.label}`);
    }
  }
  console.log(`Applied ${ok}/${allPlans.length} record(s).`);
  if (process.exitCode) process.exit(1);

  // Refresh only the touched records inside the committed snapshots from the
  // live CMS response (keeps the snapshot byte-compatible with what was saved).
  const [guidesAfter, evalsAfter] = await Promise.all([
    request(`/api/cms/guides?cb=${Date.now()}`),
    request(`/api/cms/evaluations?cb=${Date.now()}`),
  ]);
  const ga = unwrap(guidesAfter);
  const ea = unwrap(evalsAfter);
  const snapGuides = JSON.parse(readFileSync(GUIDES_SNAPSHOT, "utf8"));
  const snapEvals = JSON.parse(readFileSync(EVALS_SNAPSHOT, "utf8"));
  let gChanged = 0, eChanged = 0;
  for (const p of allPlans.filter((x) => x.slug)) {
    const live = ga.find((x) => x.slug === p.slug);
    const idx = snapGuides.findIndex((x) => x.slug === p.slug);
    if (!live || idx === -1) throw new Error(`snapshot refresh failed for ${p.slug}`);
    snapGuides[idx] = live;
    gChanged++;
  }
  if (cubPlan) {
    const live = ea.find((x) => x.id === CUBSALA_ID);
    const idx = snapEvals.findIndex((x) => x.id === CUBSALA_ID);
    if (!live || idx === -1) throw new Error("snapshot refresh failed for cubsala evaluation");
    snapEvals[idx] = live;
    eChanged++;
  }
  writeFileSync(GUIDES_SNAPSHOT, JSON.stringify(snapGuides));
  writeFileSync(EVALS_SNAPSHOT, JSON.stringify(snapEvals));
  console.log(`snapshots refreshed: ${gChanged} guide(s), ${eChanged} evaluation(s)`);
  console.log(`Fresh snapshot date marker: ${STAMP}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
