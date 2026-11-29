import { readFileSync } from 'fs';
import { resolve } from 'path';

// Default to the authored source assets. For a migrated/rebranded build, point
// CHECK_SEO_ASSETS_ROOT=dist to validate the rewritten files actually shipped.
//
// The two origin assertions below depend on WHICH root is being read, because
// the two roots are at different stages of the same pipeline:
//
//   public/  is the AUTHORED source. Its robots.txt and sitemap.xml carry the
//            legacy origin on purpose - that literal is the anchor the prerender
//            rewrite keys on (applySiteOriginToHtml). Demanding the migrated
//            origin here asks the source to pre-apply a rewrite that runs later,
//            and the only way to satisfy it is to delete the anchor the rewrite
//            needs.
//   dist/    is the SHIPPED artifact, after the rewrite. Here the migrated
//            origin is exactly what must be present, and a legacy origin is a
//            shipped bug.
//
// So the expectations are stage-aware rather than absolute. Everything else in
// this file is stage-neutral and is asserted identically against both roots.
const assetsRoot = process.env.CHECK_SEO_ASSETS_ROOT || 'public';
const root = resolve(process.cwd(), assetsRoot);
const readingBuilt = assetsRoot !== 'public';
const robots = readFileSync(resolve(root, 'robots.txt'), 'utf8');
const sitemap = readFileSync(resolve(root, 'sitemap.xml'), 'utf8');
const redirects = readFileSync(resolve(root, '_redirects'), 'utf8');
const expectedSiteBase = (process.env.SEO_SITE_BASE_URL || 'https://kidstravellab.com').replace(/\/+$/, '');
// The origin the authored source is expected to carry. Kept in lockstep with
// DEFAULT_ORIGIN in scripts/prerender-pages.ts by an assertion at the bottom of
// this file: if the rewrite anchor moves, this constant must move with it.
const SOURCE_ANCHOR_ORIGIN = 'https://balancebiketoddler.com';
const originIn = (text) => (text.match(/https?:\/\/[a-z0-9.-]+/i) || [])[0] || '';

