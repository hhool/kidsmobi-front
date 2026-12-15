/**
 * Roll back the A-plan batch 3 CMS writes.
 *
 * WHY THIS EXISTS
 * ---------------
 * The CMS (D1) is the truth source for prerender: `fetchPublishedCollection()`
 * reads the live CMS first and only falls back to `scripts/cms-snapshots/*.json`
 * when the CMS is unreachable. So `git revert` on the front repo does NOT roll
 * back content — a rebuild would re-render whatever is currently in D1.
 * The only real content rollback is to POST the pre-change records back.
 *
 * Truth source for the pre-change state:
 *   ~/.sextant/kidsmobi-backups/cms/2026-12-15/edge-word-upgrades-batch3/
 *     guides-before-1797321700836.json   (marker-free = genuine pre-change)
 * Cross-check source (committed, survives machine loss):
 *   front @ 7649822 : scripts/cms-snapshots/guides.json
 *
 * SAFETY CONTRACT
 * ---------------
 * 1. Default mode is --dry-run. Nothing is written unless --apply is passed.
 * 2. A write is refused unless the ONLY differences between the live record and
 *    the backup record are `en.content` and `updatedAt`. Any other field drift
 *    means something legitimately changed after batch 3 and a blind restore
 *    would clobber it -> refuse, report, exit non-zero.
 * 3. The live body must start with the backup body (append-only proof). If it
 *    does not, the live article was edited after batch 3 -> refuse.
 * 4. `updatedAt` is re-stamped by the server on save and CANNOT be restored.
 *    A restore therefore advances lastmod for 8 URLs (4 en + 4 zh) a second
 *    time. This is stated in the output, not hidden.
 * 5. A pre-restore backup of the CURRENT live state is always written to the
 *    durable backup dir before any POST, so the restore itself is undoable.
 * 6. After --apply, the live record is re-fetched and compared against what we
 *    sent. `en.content` must match byte-for-byte (fatal otherwise). Any other
 *    differing field is printed as REVIEW, because `normalizeGuideRecordPayload`
 *    is known to rewrite `taxonomy` server-side.
 *
 * Usage:
 *   node scripts/restore-guide-batch3.mjs                 # dry run (default)
 *   node scripts/restore-guide-batch3.mjs --verify        # read-only drift report
 *   node scripts/restore-guide-batch3.mjs --apply         # write (needs token)
 *   node scripts/restore-guide-batch3.mjs --from <path>   # override backup file
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import { createHash } from "node:crypto";

const APPLY = process.argv.includes("--apply");
const VERIFY = process.argv.includes("--verify");
const fromArg = process.argv.indexOf("--from");
const FROM = fromArg > -1 ? resolve(process.argv[fromArg + 1] || "") : null;

const API_BASE = (process.env.CMS_API_BASE || process.env.CMS_BASE || "https://store.balancebiketoddler.com").replace(/\/+$/, "");
const TOKEN = String(process.env.CMS_ADMIN_ALL_TOKEN || "").trim();

const BACKUP_FILE = FROM
  || join(homedir(), ".sextant", "kidsmobi-backups", "cms", "2026-12-15", "edge-word-upgrades-batch3", "guides-before-1797321700836.json");
const DURABLE_DIR = join(homedir(), ".sextant", "kidsmobi-backups", "cms", "restores");

const MARK = "<!-- A-plan-batch3:answer-first+table+faq 2026-12-15 -->";

/** Only these two fields are allowed to differ between live and backup. */
const ALLOWED_DIFF = new Set(["updatedAt"]);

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

/**
 * Field-by-field diff of a live record against its backup.
 * `en` is compared per sub-key so that `en.content` is isolated.
 */
function diffRecord(live, backup) {
  const diffs = [];
  const keys = new Set([...Object.keys(live || {}), ...Object.keys(backup || {})]);
  for (const key of keys) {
    if (key === "en") {
      const enKeys = new Set([...Object.keys(live?.en || {}), ...Object.keys(backup?.en || {})]);
      for (const sub of enKeys) {
        const path = `en.${sub}`;
        if (!same(live?.en?.[sub], backup?.en?.[sub])) diffs.push(path);
      }
      continue;
    }
    if (!same(live?.[key], backup?.[key])) diffs.push(key);
  }
  return diffs;
}

