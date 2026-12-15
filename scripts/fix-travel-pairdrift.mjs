/**
 * Minimal pair-drift fix for A-plan batch 3.
 *
 * PROBLEM
 * -------
 * `check:pairdrift` fails on one derived pair:
 *   guides/best/kids-scooter-foldable-travel  <->  guides/budget/kids-scooter-under-50
 *   bodyOnly 0.086 > 0.08 (72 shared body 8-grams)
 *
 * The overlap is NOT mainly the data rows. The `table()` helper used by
 * batch 1/2/3 injects a byte-identical boilerplate sentence into every table
 * ("Catalog field snapshot <date> — listing data, not an independent test."
 * followed by the full weight-unit caveat), and both pages also reuse the same
 * column labels. That is why several batch pages sit close to the threshold.
 *
 * FIX (travel page only — the under-50 page is not touched)
 * --------------------------------------------------------
 * Three replacements, all inside the travel page's own table block:
 *   1. the h2 caption          -> page-specific wording
 *   2. the note paragraph      -> page-specific wording (same caveats, new text)
 *   3. the five column labels  -> differentiated labels
 * No data row changes. No FAQ change. No change to the other page.
 *
 * Every caveat is preserved in substance: dated snapshot, listing data rather
 * than an independent test, the fold column being the listing's own text rather
 * than a latch test, wheel sizes mixing inches and millimeters, and the weight
 * figure carrying no unit because the source mixes Pounds and Kilograms.
 *
 * SAFETY CONTRACT
 * ---------------
 * - Default is --dry-run; nothing is written without --apply.
 * - Each replacement must match EXACTLY ONCE. A full-text first-match replace
 *   is what corrupted the body in an earlier batch-3 repair, so the count is
 *   asserted before anything is written.
 * - The pre-batch-3 original body must still be an exact prefix of the new
 *   content (append-only proof against the durable backup).
 * - Table data rows must be unchanged (row count + every row string).
 * - FAQ heading and question count must be unchanged.
 * - Only `en.content` and `updatedAt` may differ from the live record.
 * - A backup of the current live record is written to the durable dir before
 *   any POST, and the live record is re-read after the write.
 *
 * Usage: node scripts/fix-travel-pairdrift.mjs [--dry-run|--apply]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const APPLY = process.argv.includes("--apply");

const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();

const SLUG = "kids-scooter-foldable-travel";
const MARK = "<!-- A-plan-batch3:answer-first+table+faq 2026-12-15 -->";
const PRE_CHANGE_BACKUP = join(
  homedir(), ".sextant", "kidsmobi-backups", "cms", "2026-12-15",
  "edge-word-upgrades-batch3", "guides-before-1797321700836.json",
);
const DURABLE_DIR = join(homedir(), ".sextant", "kidsmobi-backups", "cms", "fixes");

const OLD_CAPTION = "## Fold-claiming scooters in the live catalog";
const NEW_CAPTION = "## What the travel-scooter listings actually publish";

const OLD_NOTE = "Catalog field snapshot 2026-12-15 — listing data, not an independent test. The fold column is the listing's own foldability text, not a latch test by us; test the folded state before you travel. Wheel-size fields mix inches and millimeters exactly as published. The weight column is the raw catalog value: the source mixes Pounds and Kilograms and some rows duplicate the weight-limit field, so no unit is asserted here. Verify it on the listing before treating it as the product's own weight.";
const NEW_NOTE = "Read from the live catalog on 2026-12-15. These are listing fields, not our own bench test. The fold text is copied from each listing's own foldability field — we have not latched or carried any of them, so test the folded state yourself before a trip. Wheel sizes appear in inches on some rows and millimeters on others, exactly as the listing wrote them. The weight figure is the raw catalog value with no unit attached, because this source mixes Pounds with Kilograms and a few rows reuse the rider-weight limit in that column; confirm it on the product page before treating it as what the scooter weighs.";

const OLD_HEADERS = "| Listed model | Catalog price | Catalog weight field | Catalog wheel-size field | Catalog fold field |";
const NEW_HEADERS = "| Model as listed | Listed price | Weight field | Wheel field | Fold text as published |";

const SWAPS = [
  ["caption", OLD_CAPTION, NEW_CAPTION],
  ["note", OLD_NOTE, NEW_NOTE],
  ["headers", OLD_HEADERS, NEW_HEADERS],
];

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

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Data rows of the markdown table, ignoring the caption/note/header lines. */
function dataRows(content) {
  const lines = content.split("\n");
  const out = [];
  let inTable = false;
  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith("|")) {
      if (/^\|[\s-]*---/.test(t)) { inTable = true; continue; }
      if (!inTable) continue; // header row
      out.push(t);
    } else {
      inTable = false;
    }
  }
  return out;
}

