/**
 * A-plan batch 3: answer-first lead + sourced table + FAQ for the next four
 * page-two edge-word guides in the ONLINE CMS (truth source for prerender).
 *
 * Targets (GSC Search Analytics, 2026-11-12..2026-12-07, sc-domain:kidstravellab.com):
 *   guides/best/kids-bike-best-16-inch        "best 16 inch bike"        0 / 12  pos 12.1
 *   guides/budget/kids-scooter-under-50       "best budget scooter under 50" / "best cheap scooter under 50" / "kids scooters under $50"
 *   guides/best/kids-scooter-foldable-travel  "best scooter for travelers" 0 / 10  pos 9.8
 *   guides/maintenance/stroller-how-to-clean  "how to clean stroller"    0 / 9   pos 20.4
 *
 * TRUTH CONTRACT (same as batch 1/2):
 * - Every catalog value is copied verbatim from the live /api/cms/products
 *   response on the run date. Missing values are written "not published".
 * - Tables carry a dated snapshot note: listing data, not an independent test;
 *   the catalog weight field may include packaging.
 * - FAQ answers restate facts already present in the article body. No external
 *   search-volume figure, no invented measurement, no generated images.
 * - Internal links are checked against the live sitemap routes observed on
 *   2026-12-15 before a link can be emitted.
 *
 * SHAPE CONTRACT:
 * - Only en.content and updatedAt change; every other field is copied through
 *   byte-for-byte. The original body remains verbatim at the head.
 * - `## FAQ` uses `### Question?`, which extractArticleFaq() reads, so a
 *   FAQPage node is emitted from the visible body.
 * - Idempotent: an article already carrying the marker is skipped.
 *
 * Usage: node scripts/upgrade-guide-batch3.mjs [--apply|--verify]
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
const VERIFY = process.argv.includes("--verify");
const PREVIEW = process.argv.includes("--preview");
const REPAIR = process.argv.includes("--repair");
const SNAPSHOT_DATE = "2026-12-15";
const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();
const SNAPSHOT = "scripts/cms-snapshots/guides.json";
const BACKUP = join(process.cwd(), ".workbuddy", "tmp", "edge-word-upgrades-batch3");

const MARK = "<!-- A-plan-batch3:answer-first+table+faq 2026-12-15 -->";

/** Routes verified present in the live sitemap on 2026-12-15. */
const LIVE_ROUTES = new Set([
  "/guides/special/kids-bike-coaster-vs-hand-brake",
  "/guides/beginner/kids-bike-size-chart",
  "/guides/risk/kids-bike-helmet-fit",
  "/guides/budget/kids-bike-under-100",
  "/guides/best/kids-bike-best-16-inch",
  "/guides/maintenance/kids-scooter-fix-wobbly-wheel",
  "/guides/special/kids-scooter-adjustable-height",
  "/guides/best/kids-scooter-best-4-year",
  "/guides/risk/kids-scooter-helmet-pads",
  "/guides/scenario/kids-scooter-best-6-8-school",
  "/guides/budget/kids-scooter-under-50",
  "/guides/best/kids-scooter-foldable-travel",
  "/guides/risk/stroller-safety-tips",
  "/guides/maintenance/stroller-how-to-clean",
]);
function link(href) {
  if (!LIVE_ROUTES.has(href)) throw new Error(`link target not in verified live routes: ${href}`);
  return href;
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

const money = (n) => (Number(n) > 0 ? `$${Number(n).toFixed(2)}` : "not published");
// Do NOT assert a unit: the catalog's weight column mixes Pounds and
// Kilograms in Product_Display_Fields.itemWeight, and several scooter rows
// publish the weight limit in that field. Raw value + explicit caveat only.
const weight = (n) => (Number(n) > 0 ? `${Number(n)} (raw field)` : "not published");
function display(p, key) {
  const v = p?.Product_Display_Fields?.[key];
  const raw = v && typeof v === "object" ? v.value : v;
  const s = String(raw ?? "").trim();
  return s && s.toLowerCase() !== "none" ? s : "not published";
}
const shortName = (p) => String(p.name || "").split(",")[0].slice(0, 46);

function pickById(products, id, expect) {
  const p = products.find((x) => x.id === id && x.status === "published");
  if (!p) throw new Error(`published catalog row not found: ${id}`);
  if (expect && !expect.test(p.name || "")) throw new Error(`catalog row does not match expected pattern ${expect}: ${id}`);
  return p;
}
function pickByName(products, needle, category) {
  const hits = products
    .filter((p) => p.status === "published" && p.category === category && String(p.name || "").includes(needle))
    .sort((a, b) => (a.price || 0) - (b.price || 0));
  if (!hits.length) throw new Error(`published catalog row not found: ${needle}`);
  return hits[0];
}

/** A table is only as honest as its note; every table below carries one. */
function table(caption, note, headers, rows) {
  const cell = (v) => String(v).replace(/\s*\|\s*/g, " — ").replace(/\r?\n/g, " ").trim();
  return [
    `## ${caption}`,
    "",
    `Catalog field snapshot ${SNAPSHOT_DATE} — listing data, not an independent test. ${note} The weight column is the raw catalog value: the source mixes Pounds and Kilograms and some rows duplicate the weight-limit field, so no unit is asserted here. Verify it on the listing before treating it as the product's own weight.`,
    "",
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
  ].join("\n");
}

const UPGRADES = {
  "kids-bike-best-16-inch": {
    lead: "A 16 inch bike fits when its seat-height range meets the child's inseam — the wheel label is not a fit measurement. For a first pedal bike the practical filters are a weight around 15–20 lb, a brake the child can use, and a chain guard. The table below shows what live listings actually publish, including multi-size listings whose single wheel-size field must be checked against the 16 inch option.",
    table: (products) => {
      const ids = [
        ["kids_bikes-b083bkd8k2", "JOYSTAR Kids Bike for Ages 2-12"],
        ["kids_bikes-b085y6pv6r", "JOYSTAR Pluto"],
        ["kids_bikes-b0c2h8sfbq", "JOYSTAR Angel"],
        ["kids_bikes-b08q7tmrwr", "JOYSTAR Little Daisy"],
        ["kids_bikes-b0bcdbwmxm", "Glerc Maggie"],
        ["kids_bikes-b0c772bkg2", "cubsala"],
      ];
      const rows = ids.map(([id]) => pickById(products, id, /(inch|16)/i))
        .map((p) => [shortName(p), money(p.price), weight(p.weight), display(p, "brakeSystem"), display(p, "wheelSize")]);
      return table(
        "16 inch bikes in the live catalog, as listed",
        "Several rows are multi-size listings: their wheel-size field records one published variant, so confirm the 16 inch option on the listing. A brake field listing two systems means the listing publishes both.",
        ["Listed model", "Catalog price", "Catalog weight field", "Catalog brake field", "Catalog wheel-size field"],
        rows,
      );
    },
    faq: [
      ["How much should a first 16 inch bike weigh?", "Around 15–20 lb is the working range in this guide; anything over about 25 lb is worth passing on for a first rider, because a bike that weighs as much as the child is one they cannot control or pick up. The table quotes the raw catalog weight field without asserting a unit, because the source mixes Pounds and Kilograms; check the listing before treating it as the bike's own weight."],
      ["Is a coaster brake or a hand brake better on a 16 inch bike?", "A coaster brake needs no hand strength but locks the pedals. A hand brake teaches the habit the child will keep, but only with a reach-adjustable lever. A bike with both gives the child time to learn the hand brake while the coaster backs them up — the [coaster vs hand brake guide](/guides/special/kids-bike-coaster-vs-hand-brake) explains the trade."],
      ["Does a 16 inch label mean the bike fits?", "No. Check the seat-height range, not just the wheel number. A low minimum lets a small four-year-old start and a high maximum lets a six-year-old keep riding; a bike whose minimum seat is above the child's inseam is the wrong bike regardless of the wheel. Match it on the [size chart](/guides/beginner/kids-bike-size-chart) before choosing."],
      ["What should a 16 inch bike include?", "A chain guard, wider tires that roll over cracks and curbs, and a tool-free seat clamp for frequent adjustments. A [helmet](/guides/risk/kids-bike-helmet-fit) is still required, and the bike should fit before you add one."],
    ],
    perQuestionLinks: {
      1: [["[coaster vs hand brake guide](/guides/special/kids-bike-coaster-vs-hand-brake)", "/guides/special/kids-bike-coaster-vs-hand-brake"]],
      2: [["[size chart](/guides/beginner/kids-bike-size-chart)", "/guides/beginner/kids-bike-size-chart"]],
      3: [["[helmet](/guides/risk/kids-bike-helmet-fit)", "/guides/risk/kids-bike-helmet-fit"]],
    },
  },

  "kids-scooter-under-50": {
    lead: "A scooter under $50 is worth buying when it still has a rear foot brake that bites, a fold that latches or a solid deck, wheels that spin straight, and an adjustable stem. Everything else at this price is a trade-off; those four are not. The table below lists what the live catalog actually publishes under $50.",
    table: (products) => {
      const needles = ["Green Mini 3 Wheel Scooter", "Jetson Jupiter", "Razor A Kick Scooter", "Gotrax KS1", "Hurtle 3-Wheeled"];
      const rows = needles.map((n) => pickByName(products, n, "scooter"))
        .filter((p) => (p.price || 0) < 50)
        .map((p) => [shortName(p), money(p.price), weight(p.weight), display(p, "brakeSystem"), display(p, "foldability")]);
      if (rows.length < 4) throw new Error(`expected at least four published sub-$50 rows, got ${rows.length}`);
      return table(
        "Sub-$50 scooters in the live catalog",
        "The fold column quotes the listing's own foldability field. 'not published' means the listing gave no fold value; it is not proof that the scooter cannot fold.",
        ["Listed model", "Catalog price", "Catalog weight field", "Catalog brake field", "Catalog fold field"],
        rows,
      );
    },
    faq: [
      ["Can a scooter under $50 be safe?", "Yes, if the basics are present on the scooter itself: a rear foot brake that bites, a secure fold or a solid fixed deck, wheels that spin without wobbling, and an adjustable stem so it fits now and later. No brake means no deal at any price."],
      ["What do cheap scooters cut to reach the price?", "Budget models use heavier steel and simpler clamps. Neither is unsafe on its own, but a heavy scooter is one the child will not carry and will abandon, so favor the lightest option in your size window."],
      ["Does a blank fold field mean the scooter does not fold?", "No. The table's fold column quotes the listing's foldability field; 'not published' means the listing gave no value, not that a fold is impossible. Check the listing or the scooter itself before relying on it."],
      ["What else is required at this price?", "A [helmet and pad set](/guides/risk/kids-scooter-helmet-pads) is required at every price, and a scooter that fits matters more than the sticker. If a wheel develops a wobble later, the [wobbly wheel fix](/guides/maintenance/kids-scooter-fix-wobbly-wheel) covers what to do."],
    ],
    perQuestionLinks: {
      3: [
        ["[helmet and pad set](/guides/risk/kids-scooter-helmet-pads)", "/guides/risk/kids-scooter-helmet-pads"],
        ["[wobbly wheel fix](/guides/maintenance/kids-scooter-fix-wobbly-wheel)", "/guides/maintenance/kids-scooter-fix-wobbly-wheel"],
      ],
    },
  },

  "kids-scooter-foldable-travel": {
    lead: "A travel scooter is decided by what happens off the scooter: a fold that latches shut, a weight one person can carry, and wheels that survive airport floors and car trunks. A simple two-wheel folder beats a heavy three-wheel trick scooter for this job. The table below quotes the fold and wheel fields that live listings publish.",
    table: (products) => {
      const needles = ["Razor A Kick Scooter", "Jetson Jupiter", "Hurtle 3-Wheeled", "Besrey Kick Scooter"];
      const rows = needles.map((n) => pickByName(products, n, "scooter"))
        .map((p) => [shortName(p), money(p.price), weight(p.weight), display(p, "wheelSize"), display(p, "foldability")]);
      return table(
        "Fold-claiming scooters in the live catalog",
        "The fold column is the listing's own foldability text, not a latch test by us; test the folded state before you travel. Wheel-size fields mix inches and millimeters exactly as published.",
        ["Listed model", "Catalog price", "Catalog weight field", "Catalog wheel-size field", "Catalog fold field"],
        rows,
      );
    },
    faq: [
      ["What makes a scooter travel-ready?", "Three checks: the folded state latches closed and stays rather than relying on friction, the weight is carryable, and the wheels survive being dragged through airports and car trunks. Test the fold before you travel."],
      ["How light should a travel scooter be?", "Aim for the lightest two-wheel model that still has a usable stem range and a real brake. If the child cannot lift it, it becomes the adult's bag — the [school-run guide](/guides/scenario/kids-scooter-best-6-8-school) values the same property."],
      ["What wheel size travels best?", "Medium wheels, around 120–180mm, survive airport floors better than tiny ones, and a deck that does not flex under a bag weighs less on the structure. The catalog fields in the table mix inches and millimeters, so compare the published value rather than assuming a unit."],
      ["Should a travel scooter have an adjustable stem?", "Yes. A taller range lets the scooter serve the child for longer, which the [adjustable height guide](/guides/special/kids-scooter-adjustable-height) explains; and a [helmet](/guides/risk/kids-scooter-helmet-pads) still travels with you."],
    ],
    perQuestionLinks: {
      1: [["[school-run guide](/guides/scenario/kids-scooter-best-6-8-school)", "/guides/scenario/kids-scooter-best-6-8-school"]],
      3: [
        ["[adjustable height guide](/guides/special/kids-scooter-adjustable-height)", "/guides/special/kids-scooter-adjustable-height"],
        ["[helmet](/guides/risk/kids-scooter-helmet-pads)", "/guides/risk/kids-scooter-helmet-pads"],
      ],
    },
  },

  "stroller-how-to-clean": {
    lead: "Mild soap, warm water and a soft brush are enough for almost every stroller surface; the two rules that prevent damage are to air dry fabric instead of tumble drying it, and to keep the fold joints and wheel hubs clear of grit. This answer-first summary matches the cleaning routine below.",
    table: null, // an instructional article: no catalog table would be truthful here
    faq: [
      ["What should I clean a stroller with?", "Mild soap and warm water — dish soap cut with water is enough for fabric and frame. Use a soft brush for mesh and seams, and a toothbrush for wheel hubs and fold joints. Avoid bleach and harsh solvents; they weaken fabric and strip plastic."],
      ["Can I machine wash the stroller seat cover?", "Remove the cover if it unzips, then hand wash or use a gentle machine cycle and air dry it. Never tumble dry, which shrinks and cracks the padding. If the cover cannot be removed, wipe it with a damp cloth and a little soap, then dry it with a towel."],
      ["How do I clean the harness and wheels?", "The five-point harness gets milky from spills: wipe it, do not soak it, and let it dry before the next walk. For wheels, pull out hair and grit, spin each wheel and clear the hub, then use a drop of light oil on a dry axle — do not over-oil, which gathers grit."],
      ["How should a stroller be stored between seasons?", "Clean and dry it fully before folding away; a damp fold grows mold in weeks. Store it upright in a dry place, and check the brakes and fold lock when you bring it out again — the [stroller safety guide](/guides/risk/stroller-safety-tips) covers those checks before the first walk."],
    ],
    perQuestionLinks: {
      3: [["[stroller safety guide](/guides/risk/stroller-safety-tips)", "/guides/risk/stroller-safety-tips"]],
    },
  },
};

/**
 * The FAQ visibility guard renders tags as spaces, so a markdown link that
 * ends an answer produces "size chart ." in visible text but "size chart." in
 * the schema answer. Repairs move the same verified links mid-sentence; no
 * claim changes. Re-running is a no-op once the new strings are in place.
 */
const REPAIRS = {
  "kids-bike-best-16-inch": [
    // First repair pass replaced the FIRST occurrence, which belongs to the
    // original body. Restore that copy verbatim, then scope the real fix to
    // the appended FAQ section.
    { scope: "body", from: "Match it on the [size chart](/guides/beginner/kids-bike-size-chart) before choosing.", to: "Match it on the [size chart](/guides/beginner/kids-bike-size-chart)." },
    { scope: "faq", from: "Match it on the [size chart](/guides/beginner/kids-bike-size-chart).", to: "Match it on the [size chart](/guides/beginner/kids-bike-size-chart) before choosing." },
  ],
  "stroller-how-to-clean": [
    { scope: "faq", from: "the [stroller safety guide](/guides/risk/stroller-safety-tips) covers those checks.", to: "the [stroller safety guide](/guides/risk/stroller-safety-tips) covers those checks before the first walk." },
  ],
};

function buildAdditions(slug, products) {
  const spec = UPGRADES[slug];
  const out = [MARK, "", spec.lead];
  if (spec.table) out.push("", spec.table(products));
  out.push("", "## FAQ", "");
  spec.faq.forEach(([q, a], i) => {
    const answer = a;
    // The phrases already contain verified markdown links; link() here only
    // re-checks the href against the live sitemap set, it does not rewrite text.
    for (const [phrase, href] of spec.perQuestionLinks?.[i] || []) {
      if (!answer.includes(phrase)) throw new Error(`${slug}: perQuestionLinks phrase missing: ${phrase}`);
      link(href);
    }
    out.push(`### ${q}`, "", answer, "");
  });
  return out.join("\n").trim();
}

function combine(body, additions) {
  return `${String(body || "").replace(/\s+$/, "")}\n\n${additions}\n`;
}

function assertTruth(planned) {
  const problems = [];
  for (const { slug, before, next } of planned) {
    if (!next.en.content.includes(MARK)) problems.push(`${slug}: marker missing`);
    if (!/## FAQ\s*$/m.test(next.en.content)) problems.push(`${slug}: no FAQ heading`);
    const qa = (next.en.content.split("## FAQ").pop() || "").match(/^### .+\?$/gm) || [];
    if (qa.length < 3) problems.push(`${slug}: ${qa.length} FAQ questions (<3)`);
    if (!next.en.content.startsWith(String(before.en.content || "").replace(/\s+$/, ""))) {
      problems.push(`${slug}: original body was altered, not appended`);
    }
    for (const key of Object.keys(next)) {
      if (key === "en" || key === "updatedAt") continue;
      if (JSON.stringify(next[key]) !== JSON.stringify(before[key])) problems.push(`${slug}: non-body field ${key} changed`);
    }
    for (const key of Object.keys(next.en)) {
      if (key === "content") continue;
      if (JSON.stringify(next.en[key]) !== JSON.stringify(before.en[key])) problems.push(`${slug}: en.${key} changed`);
    }
  }
  return problems;
}

async function main() {
  if (VERIFY) {
    const records = unwrap(JSON.parse(readFileSync(SNAPSHOT, "utf8"))) || [];
    const problems = [];
    for (const slug of Object.keys(UPGRADES)) {
      const r = records.find((x) => x.slug === slug);
      if (!r) { problems.push(`missing ${slug}`); continue; }
      if (!r.en?.content?.includes(MARK)) problems.push(`${slug}: not applied`);
    }
    if (problems.length) {
      console.error("check:guidebatch3 FAILED");
      problems.forEach((p) => console.error("  -", p));
      process.exit(1);
    }
    console.log(`check:guidebatch3 OK — ${Object.keys(UPGRADES).length} articles carry answer-first + table/FAQ`);
    return;
  }

  if (!TOKEN) { console.error("CMS_ADMIN_ALL_TOKEN is required."); process.exit(1); }

  if (REPAIR) {
    const guideList = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`));
    if (!guideList) throw new Error("Unexpected CMS guides response shape");
    const planned = [];
    for (const [slug, swaps] of Object.entries(REPAIRS)) {
      const before = guideList.find((x) => x.slug === slug);
      if (!before) throw new Error(`missing guide ${slug}`);
      let content = String(before.en?.content || "");
      if (!content.includes(MARK)) throw new Error(`${slug}: batch-3 marker missing, repair target not applied`);
      let changed = 0;
      for (const swap of swaps) {
        const parts = content.split("## FAQ");
        if (parts.length !== 2) throw new Error(`${slug}: expected exactly one FAQ heading`);
        const target = swap.scope === "faq" ? parts[1] : parts[0];
        if (target.includes(swap.to)) continue; // already repaired in this section
        if (!target.includes(swap.from)) throw new Error(`${slug}: ${swap.scope} repair source text not found`);
        const replaced = target.replace(swap.from, swap.to);
        content = swap.scope === "faq"
          ? `${parts[0]}## FAQ${replaced}`
          : `${replaced}## FAQ${parts[1]}`;
        changed += 1;
      }
      if (!changed) { console.log(`[skip] ${slug} already repaired`); continue; }
      const next = { ...before, en: { ...before.en, content }, updatedAt: new Date().toISOString() };
      for (const key of Object.keys(next)) {
        if (key === "en" || key === "updatedAt") continue;
        if (JSON.stringify(next[key]) !== JSON.stringify(before[key])) throw new Error(`${slug}: non-body field ${key} changed`);
      }
      planned.push({ slug, before, next });
    }
    if (!planned.length) return;
    mkdirSync(BACKUP, { recursive: true });
    const backupFile = join(BACKUP, `guides-before-repair-${Date.now()}.json`);
    writeFileSync(backupFile, JSON.stringify(planned.map((p) => p.before), null, 2));
    console.log(`backup: ${backupFile}`);
    for (const { slug, next } of planned) {
      const saved = await request("/api/cms/guides/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!saved?.data?.saved) throw new Error(`${slug}: save failed: ${JSON.stringify(saved).slice(0, 200)}`);
      console.log(`[repaired] ${slug}`);
    }
    return;
  }

  const [guides, products] = await Promise.all([
    request(`/api/cms/guides?cb=${Date.now()}`),
    request(`/api/cms/products?cb=${Date.now()}`),
  ]);
  const guideList = unwrap(guides);
  const productList = unwrap(products);
  if (!guideList || !productList) { console.error("Unexpected CMS response shape"); process.exit(1); }
  console.log(`CMS guides ${guideList.length}, products ${productList.length}`);

  const planned = [];
  for (const [slug] of Object.entries(UPGRADES)) {
    const r = guideList.find((x) => x.slug === slug);
    if (!r) { console.error(`[FAIL] missing guide ${slug}`); process.exitCode = 1; continue; }
    if (r.status !== "published") { console.error(`[FAIL] ${slug} is not published`); process.exitCode = 1; continue; }
    if (String(r.en?.content || "").includes(MARK)) { console.log(`[skip] ${slug} already upgraded`); continue; }
    const additions = buildAdditions(slug, productList);
    const next = { ...r, en: { ...r.en, content: combine(r.en?.content, additions) }, updatedAt: new Date().toISOString() };
    planned.push({ slug, before: r, next });
    console.log(`[plan] ${slug.padEnd(38)} +${next.en.content.length - String(r.en.content || "").length} chars`);
  }
  if (process.exitCode) { console.error("Plan aborted; nothing written."); process.exit(1); }
  if (!planned.length) { console.log("Nothing to do — all batch-3 targets already upgraded."); return; }

  const problems = assertTruth(planned);
  if (problems.length) {
    console.error("Refusing to write — truth/shape check failed:");
    problems.forEach((p) => console.error("  -", p));
    process.exit(1);
  }
  console.log("truth/shape check OK — additive only, all other fields byte-identical");

  if (PREVIEW) {
    for (const { slug, before, next } of planned) {
      console.log(`\n========== ${slug} ==========\n${next.en.content.slice(String(before.en.content || "").replace(/\s+$/, "").length)}`);
    }
    return;
  }

  if (!APPLY) { console.log(`Dry run: ${planned.length} article(s) would change. Re-run with --apply.`); return; }

  mkdirSync(BACKUP, { recursive: true });
  const backupFile = join(BACKUP, `guides-before-${Date.now()}.json`);
  writeFileSync(backupFile, JSON.stringify(planned.map((p) => p.before), null, 2));
  console.log(`backup: ${backupFile}`);

  let ok = 0;
  for (const { slug, next } of planned) {
    const saved = await request("/api/cms/guides/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!saved?.data?.saved) { console.error(`[FAIL] ${slug}: ${JSON.stringify(saved).slice(0, 200)}`); process.exitCode = 1; }
    else { ok++; console.log(`[ok] ${slug}`); }
  }
  console.log(`Applied ${ok}/${planned.length} article(s). Refresh scripts/cms-snapshots/guides.json before building.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
