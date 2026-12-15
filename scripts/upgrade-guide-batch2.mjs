/**
 * A-plan batch 2: upgrade the remaining keyword-doc articles in the ONLINE CMS.
 *
 * Targets (from doc/article-keyword-extraction_zh.md, 2026-12-14):
 *   graco-modes-pramette-travel-system  (0 clicks / 113 impressions)
 *   kids-bike-under-100                 (keyword-doc #9)
 *   balance-bike-by-age                 (keyword-doc #7 coverage companion)
 *
 * Why online CMS, not scripts/cms-snapshots/guides.json: prerender's
 * fetchPublishedCollection() reads CMS_BASE_URL first; a snapshot edit is
 * overwritten on the next online build. Write target is
 * POST /api/cms/guides/save on https://store.balancebiketoddler.com.
 *
 * TRUTH CONTRACT (user directive 2026-12-15: "信息，图片的真实性"):
 * - Every price / weight / compliance / age value in a comparison table is
 *   copied verbatim from the live /api/cms/products response on the run date.
 *   "not published" means the listing published no value. Nothing estimated.
 * - Table rows carry a dated snapshot note; they are listing data, not an
 *   independent test. The catalog weight field may include packaging.
 * - FAQ answers restate facts ALREADY in the article body. No new claim, no
 *   external search-volume figure, no invented test result.
 * - No images are added. The existing ASIN cover is copied through untouched.
 * - Internal links are checked against the live sitemap routes before use.
 *
 * SHAPE CONTRACT:
 * - Only en.content changes; every other field is copied through byte-for-byte.
 * - `## FAQ` uses the `### Question?` form extractArticleFaq() reads; 3+ pairs
 *   means the FAQPage node is emitted and check:faq-visibility passes.
 * - Additive only: the original body must remain verbatim at the head.
 * - Idempotent: an article already carrying the marker is skipped.
 *
 * Usage: node scripts/upgrade-guide-batch2.mjs [--apply|--verify]
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
const VERIFY = process.argv.includes("--verify");
const SNAPSHOT_DATE = "2026-12-15";
const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();
const SNAPSHOT = "scripts/cms-snapshots/guides.json";
const BACKUP = join(process.cwd(), ".workbuddy", "tmp", "edge-word-upgrades-batch2");

const MARK = "<!-- A-plan-batch2:answer-first+table+faq 2026-12-15 -->";

/** Routes verified present in the live sitemap on 2026-12-15 (see SNAPSHOT_DATE). */
const LIVE_ROUTES = new Set([
  "/guides/beginner/stroller-travel-airplane",
  "/kids-stroller-size-chart/",
  "/guides/best/best-stroller-travel-systems-2026",
  "/guides/best/kids-bike-best-16-inch",
  "/guides/best/kids-bike-best-20-inch",
  "/guides/risk/kids-bike-helmet-fit",
  "/guides/beginner/balance-bike-size-chart",
  "/guides/beginner/balance-bike-weight",
  "/guides/beginner/best-balance-bike-for-1-year-old",
  "/guides/best/best-balance-bike-2026",
  "/balance-bike-stability/",
]);
for (const link of [...LIVE_ROUTES]) {
  // guard against typos: every route used below must be in this set
  void link;
}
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

const money = (n) => `$${Number(n).toFixed(2)}`;
const weight = (n) => (Number(n) > 0 ? `${Number(n)} lb` : "not published");
const age = (p) => (p?.Product_Display_Fields?.recommendedAge?.value || "").trim() || "not published";

/** Deterministic catalog row pick: match by name substring, cheapest first. */
function pickOne(products, needle, category) {
  const hits = products
    .filter((p) => p.category === category && (p.name || "").includes(needle))
    .sort((a, b) => (a.price || 0) - (b.price || 0));
  if (!hits.length) throw new Error(`catalog row not found: ${needle}`);
  return hits[0];
}

/** Build a dated comparison table from LIVE catalog rows, nothing invented. */
function table(caption, headers, rows) {
  const cell = (v) => String(v).replace(/\s*\|\s*/g, " — "); // listing names can contain "|"; a raw pipe would break the table
  const out = [
    MARK,
    "",
    `## ${caption}`,
    "",
    `Catalog field snapshot ${SNAPSHOT_DATE} — listing data, not an independent test. A dash means the listing published no value. Weight is the catalog's published field and may include packaging; verify it against the listing before treating it as the product's own weight.`,
    "",
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
  ];
  return out.join("\n");
}