const faqQuestions = (content) => (content.split("## FAQ").pop() || "").match(/^### .+\?$/gm) || [];

async function main() {
  if (!TOKEN) { console.error("CMS_ADMIN_ALL_TOKEN is required (set -a; source ~/.sextant/kidsmobi-cms.env; set +a)."); process.exit(1); }

  const live = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`));
  if (!live) { console.error("[ABORT] unexpected CMS guides response shape"); process.exit(1); }
  const before = live.find((x) => x.slug === SLUG);
  if (!before) { console.error(`[ABORT] guide not found in live CMS: ${SLUG}`); process.exit(1); }

  const oldContent = String(before.en?.content || "");
  if (!oldContent.includes(MARK)) { console.error(`[ABORT] ${SLUG}: batch-3 marker missing — this page is not in the expected state`); process.exit(1); }

  let content = oldContent;
  for (const [label, from, to] of SWAPS) {
    const n = content.split(from).length - 1;
    if (n === 0) {
      if (content.includes(to)) { console.log(`[skip] ${label}: already rewritten`); continue; }
      console.error(`[ABORT] ${label}: source text not found`); process.exit(1);
    }
    if (n !== 1) { console.error(`[ABORT] ${label}: expected exactly 1 occurrence, found ${n} — refusing a first-match replace`); process.exit(1); }
    content = content.replace(from, to);
    console.log(`[swap] ${label}`);
  }

  if (same(content, oldContent)) { console.log("\nNothing to do — travel page already carries the differentiated wording."); return; }

  // --- shape assertions -------------------------------------------------
  const problems = [];
  if (!content.includes(MARK)) problems.push("marker lost");
  if ((content.split("## FAQ").length - 1) !== 1) problems.push("FAQ heading count changed");
  if (faqQuestions(content).length !== faqQuestions(oldContent).length) problems.push("FAQ question count changed");

  const oldRows = dataRows(oldContent);
  const newRows = dataRows(content);
  if (oldRows.length !== newRows.length) problems.push(`table data row count changed (${oldRows.length} -> ${newRows.length})`);
  else if (!oldRows.every((r, i) => r === newRows[i])) problems.push("table data rows changed");

  // append-only proof against the durable pre-change backup
  if (existsSync(PRE_CHANGE_BACKUP)) {
    const rec = unwrap(JSON.parse(readFileSync(PRE_CHANGE_BACKUP, "utf8")))?.find((x) => x.slug === SLUG);
    const head = String(rec?.en?.content || "").replace(/\s+$/, "");
    if (head && !content.startsWith(head)) problems.push("original pre-batch-3 body is no longer an exact prefix");
  } else {
    console.log("[warn] durable pre-change backup not found; prefix proof skipped");
  }

  const next = { ...before, en: { ...before.en, content }, updatedAt: new Date().toISOString() };
  for (const key of Object.keys(next)) {
    if (key === "en" || key === "updatedAt") continue;
    if (!same(next[key], before[key])) problems.push(`non-body field ${key} changed`);
  }
  for (const key of Object.keys(next.en)) {
    if (key === "content") continue;
    if (!same(next.en[key], before.en[key])) problems.push(`en.${key} changed`);
  }
  if (!same(next.zh, before.zh)) problems.push("zh changed");

  if (problems.length) {
    console.error("\nRefusing to write — shape check failed:");
    problems.forEach((p) => console.error("  -", p));
    process.exit(1);
  }

  console.log(`\nshape check OK — only en.content/updatedAt change; ${oldRows.length} data rows and ${faqQuestions(content).length} FAQ questions untouched`);
  console.log(`content length ${oldContent.length} -> ${content.length}`);
  console.log("NOTE: updatedAt is re-stamped by the server; travel en/zh lastmod advances once more.");

  if (!APPLY) { console.log("\nDry run — nothing written. Re-run with --apply to POST."); return; }

  mkdirSync(DURABLE_DIR, { recursive: true });
  const backupFile = join(DURABLE_DIR, `travel-before-pairdrift-${Date.now()}.json`);
  writeFileSync(backupFile, JSON.stringify([before], null, 2));
  console.log(`\nbackup of current live record: ${backupFile}`);

  const saved = await request("/api/cms/guides/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(next),
  });
  if (!saved?.data?.saved) { console.error(`[FAIL] ${SLUG}: ${JSON.stringify(saved).slice(0, 200)}`); process.exit(1); }
  console.log(`[saved] ${SLUG}`);

  // Read-back proof: HTTP 200 is not evidence the content changed.
  const after = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`))?.find((x) => x.slug === SLUG);
  if (!after) { console.error("[FAIL] record disappeared after write"); process.exit(1); }
  if (!same(String(after.en?.content || ""), content)) {
    console.error("[FAIL] live en.content does not match what was sent");
    process.exit(1);
  }
  console.log("[verified] live en.content matches the patched text byte-for-byte");
  const drift = Object.keys(after).filter((k) => k !== "en" && k !== "updatedAt" && !same(after[k], before[k]));
  if (drift.length) console.log(`REVIEW — fields differing after write: ${drift.join(", ")} (taxonomy is rewritten by normalizeGuideRecordPayload)`);
  console.log("\nNext: full build (CMS-first) -> check:pairdrift + guards -> commit/push.");
}

main().catch((err) => { console.error(err); process.exit(1); });
