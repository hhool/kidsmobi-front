/**
 * Rewrite a site origin in every spelling it can appear in, preserving spelling.
 *
 * Why this is its own module
 * --------------------------
 * The site has two independent write points for HTML — the prerender pass
 * (`prerender-pages.ts`, one file per route) and the static homepage assembler
 * (`build-static-home.mjs`). Both of them, plus the Worker's D1 sitemap, build
 * the same class of artifact from the same identity. When a rewriting rule
 * lives in two of them, they drift, and the drift is invisible until something
 * ships wrong.
 *
 * That is what happened here. Both rewriters replaced only the LITERAL origin.
 * A share intent embeds the page URL inside a query string, so the footer's
 * Facebook button shipped `https%3A%2F%2F<old-domain>%2F` on every prerendered
 * page and survived the entire domain migration — the HTML looked clean to any
 * check that grepped for the literal, and to the rewriter itself.
 *
 * Spelling must be PRESERVED, not flattened. Replacing the encoded source with
 * the literal target produces `https://new-domain%2F` — half-encoded, which is
 * a worse string than the one we started with, because a share dialog receiving
 * it gets a URL whose last segment is literally `%2F`. So each source spelling
 * maps to the target in the SAME spelling.
 *
 * Hex case matters. `encodeURIComponent` emits upper-case (%3A, %2F), and that
 * is what every generated link uses, but a hand-written or third-party link may
 * use lower-case. Both are matched, and the replacement follows the source's
 * case so the output stays internally consistent.
 *
 * The media subdomain (`https://store.<old-domain>`) is deliberately NOT
 * rewritten: it is storage, not the site, and it still serves every image. It
 * never equals the bare origin, so prefix matching cannot touch it.
 *
 * Bare hostnames are rewritten too, but ONLY as mail addresses (`local@host`).
 * The origin spellings above all start with `https`, so they could never match
 * `mailto:hello@<host>` — a published address is a different artifact from a
 * URL, and it survived the migration inside `llms.txt` long after every page
 * was clean. Restricting the rewrite to the `@` form is what keeps it from
 * touching the media subdomain or a genuine third-party hostname.
 */
export function rewriteSiteOrigin(html, from, to) {
  if (!html || from === to) return html;

  const hostOf = (origin) => {
    try { return new URL(origin).host; } catch { return null; }
  };

  const spellings = (origin) => {
    const full = encodeURIComponent(origin);          // https%3A%2F%2Fhost
    const slashes = origin.replace(":", "%3A").replace(/\//g, "%2F"); // https%3A%2F%2Fhost
    const colon = origin.replace(":", "%3A");         // https%3A//host
    return [origin, full, slashes, colon];
  };

  const fromForms = spellings(from);
  const toForms = spellings(to);

  let out = String(html);
  for (let i = 0; i < fromForms.length; i += 1) {
    const src = fromForms[i];
    const dst = toForms[i];
    if (!src || src === dst) continue;
    // Upper-case first, then lower-case; each maps to the same case variant so
    // a lower-cased link stays lower-cased instead of becoming a mixed mess.
    for (const [a, b] of [
      [src, dst],
      [src.toUpperCase(), dst.toUpperCase()],
      [src.toLowerCase(), dst.toLowerCase()],
    ]) {
      if (out.includes(a)) out = out.split(a).join(b);
    }
  }

  // Published mail addresses: `local@host`, never a bare hostname on its own.
  const fromHost = hostOf(from);
  const toHost = hostOf(to);
  if (fromHost && toHost && fromHost !== toHost) {
    for (const [a, b] of [
      [`@${fromHost}`, `@${toHost}`],
      [`@${fromHost.toUpperCase()}`, `@${toHost.toUpperCase()}`],
    ]) {
      if (out.includes(a)) out = out.split(a).join(b);
    }
  }

  return out;
}