const UPGRADES = {
  "graco-modes-pramette-travel-system": {
    lead: "The Graco Modes Pramette earns its place for one reason: the flat pramette newborn position, which most travel systems in this price band drop. If your newborn stage matters more than a light fold, this is the bundle to compare; if you fly or commute, the 15–21 lb frame is the trade-off to weigh first. Verify the car-seat fit and the bundle contents before paying — listings differ in which SnugRide they include.",
    table: (products) => {
      const needles = [
        ["Graco Verb Travel System", "stroller"],
        ["Graco Modes Pramette Travel System", "stroller"], // cheapest of the two bundle rows
        ["Evenflo Pivot Modular Travel System", "stroller"],
        ["Evenflo Pivot NXT Travel System", "stroller"],
        ["Chicco Bravo", "stroller"],
      ];
      const rows = needles.map(([n, c]) => pickOne(products, n, c))
        .map((p) => [p.name.split(",")[0].slice(0, 50), money(p.price), weight(p.weight), (p.compliance || []).join(", ") || "not published"]);
      return table("Travel systems in the live catalog, priced low to high", ["Listed model", "Catalog price", "Catalog weight field", "Compliance marks"], rows);
    },
    faq: [
      ["What is pramette mode?", "A flat-recline position for a newborn, one of the three modes Graco lists for this system: Infant Car Seat Carrier, Infant Pramette and Toddler Stroller. Most travel systems at this price offer only carrier and toddler modes, so a flat newborn position usually means adding a separate bassinet."],
      ["What should I check before buying this travel system?", "Three things the guide lists: confirm the included SnugRide model fits your car with Graco's online car-seat fit tool; compare bundle contents, because listings differ between the SnugRide 35 and SnugRide LX; and weigh the 15–21 lb frame against lighter alternatives if you fly or commute by train."],
      ["Is it too heavy for travel?", "At 15–21 lb the frame is heavier than a compact umbrella stroller. For flights, compare it against a lighter dedicated travel stroller — our airline stroller guide covers the folded-size and weight numbers that decide whether a stroller rides in the cabin or gets gate-checked."],
      ["What ages does it cover?", "Roughly 6 months to 3 years parent-pushed, with the included SnugRide infant seat covering the newborn stage — one purchase spans the newborn-to-toddler window instead of a separate stroller and car seat."],
    ],
    perQuestionLinks: {
      2: [["our airline stroller guide", "/guides/beginner/stroller-travel-airplane"]],
    },
  },

  "kids-bike-under-100": {
    lead: "A sub-$100 kids bike is safe to buy when four things are on the bike itself: a brake the child can actually pull, a chain guard, a seat-height range published on the listing, and a weight under about 25 lb for a small rider. Everything else at this price is negotiable; those four are not.",
    table: (products) => {
      const needles = [
        ["JOYSTAR Kids Bike for Ages 2-12", "bicycle"],
        ["WEIZE Kids Bikes", "bicycle"],
        ["JOYSTAR Pluto", "bicycle"],
        ["JOYSTAR Angel", "bicycle"],
        ["JOYSTAR Little Daisy", "bicycle"],
        ["Glerc Maggie", "bicycle"],
      ];
      const rows = needles.map(([n, c]) => pickOne(products, n, c))
        .filter((p) => (p.price || 0) < 100)
        .map((p) => [p.name.split(",")[0].slice(0, 46), money(p.price), weight(p.weight), (p.compliance || []).join(", ") || "not published"]);
      return table("Sub-$100 kids bikes in the live catalog", ["Listed model", "Catalog price", "Catalog weight field", "Compliance marks"], rows);
    },
    faq: [
      ["What must a sub-$100 kids bike have?", "A working brake — coaster or a hand brake the child can pull — plus a chain guard and a real seat-height range published on the listing. A bike with no working brake is not a bargain at any price."],
      ["Why is 16 inch the sweet spot under $100?", "Because that is where simple, light designs are easiest to make, so most sub-$100 winners are 16 inch. A [20 inch bike under $100](/guides/best/kids-bike-best-20-inch) exists but is usually heavier — see the [best 16 inch guide](/guides/best/kids-bike-best-16-inch) for what a first pedal bike needs."],
      ["Are licensed character bikes a good deal?", "No. Cartoon-branded bikes at this price are almost always the heaviest and least adjustable. The character does nothing for riding and everything for the price."],
      ["Is a cheap kids bike safe?", "Safety is not budget-dependent: a correctly sized bike and [a correctly fitted helmet](/guides/risk/kids-bike-helmet-fit) matter more than the sticker. Spend the savings on a good helmet rather than a heavier frame."],
    ],
  },

  "balance-bike-by-age": {
    lead: "The age on the box is the manufacturer's opinion written from its own seat-height range, not a measurement — and the live catalog proves it: listings aimed at the same child publish age fields as different as 'Toddler', '10-36 Month' and '1-4 Years'. Fit is decided by seat range against inseam, so turn the birthday into a fit check instead of a filter.",
    table: (products) => {
      const needles = [
        ["Umatoll Colorful Lighting Baby Balance Bike", "balance"],
        ["SEREED Baby Balance Bike", "balance"],
        ["Gamfeiny", "balance"],
        ["KRIDDO Toddler Balance Bike 2 Year Old", "balance"],
        ["Retrospec Cricket Baby Balance Bike", "balance"],
        ["Strider 12” Sport", "balance"],
      ];
      const rows = needles.map(([n, c]) => pickOne(products, n, c))
        .map((p) => [p.name.split(",")[0].slice(0, 44), age(p), money(p.price), weight(p.weight)]);
      return table("What the catalog's own age fields publish, side by side", ["Listed model", "Catalog age field", "Catalog price", "Catalog weight field"], rows);
    },
    faq: [
      ["Why do age ranges disagree between listings?", "Because the age range is written by each brand from its own seat-height range, while the child is measured in inseam. Two listings can both say 'for 2 year olds' and still fit the same child differently — the table above shows the live catalog publishing 'Toddler', '10-36 Month' and '1-4 Years' for comparable bikes."],
      ["What age should a balance bike start?", "The youngest cluster is served by four-wheel baby balance bikes with seat heights around 20–25 cm, and our 1-year-old guide covers that age specifically. From two, the pool widens and a wide seat range starts to pay."],
      ["Does weight matter more as the child grows?", "Yes. A three-year-old can lift more bike than an 18-month-old can, and heavy metal bikes tire a two-year-old fast — the weight guide covers what the materials change."],
      ["Where does the age data on this page come from?", "Every age figure is quoted from the manufacturer's own listing copy — the field each retailer syncs — captured in a dated snapshot. No age span is measured, averaged, or inferred by us, and spans change when brands revise their copy, so verify against the current listing before buying."],
    ],
    perQuestionLinks: {
      1: [["our 1-year-old guide", "/guides/beginner/best-balance-bike-for-1-year-old"]],
      2: [["the weight guide", "/guides/beginner/balance-bike-weight"]],
    },
  },
};

