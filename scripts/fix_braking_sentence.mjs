#!/usr/bin/env node
/**
 * P1 (claude-seo audit 2027-01-02): the cardSummary template printed the raw
 * brake field as "braking is ${brake}", which shipped 81 product pages with
 * "braking is yes" (30), "braking is no" (19), "braking is n/a" (1),
 * "braking is rear braking" (5), "braking is coaster brake" (13), etc. into
 * meta descriptions and og:description.
 *
 * The template (scripts/fix_product_card_descriptions_v2.mjs) is fixed; this
 * script rewrites the live CMS strings that were already written:
 *   - boolean / missing values: the clause is dropped entirely
 *   - real brake types: "braking is X" -> "brake type: X" with readable names
 *   - an emptied "Spec highlights:" sentence is removed
 *
 * Usage:
 *   node scripts/fix_braking_sentence.mjs            # dry run
 *   node scripts/fix_braking_sentence.mjs --apply    # write to D1
 *   node scripts/fix_braking_sentence.mjs --id=stroller-b0d98vgyvz
 */

const apply = process.argv.includes("--apply");
const idFilter = (process.argv.find((a) => a.startsWith("--id=")) || "").split("=")[1] || "";
const API_BASE = (process.env.CMS_API_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
import { readFileSync } from "node:fs";

const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

/** Raw value -> clause replacement, or null to drop the clause. */
const TYPE_MAP = [
  [/coaster/i, "brake type: coaster brake"],
  [/hand\s?brake/i, "brake type: handbrake"],
  [/caliper/i, "brake type: caliper brake"],
  [/disc/i, "brake type: disc brake"],
  [/v[\s-]?brake/i, "brake type: V-brake"],
  [/drum/i, "brake type: drum brake"],
  [/no brakes?|brakeless/i, "no brake fitted"],
  [/front braking.*rear braking|rear braking.*front braking/i, "brake type: front and rear brakes"],
  [/dual/i, "brake type: dual brakes"],
  [/front/i, "brake type: front brake"],
  [/rear/i, "brake type: rear brake"],
];
const DROP = /^(?:yes|no|n\/?a|na|none|unknown|true|false|not applicable|-+)$/i;

/** Map one clause body ("braking is X" / "brake: X") to its new text or null. */
function rewriteBody(raw) {
  const text = clean(raw).replace(/\.+$/, "");
  if (!text || DROP.test(text)) return null;
  for (const [re, replacement] of TYPE_MAP) if (re.test(text)) return replacement;
  return `brake type: ${text.toLowerCase()}`;
}

/**
 * Rewrite the "Spec highlights: ..." sentence of a structured cardSummary.
 * Returns the changed string, or null when nothing matched / nothing changed.
 */
function rewriteStructured(input) {
  const text = clean(input);
  const start = text.indexOf("Spec highlights:");
  if (start < 0) return null;
  const afterStart = start + "Spec highlights:".length;
  const next = text.indexOf("Key takeaway:", afterStart);
  const end = next < 0 ? text.length : next;
  const block = text.slice(afterStart, end); // includes trailing ". " before Key takeaway
  const trimmed = block.trim().replace(/\.$/, "");
  const clauses = trimmed.split(";").map((c) => clean(c)).filter((c) => /[A-Za-z0-9\u4e00-\u9fff]/.test(c));
  const kept = [];
  for (const clause of clauses) {
    // "braking is X" / "brake: X" can be the whole clause or the tail of a
    // longer one ("…with training wheels, braking is coaster brake").
    const m = /(?:,\s*|^)(?:braking is|brake)\s*:?\s*(.+)$/i.exec(clause);
    if (!m) { kept.push(clause); continue; }
    const prefix = clean(clause.slice(0, m.index));
    const rewritten = rewriteBody(m[1]);
    if (!rewritten) { if (prefix) kept.push(prefix); continue; }
    kept.push(prefix ? `${prefix}; ${rewritten}` : rewritten);
  }
  const before = clean(text.slice(0, start));
  const after = clean(text.slice(end));
  let out;
  if (kept.length) {
    out = `${before} Spec highlights: ${kept.join("; ")}.${after ? ` ${after}` : ""}`;
  } else {
    // Every clause was a boolean/missing brake note: drop the whole sentence.
    out = after ? `${before}${before ? " " : ""}${after}` : before;
  }
  out = clean(out).replace(/\s+\./g, ".");
  return out === text ? null : out;
}

async function getJson(path) {
  const res = await fetch(`${API_BASE}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function saveRecord(record) {
  const res = await fetch(`${API_BASE}/api/cms/products/save`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "x-cms-admin-token": process.env.CMS_ADMIN_ALL_TOKEN || "" },
    body: JSON.stringify(record),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`save failed: ${res.status} ${text.slice(0, 200)}`);
  return text;
}

const dumpPath = (process.argv.find((a) => a.startsWith("--dump=")) || "").split("=")[1] || "";
let all;
if (dumpPath) {
  // The CMS list endpoint sits behind a 4h edge cache, so a GET right after
  // writes still returns yesterday's copy. Read the authoritative D1 rows
  // instead: `wrangler d1 execute … SELECT id, payload` dumped to JSON.
  const raw = JSON.parse(readFileSync(dumpPath, "utf8"));
  const rows = raw[0]?.results || raw;
  all = rows.map((r) => (typeof r.payload === "string" ? JSON.parse(r.payload) : r));
  all = all.filter((p) => p.status === "published");
  console.log(`loaded ${all.length} published product(s) from D1 dump ${dumpPath}`);
} else {
  const payload = await getJson("/api/cms/products?onlyPublished=1");
  all = payload.data || payload || [];
}
if (idFilter) all = all.filter((p) => p.id === idFilter);
const targets = all;
console.log(`fetched ${all.length} products; processing ${targets.length}`);

let changed = 0, written = 0, errors = 0, remaining = 0;

for (const p of targets) {
  const edits = [];
  const tryField = (label, getter, setter) => {
    const value = getter();
    if (typeof value !== "string" || !/braking is/i.test(value)) return;
    const next = rewriteStructured(value);
    if (next) edits.push({ label, value, next, set: () => setter(next) });
  };
  tryField("cardSummary", () => p.cardSummary, (v) => { p.cardSummary = v; });
  if (p.en) tryField("en.cardSummary", () => p.en.cardSummary, (v) => { p.en.cardSummary = v; });
  if (p.en) tryField("en.description", () => p.en.description, (v) => { p.en.description = v; });

  if (!edits.length) {
    if (/braking is (?:yes|no|n\/a|na)\b/i.test(JSON.stringify(p))) remaining++;
    continue;
  }
  changed++;
  console.log(`\n=== ${p.id}`);
  for (const e of edits) console.log(`  ${e.label}:\n    BEFORE: ${e.value.slice(0, 220)}\n    AFTER : ${e.next.slice(0, 220)}`);
  if (!apply) continue;
  // Commit every edit to the record BEFORE saving. The first version kept
  // `set` as a closure here and only printed it — 88 saves returned HTTP 200
  // "saved":true while writing the unchanged record back (2027-01-01).
  for (const e of edits) e.set();
  const serialized = JSON.stringify(p);
  let refused = false;
  for (const e of edits) {
    if (!serialized.includes(e.next)) {
      errors++;
      refused = true;
      console.error(`  ERROR: edit for ${e.label} did not land in the payload — refusing to save`);
    }
  }
  if (!refused && /braking is (?:yes|no|n\/a|na)\b/i.test(serialized)) {
    errors++;
    refused = true;
    console.error(`  ERROR: record still carries "braking is <boolean>" after rewrite — refusing to save`);
  }
  if (refused) continue;
  try {
    await saveRecord(p);
    written++;
    console.log("  saved ✓");
  } catch (err) {
    errors++;
    console.error(`  ERROR: ${err.message}`);
  }
  await new Promise((r) => setTimeout(r, 150));
}

console.log(`\nsummary: ${targets.length} scanned, ${changed} product(s) need rewriting${apply ? `, ${written} written` : ""}, ${errors} errors, ${remaining} with leftover boolean phrasing`);
if (!apply) console.log("(dry run — rerun with --apply to write)");