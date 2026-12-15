/**
 * Backfill explicit zh.updatedAt stamps for the 9 zh guide pages left
 * falsely fresh by the record-level timestamp (D1, 2026-12-15).
 *
 * WHY
 * ---
 * The Worker now writes/keeps per-language stamps (`en.updatedAt` /
 * `zh.updatedAt`) on save, and the front prerender + Worker sitemap read them.
 * Records written before that change have no stamps, so the next save of each
 * record lazy-initialises both stamps from the record-level `updatedAt` it is
 * about to overwrite. For the 9 records below that record-level value is
 * 2026-12-15, a date produced by an en-only write — their zh body last changed
 * earlier (or, for one, never inside the snapshot window). Lazy init would
 * freeze 2026-12-15 on their zh pages permanently.
 *
 * This script supplies an EXPLICIT zh stamp for each of the 9 records in the
 * same save that triggers lazy init. The save handler honours an explicit stamp
 * on an unchanged body (`prevStamp || explicit || previousRecordStamp`), so:
 *   - zh.updatedAt becomes the date its body last actually changed,
 *   - en.updatedAt is lazy-initialised to the record-level value (en pages stay
 *     exactly as they are),
 *   - the record-level `updatedAt` advances to now, which no page reads once
 *     both stamps exist (collection-level hub dates stay on the record level,
 *     i.e. still 2026-12-15 today).
 *
 * TARGETS
 * -------
 * Read from `zh-stamp-backfill-20261215.json` (declarative). Each target
 * carries the sha1 of the live zh body it was derived for; the script refuses
 * to write if the live body no longer matches. Dates come from the 35-commit
 * snapshot history of `scripts/cms-snapshots/guides.json`; the one body that
 * never changed inside the window uses its publishedAt (2026-10-24) as a
 * conservative lower bound.
 *
 * SAFETY CONTRACT
 * ---------------
 * - Default is dry-run; nothing is written without `--apply`.
 * - Aborts if any target is missing, not published, lacks a zh body, has a
 *   different zh sha1, or already carries a different zh stamp (the save
 *   handler would keep the old stamp silently — refused instead).
 * - The only field this script changes is zh.updatedAt; a deep diff asserts it.
 * - `--apply` backs up every pre-change live record to the durable backups
 *   directory before the first POST, then re-reads the live dataset and checks
 *   zh.updatedAt, the lazy-initialised en.updatedAt, unchanged bodies and the
 *   advanced record stamp.
 * - Idempotent: a target whose zh.updatedAt already equals the target stamp is
 *   reported as done and not re-POSTed.
 *
 * Usage: node scripts/backfill-zh-stamps.mjs [--dry-run|--apply]
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const APPLY = process.argv.includes("--apply");
const HERE = dirname(fileURLToPath(import.meta.url));
const TARGETS_FILE = join(HERE, "zh-stamp-backfill-20261215.json");
const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();
const DURABLE_DIR = join(homedir(), ".sextant", "kidsmobi-backups", "cms", "2026-12-15");

const sliceDay = (value) => String(value || "").slice(0, 10);
const sha1 = (text) => createHash("sha1").update(String(text), "utf8").digest("hex");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = (value) => JSON.parse(JSON.stringify(value));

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

/** Every leaf path where two JSON values differ. */
function diffPaths(a, b, prefix = "") {
  if (same(a, b)) return [];
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  if (isObj(a) && isObj(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].flatMap((k) => diffPaths(a[k], b[k], prefix ? `${prefix}.${k}` : k));
  }
  return [prefix || "(root)"];
}

const readTargets = () => JSON.parse(readFileSync(TARGETS_FILE, "utf8"));

