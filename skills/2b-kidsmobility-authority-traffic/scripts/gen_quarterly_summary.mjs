#!/usr/bin/env node
/**
 * Deterministic public-spec benchmark field table + citation snippet generator.
 *
 * Input: a JSON array (or { rows: [...] }) of public specification records.
 * Nothing is inferred or invented: missing fields are counted as missing, and
 * only observed field values are summarised.
 *
 * Usage:
 *   node gen_quarterly_summary.mjs --input snapshot.json --quarter 2026Q4 \
 *     --category kids-bike --collected 2026-12-29 \
 *     --anchor https://kidstravellab.com/benchmarks/2026q4-kids-bike/#summary
 */
import { readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const get = (flag, fallback = "") => {
  const i = argv.indexOf(flag);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const input = get("--input");
const quarter = get("--quarter");
const category = get("--category");
const collected = get("--collected");
const anchor = get("--anchor");
const brand = get("--brand", "KidsTravelLab");

if (!input || !quarter || !category || !collected || !anchor) {
  console.error("Required: --input --quarter --category --collected --anchor");
  process.exit(2);
}

const raw = JSON.parse(readFileSync(input, "utf8"));
const rows = Array.isArray(raw) ? raw : Array.isArray(raw.rows) ? raw.rows : null;
if (!rows || rows.length === 0) {
  console.error("Input must be a non-empty JSON array or { rows: [...] }");
  process.exit(2);
}

const FIELDS = [
  ["weight", "Vehicle weight"],
  ["brakeType", "Brake type"],
  ["leverReachMm", "Brake lever grip reach (mm)"],
  ["loadLimit", "Load limit"],
  ["wheelDiameter", "Wheel diameter"],
  ["batteryProtection", "Battery protection disclosure"],
  ["parentalRemoteOverride", "Parental remote override disclosure"],
  ["recallRecord", "Public recall record"],
];

const summary = FIELDS.map(([key, label]) => {
  let present = 0;
  const values = new Map();
  for (const row of rows) {
    const v = row?.[key];
    if (v === undefined || v === null || v === "") continue;
    present += 1;
    const s = String(v);
    values.set(s, (values.get(s) || 0) + 1);
  }
  const top = [...values.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return {
    field: key,
    label,
    n: rows.length,
    present,
    missing: rows.length - present,
    observed_values: top.map(([value, count]) => ({ value, count })),
  };
});

const citation = `${brand} (${collected}). ${quarter} Public Specification Benchmark: ${category} (n=${rows.length}). Based on published specifications and public recall records, not laboratory measurements. ${anchor}`;

console.log(
  JSON.stringify(
    {
      ok: true,
      evidence_boundary: "Based on published specifications and public recall records; not laboratory measurements.",
      quarter,
      category,
      collected,
      sample_size: rows.length,
      anchor,
      fields: summary,
      citation_snippet: citation,
    },
    null,
    2,
  ),
);