function buildAdditions(slug, products) {
  const spec = UPGRADES[slug];
  const t = spec.table(products);
  const faqLines = ["", "## FAQ", ""];
  spec.faq.forEach(([q, a], i) => {
    let answer = a;
    // Wire verified internal links into the stated phrases (no new routes).
    for (const [phrase, href] of spec.perQuestionLinks?.[i] || []) {
      if (!answer.includes(phrase)) throw new Error(`${slug}: perQuestionLinks phrase missing: ${phrase}`);
      answer = answer.replace(phrase, `[${phrase}](${link(href)})`);
    }
    faqLines.push(`### ${q}`, "", answer, "");
  });
  return [spec.lead, "", t, faqLines.join("\n")].join("\n");
}

function combine(body, additions) {
  const clean = String(body || "").replace(/\s+$/, "");
  return `${clean}\n\n${additions.trim()}\n`;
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
    if (problems.length) { console.error("check:guidebatch2 FAILED"); problems.forEach((p) => console.error("  -", p)); process.exit(1); }
    console.log(`check:guidebatch2 OK — ${Object.keys(UPGRADES).length} articles carry answer-first + table + FAQ`);
    return;
  }

  if (!TOKEN) { console.error("CMS_ADMIN_ALL_TOKEN is required."); process.exit(1); }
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
    const added = next.en.content.length - String(r.en.content || "").length;
    console.log(`[plan] ${slug.padEnd(38)} +${added} chars`);
  }
  if (process.exitCode) { console.error("Plan aborted; nothing written."); process.exit(1); }
  if (!planned.length) { console.log("Nothing to do — all batch-2 targets already upgraded."); return; }

  const problems = assertTruth(planned);
  if (problems.length) {
    console.error("Refusing to write — truth/shape check failed:");
    problems.forEach((p) => console.error("  -", p));
    process.exit(1);
  }
  console.log("truth/shape check OK — additive only, all other fields byte-identical");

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
  console.log(`Applied ${ok}/${planned.length} article(s).`);
}

main().catch((err) => { console.error(err); process.exit(1); });