async function main() {
  if (!TOKEN) { console.error("CMS_ADMIN_ALL_TOKEN is required (set -a; source ~/.sextant/kidsmobi-cms.env; set +a)."); process.exit(1); }
  if (!existsSync(BACKUP_FILE)) { console.error(`backup file not found: ${BACKUP_FILE}`); process.exit(1); }

  const raw = readFileSync(BACKUP_FILE, "utf8");
  const backupRecords = unwrap(JSON.parse(raw));
  if (!backupRecords) { console.error(`unexpected backup shape in ${BACKUP_FILE}`); process.exit(1); }

  const sha = createHash("sha256").update(raw).digest("hex");
  console.log(`backup   : ${BACKUP_FILE}`);
  console.log(`sha256   : ${sha}`);
  console.log(`records  : ${backupRecords.length}`);
  console.log(`cms base : ${API_BASE}`);

  // A backup that already carries the marker is a mid-state repair capture,
  // not the pre-change state. Refuse to restore from it.
  const markerHits = backupRecords.filter((r) => String(r?.en?.content || "").includes(MARK)).length;
  if (markerHits) {
    console.error(`\n[ABORT] backup contains the batch-3 marker in ${markerHits} record(s).`);
    console.error("This is a mid-state repair capture, not the pre-change state. Use guides-before-1797321700836.json.");
    process.exit(1);
  }

  const live = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`));
  if (!live) { console.error("[ABORT] unexpected CMS guides response shape"); process.exit(1); }
  console.log(`live CMS : ${live.length} guides\n`);

  const planned = [];
  const problems = [];

  for (const backup of backupRecords) {
    const slug = backup.slug;
    const current = live.find((x) => x.slug === slug);
    if (!current) { problems.push(`${slug}: not present in live CMS`); continue; }

    const liveBody = String(current.en?.content || "");
    const backupBody = String(backup.en?.content || "");

    if (same(liveBody, backupBody)) {
      console.log(`[same] ${slug.padEnd(36)} live body already equals backup — nothing to roll back`);
      continue;
    }

    const diffs = diffRecord(current, backup);
    const illegal = diffs.filter((d) => d !== "en.content" && !ALLOWED_DIFF.has(d));

    if (illegal.length) {
      problems.push(`${slug}: unexpected field drift since batch 3 -> ${illegal.join(", ")}`);
      continue;
    }

    // Append-only proof: the live body must still begin with the backup body.
    const head = backupBody.replace(/\s+$/, "");
    if (!liveBody.startsWith(head)) {
      problems.push(`${slug}: live body does not start with the backup body — the article was edited after batch 3, a blind restore would lose that edit`);
      continue;
    }

    const carriesMark = liveBody.includes(MARK);
    planned.push({
      slug,
      current,
      backup,
      chars: liveBody.length - backupBody.length,
      carriesMark,
    });
    console.log(
      `[plan] ${slug.padEnd(36)} -${String(liveBody.length - backupBody.length).padStart(5)} chars`
      + ` | marker ${carriesMark ? "present" : "ABSENT"}`
      + ` | diff: ${diffs.join(", ")}`,
    );
  }

  if (problems.length) {
    console.error("\nRefusing to write — unresolved problems:");
    problems.forEach((p) => console.error("  -", p));
    process.exit(1);
  }

  if (!planned.length) {
    console.log("\nNothing to roll back — every target already matches the backup.");
    return;
  }

  console.log(`\n${planned.length} record(s) eligible for rollback.`);
  console.log("NOTE: updatedAt is re-stamped by the server and cannot be restored.");
  console.log("      A restore advances lastmod for 8 URLs (4 en + 4 zh) a second time.");
  console.log("NOTE: the server's normalizeGuideRecordPayload rewrites `taxonomy`;");
  console.log("      post-write state must be diffed, never assumed.");

  if (VERIFY) { console.log("\n--verify: read-only, nothing written."); return; }
  if (!APPLY) { console.log("\nDry run — nothing written. Re-run with --apply to POST."); return; }

  mkdirSync(DURABLE_DIR, { recursive: true });
  const preFile = join(DURABLE_DIR, `guides-pre-restore-${Date.now()}.json`);
  writeFileSync(preFile, JSON.stringify(planned.map((p) => p.current), null, 2));
  console.log(`\npre-restore backup of CURRENT live state: ${preFile}`);

  let ok = 0;
  for (const { slug, current, backup } of planned) {
    const next = {
      ...current,
      en: { ...current.en, content: String(backup.en?.content || "") },
      updatedAt: new Date().toISOString(),
    };
    const saved = await request("/api/cms/guides/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!saved?.data?.saved) {
      console.error(`[FAIL] ${slug}: ${JSON.stringify(saved).slice(0, 200)}`);
      process.exitCode = 1;
      continue;
    }
    ok += 1;
    console.log(`[saved] ${slug}`);
  }
  console.log(`\nApplied ${ok}/${planned.length}. Re-reading live CMS to verify...`);

  // Read-back proof: an HTTP 200 is not evidence the content changed.
  const after = unwrap(await request(`/api/cms/guides?cb=${Date.now()}`));
  const review = [];
  for (const { slug, backup } of planned) {
    const now = after?.find((x) => x.slug === slug);
    if (!now) { console.error(`[FAIL] ${slug}: disappeared from live CMS after write`); process.exitCode = 1; continue; }
    if (!same(String(now.en?.content || ""), String(backup.en?.content || ""))) {
      console.error(`[FAIL] ${slug}: live en.content does NOT match the backup after write`);
      process.exitCode = 1;
      continue;
    }
    const drift = diffRecord(now, backup).filter((d) => d !== "en.content" && d !== "updatedAt");
    if (drift.length) review.push(`${slug}: ${drift.join(", ")}`);
    console.log(`[verified] ${slug.padEnd(36)} en.content matches backup byte-for-byte`);
  }

  if (review.length) {
    console.log("\nREVIEW — fields that differ from the backup after the write:");
    review.forEach((r) => console.log("  -", r));
    console.log("(Expected for `taxonomy` if normalizeGuideRecordPayload rewrote it. Inspect before building.)");
  }
  console.log("\nNext: full build (CMS-first) -> guards -> commit/push. Do NOT expect a front-only revert to have any effect on content.");
}

main().catch((err) => { console.error(err); process.exit(1); });
