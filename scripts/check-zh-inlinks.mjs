#!/usr/bin/env node
/**
 * Chinese guide interlink guard.
 *
 * Counts DISTINCT source pages, not raw <a> occurrences: the /zh/guides hub
 * prints each card twice, which made an earlier audit report "2 inbound" for
 * a page whose only source was that one hub. A zero or one-source page is an
 * orphan for discovery regardless of how many times the same hub mentions it.
 *
 * Checks, on the built dist:
 *   1. every /zh guide detail page carries the related-guides block;
 *   2. every link in that block is a real /zh guide page (check:links covers
 *      404s globally, this checks the language of the destination);
 *   3. every /zh guide detail page has at least two distinct inbound sources;
 *   4. the block actually emitted links (a guard that passes when the block is
 *      empty is not a guard).
 *
 * Run: npm run check:zh-inlinks   (after `npm run build`)
 */
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const DIST = resolve(process.env.CHECK_ZH_INLINKS_ROOT || "dist");
const ZH_GUIDES = join(DIST, "zh", "guides");
const HEADING = "相关中文指南";
const problems = [];
const fail = (msg) => problems.push(msg);

const walk = (dir) => {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : full.endsWith(".html") ? [full] : [];
  });
};

/** dist path -> site path, extensionless, trailing slash stripped. */
const pageUrl = (file) => {
  const rel = file.slice(DIST.length + 1).replace(/\\/g, "/");
  const url = rel.endsWith("/index.html") ? rel.slice(0, -"/index.html".length) : rel.replace(/\.html$/, "");
  return `/${url}`.replace(/\/+$/, "") || "/";
};

// /zh/guides/ also holds the five category hub directories (index.html,
// M4 2026-12-31). Those are listing pages, not articles: they carry no
// related-guides block by design, and they are the hub/category layer, not an
// orphaned detail page. Excluding them here is what keeps the detail-page
// counts (pages, blocks, orphans) about the corpus the guard was written for.
const files = walk(ZH_GUIDES).filter((file) => !file.endsWith("/index.html"));
if (!files.length) {
  console.error(JSON.stringify({ ok: false, failed: ["no /zh guide pages in dist — run npm run build first"] }, null, 2));
  process.exit(1);
}

const targetSet = new Set(files.map(pageUrl));
const inbound = new Map();
let blocks = 0;
let blockLinks = 0;
let englishInBlock = 0;

for (const file of files) {
  const from = pageUrl(file);
  const html = readFileSync(file, "utf8");
  const at = html.indexOf(HEADING);
  if (at < 0) {
    fail(`${from} has no "${HEADING}" block`);
    continue;
  }
  blocks += 1;
  // Stop at the next section so the count cannot pick up the cluster nav or
  // the footer that follow this block.
  const tail = html.slice(at, at + 4000);
  const end = tail.indexOf("<section", HEADING.length + 1);
  const segment = end > 0 ? tail.slice(0, end) : tail;
  const hrefs = [...segment.matchAll(/href="([^"#?]+)"/g)].map((m) => m[1]);
  const zhHrefs = hrefs.filter((href) => href.startsWith("/zh/"));
  if (!zhHrefs.length) fail(`${from} related-guides block emitted no Chinese links`);
  blockLinks += zhHrefs.length;
  englishInBlock += hrefs.filter((href) => href.startsWith("/guides/") || href.startsWith("/products/")).length;
  const seen = new Set();
  for (const href of [...zhHrefs, ...hrefs]) {
    const target = href.replace(/^https?:\/\/[^/]+/, "").split("#")[0].split("?")[0].replace(/\/+$/, "");
    if (!targetSet.has(target) || target === from) continue;
    seen.add(target);
  }
  for (const target of seen) {
    if (!inbound.has(target)) inbound.set(target, new Set());
    inbound.get(target).add(from);
  }
}

if (englishInBlock) fail(`${englishInBlock} English guide/product link(s) inside Chinese related-guides blocks`);
if (blockLinks < files.length * 2) {
  fail(`only ${blockLinks} related links across ${files.length} pages — expected at least 2 per page`);
}
const orphans = files.map(pageUrl).filter((url) => (inbound.get(url)?.size || 0) < 2);
if (orphans.length) {
  fail(`${orphans.length}/${files.length} Chinese guide page(s) have fewer than 2 distinct inbound sources: ${orphans.slice(0, 5).join(", ")}`);
}

const result = {
  ok: problems.length === 0,
  pages: files.length,
  blocks,
  relatedLinks: blockLinks,
  englishLinksInZhBlocks: englishInBlock,
  orphans: orphans.length,
  problems,
};
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