async function main() {
  const plan = readTargets();
  const targets = plan?.targets;
  if (!Array.isArray(targets) || targets.length === 0) {
    console.error("[ABORT] targets file has no targets");
    process.exit(1);
  }
  const slugs = new Set();
  for (const t of targets) {
    if (!t.slug || !/^\d{4}-\d{2}-\d{2}$/.test(String(t.zhStamp || "")) || !/^[0-9a-f]{40}$/.test(String(t.zhSha1 || ""))) {
      console.error(`[ABORT] malformed target entry: ${JSON.stringify(t).slice(0, 160)}`);
      process.exit(1);
    }
    if (slugs.has(t.slug)) { console.error(`[ABORT] duplicate target slug ${t.slug}`); process.exit(1); }
    slugs.add(t.slug);
  }

  // Dry-run reads need no admin token; --apply does.
  if (APPLY && !TOKEN) {
    console.error("CMS_ADMIN_ALL_TOKEN is required for --apply (set -a; source ~/.sextant/kidsmobi-cms.env; set +a).");
    process.exit(1);
  }

  const live = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`));
  if (!live) { console.error("[ABORT] unexpected /api/cms/guides response shape"); process.exit(1); }

  const problems = [];
  const planRows = [];
  for (const target of targets) {
    const before = live.find((record) => record.slug === target.slug);
    if (!before) { problems.push(`${target.slug}: not found in live CMS`); continue; }
    if (String(before.status || "").toLowerCase() !== "published") {
      problems.push(`${target.slug}: status is "${before.status}", expected published`);
      continue;
    }
    const zhContent = String(before.zh?.content || "");
    if (!zhContent.trim()) { problems.push(`${target.slug}: empty zh content`); continue; }
    if (sha1(zhContent) !== target.zhSha1) {
      problems.push(`${target.slug}: live zh.content sha1 ${sha1(zhContent).slice(0, 12)} ≠ target ${target.zhSha1.slice(0, 12)} — the date was derived for a different body`);
      continue;
    }

    const existingZhStamp = String(before.zh?.updatedAt || "").trim();
    if (existingZhStamp) {
      if (sliceDay(existingZhStamp) === target.zhStamp) {
        planRows.push({ target, before, next: before, already: true });
        continue;
      }
      problems.push(`${target.slug}: zh.updatedAt already set to "${existingZhStamp}" — the save handler keeps an existing stamp on an unchanged body, so this script cannot change it`);
      continue;
    }

    const next = clone(before);
    next.zh.updatedAt = target.zhStamp;
    const diffs = diffPaths(before, next);
    if (!same(diffs, ["zh.updatedAt"])) {
      problems.push(`${target.slug}: unexpected field diff ${JSON.stringify(diffs)}`);
      continue;
    }
    // The save handler will keep en as a lazy initialisation from the
    // record-level value this save overwrites.
    if (before.en?.updatedAt) {
      // An en stamp already exists (a save ran since the Worker deploy). It is
      // preserved untouched; nothing to check beyond it being unchanged.
      if (!same(next.en?.updatedAt, before.en.updatedAt)) problems.push(`${target.slug}: en.updatedAt would change`);
    }
    planRows.push({ target, before, next, already: false });
  }

  if (problems.length) {
    console.error("[ABORT] refusing to write — checks failed:");
    problems.forEach((p) => console.error("  -", p));
    process.exit(1);
  }

  console.log(`targets: ${targets.length} · to write: ${planRows.filter((r) => !r.already).length} · already applied: ${planRows.filter((r) => r.already).length}\n`);
  console.log("slug".padEnd(40), "zh date: current -> target".padEnd(34), "en date (stays)");
  for (const row of planRows) {
    const b = row.before;
    const curZh = sliceDay(String(b.zh?.updatedAt || b.updatedAt || b.publishedAt || ""));
    const enStamp = String(b.en?.updatedAt || b.updatedAt || b.publishedAt || "");
    console.log(
      row.target.slug.padEnd(40),
      `${curZh} -> ${row.target.zhStamp}`.padEnd(34),
      `${sliceDay(enStamp)}${b.en?.updatedAt ? "" : " (record-level today)"}${row.already ? "  [already applied]" : ""}`,
    );
  }
  const expectedEn = planRows.map((r) => ({ slug: r.target.slug, stamp: r.target.zhStamp }));
  console.log(`\nrecord-level updatedAt will advance to now for the ${expectedEn.length} records; hub pages stay on the record-level date (2026-12-15).`);
  console.log("zh dateModified / sitemap lastmod move BACKWARDS to the true last-change day (8 verified) or publishedAt (1 never-changed).");

  if (!APPLY) {
    console.log("\nDry run — nothing written. Re-run with --apply to POST.");
    return;
  }

  const pending = planRows.filter((row) => !row.already);
  if (pending.length === 0) {
    console.log("\nNothing to do — all targets already carry their zh stamp.");
    return;
  }

  mkdirSync(DURABLE_DIR, { recursive: true });
  const backupFile = join(DURABLE_DIR, `zh-stamp-backfill-before-${Date.now()}.json`);
  writeFileSync(backupFile, JSON.stringify(pending.map((r) => r.before), null, 2));
  console.log(`\nbackup of current live records (${pending.length}): ${backupFile}`);

  for (const row of pending) {
    const saved = await request("/api/cms/guides/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row.next),
    });
    if (!saved?.data?.saved) {
      console.error(`[FAIL] ${row.target.slug}: ${JSON.stringify(saved).slice(0, 200)}`);
      process.exit(1);
    }
    console.log(`[saved] ${row.target.slug}  zh.updatedAt=${row.target.zhStamp}`);
  }

  // Read-back proof: HTTP 200 is not evidence the stored record changed.
  const after = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`));
  if (!after) { console.error("[FAIL] could not re-read guides after write"); process.exit(1); }
  const verifyFailures = [];
  for (const row of pending) {
    const before = row.before;
    const got = after.find((record) => record.slug === row.target.slug);
    if (!got) { verifyFailures.push(`${row.target.slug}: disappeared after write`); continue; }
    if (String(got.zh?.updatedAt || "") !== row.target.zhStamp) {
      verifyFailures.push(`${row.target.slug}: zh.updatedAt is "${got.zh?.updatedAt || ""}", wanted "${row.target.zhStamp}"`);
    }
    const wantEn = String(before.en?.updatedAt || before.updatedAt || "");
    if (String(got.en?.updatedAt || "") !== wantEn) {
      verifyFailures.push(`${row.target.slug}: en.updatedAt is "${got.en?.updatedAt || ""}", expected "${wantEn}"`);
    }
    if (sha1(String(got.zh?.content || "")) !== row.target.zhSha1) {
      verifyFailures.push(`${row.target.slug}: zh.content changed after write`);
    }
    if (!same(String(got.en?.content || ""), String(before.en?.content || ""))) {
      verifyFailures.push(`${row.target.slug}: en.content changed after write`);
    }
    if (!same(got.zh?.title, before.zh?.title) || !same(got.en?.title, before.en?.title)) {
      verifyFailures.push(`${row.target.slug}: title changed after write`);
    }
    if (!(String(got.updatedAt || "") > String(before.updatedAt || ""))) {
      verifyFailures.push(`${row.target.slug}: record-level updatedAt did not advance`);
    }
    const drift = Object.keys(got).filter((k) => !["en", "zh", "updatedAt"].includes(k) && !same(got[k], before[k]));
    if (drift.length) console.log(`[note] ${row.target.slug}: other fields differing after write: ${drift.join(", ")}`);
    console.log(`[verified] ${row.target.slug}: zh.updatedAt=${got.zh.updatedAt} · en.updatedAt=${got.en.updatedAt} · zh content sha1 unchanged`);
  }
  if (verifyFailures.length) {
    console.error("[FAIL] read-back verification failed:");
    verifyFailures.forEach((f) => console.error("  -", f));
    process.exit(1);
  }
  console.log("\nNext: full build (CMS-first) -> check:langfreshness + check:livesitemap + guards -> commit/push.");
}

main().catch((err) => { console.error(err); process.exit(1); });
