/**
 * A-plan: upgrade the site's own page-2 edge-word articles in the ONLINE CMS.
 *
 * Why online CMS, not scripts/cms-snapshots/guides.json:
 *   prerender's fetchPublishedCollection() reads CMS_BASE_URL first and only
 *   falls back to the snapshot. Editing a snapshot is overwritten on the next
 *   online build. The write target is POST /api/cms/guides/save on
 *   https://store.balancebiketoddler.com, token from ~/.sextant/kidsmobi-cms.env.
 *
 * TRUTH CONTRACT (user directive 2026-12-15: "信息，图片的真实性"):
 * - Every price / weight / compliance value in a comparison table is copied
 *   verbatim from the live /api/cms/products response on the run date. A dash
 *   means the listing published no value. Nothing is estimated or measured.
 * - Table rows are labelled "catalog field" and carry a dated snapshot note;
 *   they are listing data, not an independent test.
 * - FAQ answers restate facts ALREADY in the article body. No new claim, no
 *   external search-volume figure, no invented test result.
 * - No images are added. The existing cover is already a real ASIN image and
 *   is copied through byte-for-byte. Nothing generated is passed off as real.
 * - Internal links in FAQ additions are links already present in that article.
 *
 * SHAPE CONTRACT:
 * - Only en.content changes. title, seo, zh, status, imageUrl, taxonomy and
 *   every other field are copied through byte-for-byte.
 * - `## FAQ` uses the `### Question?` + answer form extractArticleFaq() reads;
 *   3+ pairs means the FAQPage node is emitted and check:faq-visibility passes.
 * - Idempotent: an article whose marker paragraph is already present is skipped.
 *
 * Usage (token exported in the shell):
 *   node scripts/upgrade-edge-word-guides.mjs                 # dry run
 *   node scripts/upgrade-edge-word-guides.mjs --apply         # write D1
 *   node scripts/upgrade-edge-word-guides.mjs --verify        # assert additions
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const APPLY = process.argv.includes("--apply");
const VERIFY = process.argv.includes("--verify");
const SNAPSHOT_DATE = "2026-12-15";
const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();
const SNAPSHOT = "scripts/cms-snapshots/guides.json";
const BACKUP = join(process.cwd(), ".workbuddy", "tmp", "edge-word-upgrades");

/** Marker paragraph uniquely identifies an applied upgrade; used for idempotence. */
const MARK = "<!-- A-plan:answer-first+table+faq 2026-12-15 -->";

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

