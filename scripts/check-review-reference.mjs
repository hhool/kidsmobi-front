/**
 * Regression guard: review → catalogue reference resolution must be
 * deterministic across the two catalogues the SPA can see.
 *
 * The hydrated Evenflo review page (2027-01-01) quoted the retired duplicate
 * `B08316HK9P` ($296.99, 4.4) from the Worker v2 fallback instead of the prune
 * survivor `stroller-b08316k3lg` ($349.99, 4.51) the prerender used, because
 * the resolver tail-matched each candidate before exact-matching the next.
 * Exact matches must be exhausted over ALL candidates before any tail match.
 *
 * Runs the real TypeScript module through tsx, against the CMS snapshot plus a
 * synthetic bare-ASIN worker row (the shape that caused the regression).
 *
 * Usage: node scripts/check-review-reference.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

const script = `
import { readFileSync } from "node:fs";
import { resolveReviewReferenceProduct, reviewReferenceCandidates } from "../src/lib/reviewProductReference";

const snapshotPath = process.argv[2];
const products = JSON.parse(readFileSync(snapshotPath, "utf8"));

const failures = [];
const expect = (name, cond, detail) => { if (!cond) failures.push(name + " — " + detail); };

// 1. Prune survivor wins over a bare-ASIN duplicate present in the list.
const workerDup = { id: "B08316HK9P", name: "Evenflo Pivot NXT (Latte Tan)", categoryId: "stroller", price: 296.99 };
const survivor = products.find((p) => p.id === "stroller-b08316k3lg");
expect("survivor exists in snapshot", Boolean(survivor), "stroller-b08316k3lg missing");
const picked = resolveReviewReferenceProduct("stroller-b08316hk9p", [...products, workerDup]);
expect(
  "prune survivor beats bare-ASIN duplicate",
  picked && picked.id === "stroller-b08316k3lg",
  "got " + (picked && picked.id)
);
expect("candidates order", JSON.stringify(reviewReferenceCandidates("stroller-b08316hk9p")) === JSON.stringify(["stroller-b08316hk9p", "stroller-b08316k3lg"]), "unexpected candidates");

// 2. Existing behaviour preserved: explicit alias + bare ASIN reference.
const utv = resolveReviewReferenceProduct("B0G5KD8BTZ", products);
expect("explicit alias resolves", utv && utv.id === "electric_vehicles-b0fwkk3jxx", "got " + (utv && utv.id));

// 3. Unresolvable references stay unresolved (no fabricated product).
const turb = resolveReviewReferenceProduct("B0BDRKG478", products);
expect("unknown reference stays unresolved", turb === null, "got " + (turb && turb.id));

// 4. Category-inconsistent record never attaches (Exclusky helmet row under a WEIZE reference).
const helmet = resolveReviewReferenceProduct("kids_pull_along_wagons-B00L5LDWP8", products);
expect("category-inconsistent record rejected", !helmet || !/electric_vehicles-b07cjv1975/i.test(String(helmet.id)), "got " + (helmet && helmet.id));

console.log(JSON.stringify({ ok: failures.length === 0, failures }, null, 2));
process.exit(failures.length === 0 ? 0 : 1);
`;

const tmp = resolve(process.cwd(), "scripts", ".tmp-check-review-reference.mts");
import { writeFileSync, unlinkSync } from "node:fs";
writeFileSync(tmp, script);
let code = 0;
try {
  const out = execFileSync("npx", ["tsx", tmp, resolve(process.cwd(), "scripts/cms-snapshots/products.json")], {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  process.stdout.write(out);
} catch (error) {
  code = error.status || 1;
  process.stdout.write(String(error.stdout || ""));
  process.stderr.write(String(error.stderr || ""));
} finally {
  try { unlinkSync(tmp); } catch {}
}
process.exit(code);