const required = [
  {
    name: 'robots-core',
    ok: robots.includes('User-agent: *') && robots.includes('Allow: /') && robots.includes('Sitemap:'),
    detail: 'robots.txt must include User-agent, Allow and Sitemap lines',
  },
  {
    // Absolute sitemap URLs are valid per the sitemaps protocol and match the
    // production setup (robots.txt is authored with the absolute URL).
    //
    // Authored source: the Sitemap: line must point at the anchor origin. The
    // prerender rewrites it, and it can only rewrite what is there - an empty
    // or relative directive ships a robots.txt with no sitemap at all.
    // Shipped artifact: it must point at the live origin.
    name: 'robots-sitemap-absolute',
    ok: robots.includes(
      `Sitemap: ${readingBuilt ? expectedSiteBase : SOURCE_ANCHOR_ORIGIN}/sitemap.xml`,
    ),
    detail: `robots.txt should reference ${readingBuilt ? expectedSiteBase : SOURCE_ANCHOR_ORIGIN}/sitemap.xml (reading ${assetsRoot}, ${readingBuilt ? 'post-rewrite' : 'pre-rewrite'})`,
  },
  {
    name: 'sitemap-xml-core',
    ok: sitemap.includes('<urlset') && sitemap.includes('<loc>'),
    detail: 'sitemap.xml must include urlset and at least one loc',
  },
  {
    // Same stage split. The authored sitemap is a stub the prerender replaces
    // wholesale, so its URLs are on the anchor origin; the shipped sitemap must
    // be on the live origin. Asserting the live origin against the stub was the
    // check whose "fix" would have been to hand-edit a file that is overwritten.
    name: 'sitemap-site-domain',
    ok: readingBuilt
      ? sitemap.includes(expectedSiteBase)
      : sitemap.includes(SOURCE_ANCHOR_ORIGIN) && !sitemap.includes(`${expectedSiteBase}/`),
    detail: readingBuilt
      ? `sitemap.xml must contain expected site base: ${expectedSiteBase}`
      : `the authored sitemap stub must be on the rewrite anchor ${SOURCE_ANCHOR_ORIGIN} (the prerender replaces it; a file already on ${expectedSiteBase} means the anchor was hand-edited away)`,
  },
  {
    name: 'sitemap-no-worker-domain',
    ok: !sitemap.includes('.workers.dev'),
    detail: 'sitemap.xml must not reference workers.dev domains',
  },
  {
    // robots.txt is a static Pages asset and sitemap.xml is served by the
    // Worker route on the apex host — neither needs a _redirects rule.
    name: 'redirects-api-passthrough',
    ok: redirects.includes('/api/* '),
    detail: '_redirects must include the /api/* passthrough rule',
  },
  {
    // There is no SPA prefix block any more, on purpose. A wildcard rewrite
    // takes precedence over Pages' static asset tree, so `/products/* / 200`
    // served the homepage shell for all 181 prerendered product pages (plus
    // guides, reviews, news and transparency): 255 of 269 sitemap URLs shipped
    // the homepage title with a homepage canonical. This check used to demand
    // exactly that block — first with /index.html targets (which Pages drops
    // silently, so the block was dead), then with "/" targets (which made it
    // live and shadowed the prerendered pages). A guard can be the bug.
    //
    // What must hold instead: the bare app roots — SPA-only routes with
    // no prerendered sibling — each keep an exact rewrite to "/" in BOTH URL
    // forms (Pages matches the source exactly, so the no-slash rule alone
    // leaves "/compare/" 404ing), and no wildcard rule targets a static path.
    // The "/index.html" target is not acceptable here either: an exact rule
    // with that target 308-redirects to "/" and loses the path (verified live
    // 2026-10-21 — the roots shipped that shape and /compare answered 308 -> /
    // while /compare/ answered 404).
    name: 'redirects-bare-roots-rewritten',
    // /auth graduated to a real prerendered page (scripts/prerender-pages.ts)
    // on 2026-11-07, so it is no longer a bare root and must NOT carry a
    // rewrite — that exact rule shadowed auth.html and served the homepage
    // shell (see redirects-bare-roots-covered in check-redirects.mjs). This
    // assertion kept demanding the rule afterwards, so it failed against the
    // correct file and hid the real cause of the failures it reported.
    ok: ['/compare', '/search', '/transparency'].every(
      (root) =>
        redirects.includes(`${root} / 200`) && redirects.includes(`${root}/ / 200`),
    ),
    detail: '_redirects must rewrite each bare app root (/compare /search /transparency) to "/" with an exact rule in both the no-slash and trailing-slash forms',
  },
  {
    // The other half of the same lesson: a wildcard rule must never target a
    // static path, because the rewrite shadows every prerendered page under
    // that prefix. Redirects to another origin (/api/*) are fine.
    //
    // A wildcard REDIRECT (301/302/307/308) is exempt, for the same reason
    // check-redirects.mjs exempts it: Pages applies a rewrite before the static
    // asset tree, but a redirect only returns a Location header — it cannot
    // shadow a file. The partial-bilingual /zh/<section>/* rules are exactly
    // this shape, and this assertion used to fail them (it did not look at the
    // status code), which is how two guards ended up disagreeing about a file
    // that was correct on both counts.
    name: 'redirects-no-wildcard-static-target',
    ok: !redirects
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .some((line) => {
        const [source, target, status = ''] = line.split(/\s+/);
        const isRedirect = /^30[1278]$/.test(status);
        return source.includes('*') && !isRedirect && !/^https?:\/\//i.test(target || '');
      }),
    detail: '_redirects must not rewrite a wildcard source to a static path — it shadows every prerendered page under that prefix',
  },
  {
    // Comment-only mentions must not trip this check, hence the line-based scan.
    name: 'redirects-no-global-catchall',
    ok: !redirects
      .split('\n')
      .map((line) => line.trim())
      .some((line) => line === '/* /index.html 200' || line === '/* / 200'),
    detail: '_redirects must not contain the global /* /index.html 200 catch-all',
  },
];

// The rewrite anchor is declared in TWO places: SOURCE_ANCHOR_ORIGIN above and
// DEFAULT_ORIGIN inside scripts/prerender-pages.ts. If those drift, this file
// happily validates a robots.txt that the rewriter will never rewrite (it looks
// for the other literal), and the migration silently ships the old domain. So
// the two are asserted equal rather than trusted - read from the rewriter's own
// source, not from a second copy of the value.
{
  const rewriter = readFileSync(resolve(process.cwd(), 'scripts/prerender-pages.ts'), 'utf8');
  const declared = (/const DEFAULT_ORIGIN = "([^"]+)";/.exec(rewriter) || [])[1] || '';
  required.push({
    name: 'rewrite-anchor-in-lockstep',
    ok: declared === SOURCE_ANCHOR_ORIGIN,
    detail: `this check anchors on ${SOURCE_ANCHOR_ORIGIN} but scripts/prerender-pages.ts declares DEFAULT_ORIGIN="${declared || '(missing)'}" - the two must be the same literal or the rewrite never fires`,
  });
}

const failed = required.filter((item) => !item.ok);
if (failed.length > 0) {
  console.error(
    JSON.stringify(
      {
        ok: false,
        failed: failed.map((item) => ({ name: item.name, detail: item.detail })),
      },
      null,
      2,
    ),
  );
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      checked: required.map((item) => item.name),
      expectedSiteBase,
    },
    null,
    2,
  ),
);