/** Build a dated comparison table from LIVE catalog rows, nothing invented. */
function table(caption, headers, rows) {
  const out = [
    MARK,
    "",
    `## ${caption}`,
    "",
    `Catalog field snapshot ${SNAPSHOT_DATE} — listing data, not an independent test. A dash means the listing published no value. Weight is the catalog's published field and may include packaging; verify it against the listing before treating it as the bike's own weight.`,
    "",
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.join(" | ")} |`),
  ];
  return out.join("\n");
}

/** Per-article additions. Every `faq` answer paraphrases the existing body. */
const UPGRADES = {
  "best-balance-bike-for-1-year-old": {
    lead: "For a 1-year-old (roughly 10–24 months), the safest first ride is a 3- or 4-wheel baby balance bike with a steering limiter, a seat height of 20–25 cm (7.8–9.8 in), EVA foam wheels and a light frame. Two-wheeled balance bikes are not recommended at this age; the sections below explain each of the four buying factors in detail.",
    table: (products) => {
      const rows = products
        .filter((p) => p.category === "balance" && /1 year|12-24|10-36/i.test(p.name || ""))
        .sort((a, b) => a.price - b.price)
        .slice(0, 5)
        .map((p) => [p.brand, p.name.split(",")[0].slice(0, 58), money(p.price), weight(p.weight), (p.compliance || []).join(", ") || "not published"]);
      return table("What the catalog publishes for 1-year-old balance bikes", ["Brand", "Listed model", "Catalog price", "Catalog weight field", "Compliance marks"], rows);
    },
    faq: [
      ["How many wheels should a 1-year-old balance bike have?", "Three or four. Two-wheeled bikes are strictly not recommended for 1-year-old beginners; a four-wheel or wide three-wheel design gives the lateral support that prevents side tip-overs before the child has mastered balance."],
      ["What seat height suits a 1-year-old?", "A minimum seat height of 20–25 cm (7.8–9.8 in), so both of the toddler's feet rest completely flat on the ground. EVA foam silent wheels suit indoor floors and flat paved surfaces."],
      ["Does a 1-year-old need a helmet indoors?", "Yes. Use an ultra-lightweight, child-specific helmet certified to a standard such as CPSC or CE, and supportive non-slip closed-toe shoes — even for small indoor play areas."],
    ],
  },

  "best-electric-car-for-kids-2026": {
    lead: "Match the car to the child before the voltage: toddlers (1–3) need a low seat, a 6V or 12V drivetrain and a parent remote that actually overrides the pedal; 12V suits ages 3–5 on pavement; 24V starts to make sense at 5–8 on bigger yards or with two riders. Price tracks voltage in this category, so check the weight limit and tire type before treating a cheap '24V' listing as a bargain.",
    table: (products) => {
      const pick = ["Gotrax RT1", "Chevrolet Silverado", "24V 2-Seater", "Ford Bronco", "36V Kids Ride On"];
      const rows = pick.map((needle) => products.find((p) => p.category === "electric_car" && (p.name || "").includes(needle))).filter(Boolean)
        .map((p) => [p.name.split(",")[0].slice(0, 52), money(p.price), weight(p.weight), (p.compliance || []).join(", ") || "not published"]);
      return table("Representative electric cars in the live catalog", ["Listed model", "Catalog price", "Catalog weight field", "Compliance marks"], rows);
    },
    faq: [
      ["Is 24V always better than 12V?", "No. Voltage sets torque and top speed, not quality. A 12V car that fits your three-year-old will be used daily; a 24V car that is too big will sit in the garage. 12V handles flat pavement and light grass, while 24V holds up on slopes and with a heavier child."],
      ["What must the parental remote actually do?", "It should override the foot pedal completely, not just 'assist'. For any child under four it is the difference between a calm walk and a sprint. Test it the first time on pavement, not in traffic."],
      ["What matters more than the age range on the box?", "The weight limit. A car near its limit accelerates slower, stops worse and drains the battery fast. Check the per-seat and total limit before you buy, especially on two-seat models."],
      ["Why does a '24V' car sometimes cost a 12V price?", "Read the weight limit and tire type first — that is where the cut usually lands, typically the second seat or the rubber tires. In the 2026-12-02 catalog snapshot no 24V model sold under $280 and no 12V model above $200."],
    ],
  },

  "balance-bike-recalls": {
    lead: "Balance bike recalls are published in two free, searchable database families — CPSC in the US and EU Safety Gate in Europe — and a notice does not by itself condemn a brand. This guide covers where notices live, which fields decide whether your exact bike is affected, and the five steps to take when a recall lands on a bike you own.",
    table: () => table("Official recall sources this guide uses", ["Source", "Market", "What it carries"], [
      ["CPSC — cpsc.gov/Recalls", "US", "Every recall the Consumer Product Safety Commission announces, searchable by product, hazard and date"],
      ["SaferProducts.gov", "US", "Public incident reports that often precede a formal recall"],
      ["EU Safety Gate", "EU", "Rapid alert system for dangerous non-food products across member states"],
    ]),
    faq: [
      ["Where do balance bike recalls get announced?", "In the US, on cpsc.gov/Recalls, with public incident reports behind it on SaferProducts.gov. In the EU, on the Safety Gate rapid alert system. Our balance bike recall record compiles the EU feed into one filterable list."],
      ["Does a recall mean the brand is bad?", "No. Design defects get recalled, and so do single manufacturing batches. Read the hazard description: a steering column that can break is a different problem from paint that exceeds a lead limit, and the two carry different urgency."],
      ["What should I do if my bike is recalled?", "Stop using it, match the model and date code against the notice, follow the stated remedy, keep photos and the recall URL as documentation, and forward the notice to whoever gave you the bike."],
      ["Can a recall be announced years after I bought the bike?", "Yes. Recalls are sometimes announced well after the sale window, and the age of the bike does not exempt you. Match the model name and date code rather than assuming you are outside the affected range."],
    ],
  },

  "kids-bike-helmet-fit": {
    lead: "A correctly fitted helmet is the single most effective thing you can put on a child on a bike. The fit check takes two minutes: sit it level two finger-widths above the eyebrows, tighten the straps into a clean Y with one or two fingers under the chin, and match the shell to head circumference rather than the age on the box.",
    table: () => table("The two-minute fit check, in order", ["Check", "Pass condition", "Failure sign"], [
      ["Position", "Level on the head, front edge about two finger-widths above the eyebrows", "Pushed back like a hat, leaving the forehead exposed"],
      ["Strap test", "Clean Y under each ear; one or two fingers between strap and chin", "Slack straps, or a helmet that rocks more than an inch"],
      ["Eye-level rule", "Child looking up sees the front rim", "The rim is not visible, so the helmet sits too high"],
      ["Size", "Shell matches measured head circumference", "A helmet that rocks or slides despite the box's age label"],
    ]),
    faq: [
      ["Where should a child's bike helmet sit?", "Level on the head and low on the forehead, with the front edge about two finger-widths above the eyebrows. The most common error is pushing it back like a hat, which exposes the forehead exactly where a fall hits first."],
      ["How tight should the straps be?", "Tighten until the straps form a clean Y just under each ear with no slack. You should fit no more than one or two fingers between strap and chin, and the helmet should not rock more than an inch front-to-back."],
      ["Should I buy by age or by head size?", "By head circumference. Measure around the widest part of the head and match the label. A helmet that rocks or slides is the wrong size even if the box said the right age."],
      ["Do I need a new helmet after a crash?", "Yes. A helmet that has absorbed one impact should be replaced even with no visible crack — the foam compresses once and does not reset. This is true for every helmet, cheap or expensive."],
    ],
  },

  "stroller-travel-airplane": {
    lead: "Airlines let you bring a stroller to the gate for free, but the one that survives a trip is judged on two numbers: folded size and weight. Aim for roughly 22 × 13 × 9 in folded and under 15 lb so it stays in the overhead bin instead of being gate-checked, where items get thrown rather than carried.",
    table: (products) => {
      const pick = ["Aero Travel Umbrella", "3D Mini Convenience", "Ready2Jet Compact", "Ultra Air Lightweight"];
      const rows = pick.map((needle) => products.find((p) => p.category === "stroller" && (p.name || "").includes(needle))).filter(Boolean)
        .map((p) => [p.name.split(",")[0].slice(0, 50), money(p.price), weight(p.weight), (p.compliance || []).join(", ") || "not published"]);
      return table("Lightweight travel strollers in the live catalog", ["Listed model", "Catalog price", "Catalog weight field", "Compliance marks"], rows);
    },
    faq: [
      ["Can I take a stroller to the gate for free?", "Yes. Airlines let you bring a stroller to the gate for free. The question is whether it fits the overhead bin; if it does not, you gate-check it, and gate-checked items get thrown rather than carried."],
      ["What folded size should I look for?", "Measure the folded stroller, not the open one. A stroller that folds to under about 22 by 13 by 9 inches and lifts with one hand is the one that stays with you — a flat brick folds better for bin fit than a long tube."],
      ["How light should a travel stroller be?", "Under 15 lb is easy to carry while holding a child; under 10 lb is manageable on a shoulder. Check the folded dimensions alongside the weight, not the weight alone."],
      ["Can a travel stroller be my only stroller?", "It trades suspension and storage for portability. It is right if you fly or take transit often, but wrong as your only stroller if you run or tackle rough paths — see the all-terrain guide for that case."],
    ],
  },

  "best-balance-bike-2026": {
    lead: "A balance bike teaches balance before pedals, which is why most kids ride a pedal bike within a day of trying. Choose by four published numbers, not by the age on the box: an inseam-based seat-height fit, a weight under about 30% of the child's body weight, the tire type, and the frame's safety standard.",
    table: (products) => {
      const pick = ["SEREED Toddler Balance Bike 2", "KRIDDO Toddler Balance Bike 2", "Cricket Baby Balance Bike", "Strider 12” Sport"];
      const rows = pick.map((needle) => products.find((p) => p.category === "balance" && (p.name || "").includes(needle))).filter(Boolean)
        .map((p) => [p.name.split(",")[0].slice(0, 52), money(p.price), weight(p.weight), (p.compliance || []).join(", ") || "not published"]);
      return table("Representative balance bikes in the live catalog", ["Listed model", "Catalog price", "Catalog weight field", "Compliance marks"], rows);
    },
    faq: [
      ["Should I choose by the age range on the box?", "No. Age ranges are the manufacturer's opinion, not a measurement. Use a size chart based on inseam: the child must plant both feet flat with a slight bend. A bike that is too big is the most common reason a balance bike collects dust."],
      ["How heavy should a balance bike be?", "A light bike is one the child can lift, turn and recover alone. As a rule of thumb, keep it under 30% of the child's body weight; heavy metal bikes look durable but tire a two-year-old fast."],
      ["Are training wheels a shortcut?", "They are a detour. A balance bike vs training wheels comparison shows why pedals-after-balance beats pedals-with-stabilizers: stabilizers teach steering-by-leaning wrong, which then has to be unlearned."],
      ["Which safety reads matter before buying?", "Three separate ones: safety standards cover what a compliant frame looks like, safety checks are the five-minute pre-ride routine, and the recalls guide explains how to check your exact model against active notices."],
    ],
  },
};

function buildAdditions(slug, products) {
  const spec = UPGRADES[slug];
  if (!spec) throw new Error(`No upgrade spec for ${slug}`);
  const t = spec.table(products);
  const faq = ["", "## FAQ", "", ...spec.faq.flatMap(([q, a]) => [`### ${q}`, "", a, ""])].join("\n");
  return [spec.lead, "", t, faq].join("\n");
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
    const qa = (next.en.content.split("## FAQ")[1] || "").match(/^### .+\?$/gm) || [];
    if (qa.length < 3) problems.push(`${slug}: ${qa.length} FAQ questions (<3)`);
    // The upgrade is additive: the original body must remain verbatim at the head.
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
    if (problems.length) { console.error("check:edgewordguides FAILED"); problems.forEach((p) => console.error("  -", p)); process.exit(1); }
    console.log(`check:edgewordguides OK — ${Object.keys(UPGRADES).length} articles carry answer-first + table + FAQ`);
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
    console.log(`[plan] ${slug.padEnd(38)} +${added} chars, ${(next.en.content.match(/^### .+\?$/gm) || []).length} FAQ questions`);
  }
  if (process.exitCode) { console.error("Plan aborted; nothing written."); process.exit(1); }
  if (!planned.length) { console.log("Nothing to do — all target articles already upgraded."); return; }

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
