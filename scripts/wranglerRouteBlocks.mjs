/**
 * Helpers for the generated route blocks in the Worker's wrangler.toml.
 *
 * The problem this solves
 * -----------------------
 * Two scripts write `[[routes]]` blocks into the same file:
 *
 *   sync_prune_map_to_worker.mjs    -> "# --- generated: pruned-product 301 routes"
 *   sync_redirects_to_worker.mjs    -> "# --- generated: legacy product URL routes"
 *
 * Each one finds its own block by marker and replaces everything from its start
 * marker to its end marker. That works while the blocks are siblings. It stops
 * working the moment one block ends up nested inside the other — which is what
 * happened: at some point the pruned block was inserted *before* the legacy
 * start marker while its end marker stayed after the legacy end marker, so the
 * pruned range swallowed the entire legacy block.
 *
 * From then on, every full re-generation lost the legacy routes: running prune
 * replaced lines [pruned-start .. pruned-end], which contained the legacy block,
 * and wrote back only its own routes. Route count went 200 -> 117 and the
 * retired-URL 301s quietly disappeared from the deployed routing table. Nothing
 * in `dist/` could see it, because this defect exists only in the TOML that ships
 * to Cloudflare.
 *
 * What this module does instead
 * ----------------------------
 * Ownership becomes explicit instead of positional:
 *
 *   1. every writer removes ALL known generated blocks first;
 *   2. the removed text of the *other* blocks is preserved in memory;
 *   3. the blocks are written back in the canonical order declared by
 *      GENERATED_BLOCKS, not in the order the scripts happened to run.
 *
 * Step 3 is what makes the pair of scripts idempotent. Without it, A would
 * insert itself at the top of the routes section, then B would strip A and
 * insert itself at the top, so running the pair twice would keep swapping the
 * two blocks and the file would never reach a fixed point even though no route
 * changed. With a canonical order the content converges on the second pass.
 */

/** Marker pair for each generated block, in the order they are written back. */
export const GENERATED_BLOCKS = [
  {
    id: "legacy",
    start: "# --- generated: legacy product URL routes (sync_redirects_to_worker.mjs) ---",
    end: "# --- end legacy product URL routes ---",
  },
  {
    id: "pruned",
    start: "# --- generated: pruned-product 301 routes (sync_prune_map_to_worker.mjs) ---",
    end: "# --- end pruned-product 301 routes ---",
  },
];

/**
 * Remove every generated block, returning the leftover text plus the exact text
 * of each block that was present.
 *
 * Tolerant of the nested case on purpose: if another block's start marker sits
 * between this block's start and its end marker, the range is polluted, so
 * widening to the LAST occurrence of the end marker is the only way to clear
 * the whole range. That is what repairs an already-nested file rather than
 * preserving the corruption.
 *
 * @returns {{ text: string, blocks: Record<string, string> }}
 */
export function extractGeneratedBlocks(toml) {
  let out = toml;
  const blocks = {};
  let guard = 0;
  while (guard++ < 8) {
    let removedAny = false;
    for (const { id, start, end } of GENERATED_BLOCKS) {
      const s = out.indexOf(start);
      if (s === -1) continue;
      let e = out.indexOf(end, s + start.length);
      if (e === -1) {
        throw new Error(
          `wrangler.toml has "${start}" but no "${end}" — repair that block by hand once, then re-run`,
        );
      }
      // Any other start marker before this block's own end marker means the
      // range is nested; take the last end marker to clear all of it.
      const foreignBeforeEnd = GENERATED_BLOCKS.some(
        (other) => other.id !== id && out.indexOf(other.start, s + start.length) !== -1
          && out.indexOf(other.start, s + start.length) < e,
      );
      if (foreignBeforeEnd) {
        const lastEnd = out.lastIndexOf(end);
        if (lastEnd > e) e = lastEnd;
      }
      const blockText = out.slice(s, e + end.length).replace(/\s+$/, "");
      // Keep the first-seen text; a nested block found later is the polluted
      // copy of the same block and must not overwrite the clean one.
      if (blocks[id] === undefined) blocks[id] = blockText;
      // Also swallow the block's own trailing newlines so repeated runs do not
      // accumulate blank lines.
      let stop = e + end.length;
      while (stop < out.length && (out[stop] === "\n" || out[stop] === "\r")) stop += 1;
      out = out.slice(0, s) + out.slice(stop);
      removedAny = true;
    }
    if (!removedAny) break;
  }
  return { text: out, blocks };
}

/**
 * Rewrite the generated blocks in `toml`: `updates` replaces the block(s) the
 * caller just regenerated, every other known block keeps the text it already
 * had, and the whole set is emitted in GENERATED_BLOCKS order immediately
 * before the first hand-written `[[routes]]`.
 *
 * @param {string} toml
 * @param {Record<string, string>} updates block id -> block text
 * @returns {string}
 */
export function writeGeneratedBlocks(toml, updates) {
  const { text, blocks: existing } = extractGeneratedBlocks(toml);
  const merged = {};
  for (const { id } of GENERATED_BLOCKS) {
    const next = updates[id] !== undefined ? updates[id] : existing[id];
    if (next !== undefined) merged[id] = next.replace(/\s+$/, "");
  }
  const ordered = GENERATED_BLOCKS.map(({ id }) => merged[id]).filter((b) => b !== undefined);
  if (!ordered.length) return text;

  const body = `${ordered.join("\n\n")}\n`;
  const firstRoute = text.indexOf("[[routes]]");
  if (firstRoute === -1) return `${text.replace(/\s+$/, "")}\n\n${body}`;
  const head = text.slice(0, firstRoute).replace(/\s+$/, "");
  const tail = text.slice(firstRoute);
  return `${head}\n\n${body}\n${tail}`;
}

/** Assert no duplicate `pattern = "..."` values — Cloudflare rejects them (10020). */
export function assertNoDuplicatePatterns(toml) {
  const patterns = [...toml.matchAll(/^pattern = "([^"]+)"/gm)].map(([, p]) => p);
  const dupes = patterns.filter((p, i) => patterns.indexOf(p) !== i);
  if (dupes.length) {
    throw new Error(`Duplicate route patterns in wrangler.toml: ${[...new Set(dupes)].join(", ")}`);
  }
  return patterns.length;
}