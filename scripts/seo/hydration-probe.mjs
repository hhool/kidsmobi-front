// Hydration probe: the one failure class curl-based checks cannot see.
//
// The prerender pipeline generates static HTML from the data modules and never
// renders the React components, so a component that throws at render time
// (e.g. a React.lazy target without a default export — React #306) ships a
// perfect static page and a blank "Page Recovery Mode" after hydration. tsc
// passes, the build passes, every fetch-based guard passes. Only a browser
// catches it.
//
// This probe loads a curated route set in a real browser and fails if any page
// shows the recovery boundary, throws a pageerror, or publishes a
// <meta name="keywords"> that disagrees with the prerendered HTML (blanked by
// hydration, or resolved from a different source — both invisible to curl).
// Playwright is imported dynamically so the script can name the reason it did
// not run instead of dying inside an import. It does NOT degrade to a silent
// exit 0: since 2026-12-04 a run that could not start is a FAILURE, because a
// probe whose success is proportional to its own brokenness is worse than no
// probe at all. HYDRATION_ALLOW_SKIP=1 restores the old skip, loudly, for a
// machine that genuinely has no browser.
//
// Usage: node scripts/seo/hydration-probe.mjs
// Env: SEO_SITE_BASE_URL (falls back to config.mjs SITE_BASE)
//      CHROME_PATH (defaults to the system Chrome on Windows)
//      HYDRATION_ALLOW_SKIP=1 (a no-run exits 0 instead of 1)

import { SITE_BASE } from './config.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Curated route set: all Plan-B asset pages + main routes that render the
// same lazy component tree. Extend when new asset pages ship.
const ROUTES = [
  '/',
  '/products/balance-bikes/',
  '/products/strollers/',
  '/products/kids-bikes/',
  '/products/kids-scooters/',
  '/products/electric-cars/',
  '/products/kids-tricycles/',
  '/products/kids-wagons/',
  '/products/kids-playards/',
  '/products/kids-ride-ons/',
  '/news',
  '/guides',
  '/reviews',
  // 2026-12-31: review detail pages whose catalogue reference resolves to a
  // prune survivor / explicit alias (Evenflo, First Ride UTV, Mompush) and
  // the two whose reference resolves to nothing (Graco TurboBooster, WEIZE
  // helmet). The SPA once dropped a published-but-unresolvable review from
  // its visible list, so the hydrated detail route silently fell back to the
  // hub while the prerendered page showed the review. These routes keep the
  // hydrated detail view, its FAQ and its JSON-LD honest for both classes.
  '/reviews/single/mompush-lithe-v2-lightweight-travel-stroller-snack-tray',
  '/reviews/single/graco-turbobooster-20-backless-booster-car-seat-review',
  '/reviews/single/first-ride-on-36v-2-seater-kids-ride-on-utv-review',
  '/reviews/single/weize-kids-bikes-helmet-review',
  '/reviews/single/evenflo-pivot-nxt-travel-system-review-with-litemax-infant',
  '/reviews/single/radio-flyer-mini-classic-wagon-review-for-kids',
  '/products/kids-tricycles/kids_tricycles-b0cpscbgh4',
  '/balance-bike-size-chart/',
  '/kids-bike-size-chart/',
  '/balance-bike-safety-standards/',
  '/balance-bike-weight/',
  '/balance-bike-stability/',
  '/balance-bike-by-age/',
  '/kids-bike-by-age/',
  '/kids-bike-price/',
  '/kids-bike-safety-standards/',
  '/kids-bike-weight/',
  '/kids-bike-stability/',
  '/kids-bike-what-buyers-say/',
  '/kids-bike-recalls/',
  '/kids-scooter-wheels/',
  '/kids-scooter-size/',
  '/kids-scooter-weight/',
  '/kids-scooter-price/',
  '/kids-scooter-by-age/',
  '/kids-scooter-safety-standards/',
  '/kids-scooter-what-buyers-say/',
  '/kids-scooter-recalls/',
  '/kids-ride-on-voltage/',
  '/kids-ride-on-weight/',
  '/kids-ride-on-size/',
  '/kids-ride-on-price/',
  '/kids-ride-on-by-age/',
  '/kids-ride-on-safety-standards/',
  '/kids-ride-on-what-buyers-say/',
  '/kids-ride-on-recalls/',
  '/kids-tricycle-size-chart/',
  '/kids-tricycle-by-age/',
  '/kids-tricycle-price/',
  '/kids-tricycle-weight/',
  '/kids-tricycle-types/',
  '/kids-tricycle-safety-standards/',
  '/kids-tricycle-what-buyers-say/',
  '/kids-tricycle-recalls/',
  '/kids-stroller-size-chart/',
  '/kids-stroller-by-age/',
  '/kids-stroller-price/',
  '/kids-stroller-weight/',
  '/kids-stroller-types/',
  '/kids-stroller-safety-standards/',
  '/kids-stroller-what-buyers-say/',
  '/kids-stroller-recalls/',
  '/balance-bike-what-buyers-say/',
  '/balance-bike-budget/',
  '/guides/risk/balance-bike-recall-record',
  '/transparency/privacy-policy/',
  // Guides topic indexes (2026-10-19: 5 new topic pages went live with the
  // 10-article batch). Channel routes hydrate onto prerendered HTML and must
  // keep their own TDK — the SPA-overwrite bug class this probe guards.
  '/guides/beginner',
  '/guides/budget',
  '/guides/scenario',
  '/guides/risk',
  '/guides/maintenance',
  '/guides/special',
  // Article detail pages from the same batch.
  '/guides/budget/balance-bike-price-tiers',
  '/guides/beginner/balance-bike-vs-training-wheels',
  '/guides/scenario/where-to-ride-balance-bike',
  '/guides/risk/balance-bike-safety-checks',
  '/guides/maintenance/balance-bike-maintenance',
  '/guides/special/balance-bikes-extra-support',
  '/news/science/balance-bike-research',
  '/news/industry/ride-on-safety-standards-2026',
  '/news/new_product/new-balance-bikes-2026',
  '/news/brand_news/balance-bike-brand-news-october-2026',
  // 2026-10-20 footer-column batch — the four CMS guides that back the
  // footer's Sizing & Buying Guide column.
  '/guides/beginner/balance-bike-size-chart',
  '/guides/beginner/balance-bike-weight',
  '/guides/risk/balance-bike-safety-standards',
  '/guides/risk/balance-bike-recalls',
  // 2026-10-20 reference-cluster batch — the three guides that take the block
  // to 8/8 CMS-backed cards.
  '/guides/beginner/balance-bike-by-age',
  '/guides/beginner/balance-bike-what-buyers-say',
  // 2026-12-04: the rewrote-from-data size chart. It is the first guide whose
  // body carries pipe tables and standalone figures, and the first whose
  // FAQPage node is parsed out of that body — three things the prerender can
  // emit and the hydrated SPA can drop (the SPA re-renders from the CMS record,
  // not from the static HTML). If the markdown-subset renderer ever diverges
  // again, this route is where it shows up as a missing <table>, a literal
  // "![alt](url)" or a FAQPage node with no questions.
  '/guides/beginner/kids-bike-size-chart',
  // 2026-11-13 (S4): /guides/scenario/balance-bike-stability was REMOVED from
  // this list. The page was retired into /balance-bike-stability/ (two
  // self-canonical URLs answering "stable track balance bike"), and the probe
  // must not keep fetching a URL that now 301s. The asset page it redirects to
  // is probed separately, in ASSET_PAGES above.
  // 2026-10-22 A2 batch — the industry article backing the /news hub keyword
  // "electric dirt bike for kids".
  '/news/industry/electric-dirt-bikes-for-kids',
  // 2026-10-24 /zh edition — the Chinese hubs and a sample of Chinese detail
  // pages. The language used to be client state, so these URLs are new; the
  // probe asserts the hydrated page keeps the Chinese h1 (the prerendered
  // Chinese TDK must survive hydration) and does not fall back to English.
  '/zh/guides',
  '/zh/news',
  '/zh/guides/beginner/stroller-travel-airplane',
  '/zh/guides/beginner/balance-bike-size-chart',
  '/zh/news/industry/electric-dirt-bikes-for-kids',
  // 2026-11-24 category axis (R47) + batch-2 balance fill. The 35 composite
  // pages and 5 category hubs are exactly the class of page whose header is
  // written by a SPA branch that can silently disagree with the prerender —
  // the three defects R47 shipped (title overwritten by the category block,
  // thin-page robots read from the live DOM, duplicated hreflang nodes) were
  // ALL invisible to the static guards and visible only here. Sampling one
  // hub, one indexable composite, one thin composite and one ZH composite
  // keeps the probe representative without fetching 40 pages per run:
  // The 2026-11-24 sample said 1327 words; the hub has grown since with the
  // category navigation blocks. The point is only that the hub keeps its own
  // TDK, not that the count is pinned.
  //   - /guides/balance-bike/scenario/ : composite sitting EXACTLY ON the
  //     threshold (4 articles since the 2026-12-31 audit raised
  //     COMPOSITE_INDEX_THRESHOLD from 3 to 4), so it is index,follow — the
  //     boundary case, where an off-by-one in the threshold comparison shows.
  //   - /guides/kids-scooter/scenario/ : still below the threshold (3), so the
  //     hydrated page must KEEP noindex,follow with a SELF canonical.
  //     This entry used to point at /guides/kids-scooter/beginner/, which was
  //     thin until batch 4 took scooter beginner to 3 and flipped it to
  //     index,follow — the assertion then described the opposite of the truth.
  //     At threshold 4 every scooter composite is back to noindex.
//     That is the hazard of pinning a build-time count: the number moves with
//     content, so the sample must be chosen to stay thin, not chosen once.
//     2026-12-31 audit M2: 117 published guides, 31 of 35 combinations hold
//     exactly 3 articles and are now noindex,follow (the page still exists,
//     self-canonical, dropped from the sitemap). Only four combinations reach
//     the threshold: stroller/scenario (9), balance-bike/beginner (6),
//     stroller/best (5), balance-bike/scenario (4).
  //   - /zh/guides/best/best-balance-bike-for-2-year-olds : a Chinese article
  //     from batch 2. NOTE: the category axis is EN + (since the 2026-12-31
  //     audit M4) the five zh category hubs at /zh/guides/<cat>/ — the zh
  //     topic axis /zh/guides/<topic>/<slug> is unchanged and there is still
  //     no /zh/guides/<cat>/<topic>/ composite page.
  '/guides/stroller/',
  '/guides/balance-bike/scenario/',
  //   - /guides/balance-bike/best/ : 3 articles, below threshold 4 => noindex.
  //     It flipped to index when batch 2 took it to 3 at threshold 3; the
  //     audit's threshold raise flipped it back. Kept as a thin sample.
  '/guides/balance-bike/best/',
  //   - /guides/kids-electric-car/beginner/ : the other thin sample (3).
  '/guides/kids-electric-car/beginner/',
  '/guides/kids-scooter/scenario/',
  // 2026-12-31 audit M4: the five Chinese category hubs. All five are probed:
  // one with a full deck (stroller, 9 zh articles at /zh/guides/<topic>/<slug>)
  // and one whose zh cards all exist but whose EN composite is thin
  // (balance-bike), plus the other three. A 2027-01-01 live probe caught that
  // only the first two were covered and that both failed — the generated zh
  // manifest stored these entries with a trailing slash while the lookup
  // normalized the slash away, so hasZhVariant() answered false and the SPA
  // rewrote an indexable hub to "页面未找到" + noindex,nofollow. Adding the
  // remaining three is what keeps that hole closed.
  '/zh/guides/stroller/',
  '/zh/guides/balance-bike/',
  '/zh/guides/kids-bikes/',
  '/zh/guides/kids-electric-car/',
  '/zh/guides/kids-scooter/',
  '/zh/guides/best/best-balance-bike-for-2-year-olds',
  // Batch 4 articles — the newest prerendered detail pages, one per category,
  // each carrying a Chinese edition and a cover from the tight scooter budget.
  '/guides/scenario/kids-ride-on-gift-prep',
  '/guides/risk/kids-scooter-brake-reach',
  // 2026-12-04: the stroller travel-system roundup, plus its Chinese edition.
  //
  // The same class as the size chart above, but with an extra hazard the size
  // chart does not have: this body is the site's densest markdown — a 7x8 pipe
  // table, two standalone figures, a 5-item ordered list and a FAQ block parsed
  // out of that body — inside a category axis route that the SPA resolves from
  // the CMS record rather than from the prerendered HTML. Both halves must be
  // probed. The EN route exercises "does the hydrated renderer keep the table,
  // figures, list and FAQ"; the ZH route additionally exercises
  // sanitizeGuideTextForZh, which must leave the body byte-identical or the SPA
  // silently renders a shorter article than the crawler indexed.
  //
  // The ZH path here is /zh/guides/best/<slug>, NOT /zh/guides/stroller/best/:
  // the category axis is EN-only (see the note above), so the first draft of
  // this entry would have pointed at a 404 in exactly the way that note warns
  // about.
  '/guides/best/best-stroller-travel-systems-2026',
  '/zh/guides/best/best-stroller-travel-systems-2026',
];

// ROBOTS: THE INVARIANT IS EQUALITY WITH THE PRERENDER, NOT A PINNED VALUE.
//
// Composite pages are noindex below COMPOSITE_INDEX_THRESHOLD (4 since the
// 2026-12-31 audit raised it from 3; 3 of the 35 combinations it would have
// promoted hold 3 articles each) and indexable at or above it. That count
// lives in src/lib/guidesCategoryTopic.ts and is applied at BUILD time, so
// the hydrated page inherits a decision it cannot recompute — it must keep
// whatever the prerender wrote, and the probe's job is to catch a hydration
// that overwrites robots with a default.
//
// This list used to be a hard-coded route -> expected-value table, and it went
// wrong exactly the way a hard-coded count always goes wrong: it pinned
// /guides/kids-scooter/beginner/ as noindex, batch 4 took that combination to 3
// articles and flipped it to index,follow, and the assertion then described the
// OPPOSITE of the correct behaviour. Nothing failed — a guard that is confidently
// wrong is worse than no guard, because it also has to be re-edited every batch.
//
// So the comparison is now derived: for every probed route, the hydrated robots
// must equal the robots the prerendered HTML served. That is the actual
// invariant, it needs no maintenance, and it binds on all 94 routes instead of
// four. Coverage is asserted separately, at the end of the run: the probed set
// must contain at least one route the build marked indexable AND at least one
// it marked noindex, otherwise "every page agrees with itself" would be true of
// a run that never visited a thin composite. That check reads the static side,
// so it stays true both before and after a batch flips a combination.

// Every hub must still link its own topic indexes AFTER hydration. The
// prerendered hub HTML is not enough: everything it emits lives inside #root,
// which React replaces on mount, so a link that only exists in the prerender
// is gone from the DOM a JS-running crawler actually reads. /guides shipped
// exactly that bug (2026-10-22): the prerender linked one of six topic
// indexes, and the hydrated page linked none.
const HUB_TOPIC_CHILDREN = {
  '/guides': [
    '/guides/beginner',
    '/guides/scenario',
    '/guides/budget',
    '/guides/risk',
    '/guides/special',
    '/guides/maintenance',
  ],
  '/news': ['/news/brand_news', '/news/industry', '/news/new_product', '/news/science'],
  '/reviews': ['/reviews/compare', '/reviews/single'],
};

// Plan-B asset pages: each one is a single route whose whole body must render
// inside the SPA viewport. The 2026-10-23 bug shipped all eight kids-scooter
// pages with a correct static HTML and an EMPTY <main> after hydration (the
// route dispatch produced a doubled tab name, so no JSX branch matched). The
// probe printed "h1: (none)" and still exited 0 — nothing asserted that the
// page had a heading at all. These routes now carry a hard assertion.
const ASSET_ROUTE_RE = /^\/(balance-bike|kids-bike|kids-scooter|kids-ride-on|kids-tricycle|kids-stroller)-[a-z-]+\/$/;

const base = process.env.SEO_SITE_BASE_URL || SITE_BASE;
const EXPECT_BRAND = process.env.SITE_BRAND || 'BalanceBikeToddler';
const LEGACY_BRAND = 'BalanceBikeToddler';

// Probing a loopback preview server is a different contract from probing
// production, and the robots assertion has to know which one it is in — see the
// comment at the assertion. Deliberately does NOT try to spoof the production
// hostname: balancebiketoddler.com is in Chrome's HSTS preload list, so a
// browser asked for http://balancebiketoddler.com:4173 upgrades to https on
// that port and never reaches the preview server at all.
const isLoopback = /^(https?:\/\/)?(127\.0\.0\.1|localhost)(:\d+)?/i.test(base);

// WHICH BROWSER, AND WHY "SKIP" HAD TO STOP BEING SILENT.
//
// `npm run check:hydration` returned EXIT=0 on this machine for months while
// checking nothing: playwright was installed, but its bundled Chromium was
// missing, so launch() threw, the probe printed SKIP and exited 0. That is the
// one failure mode a guard must never have — it reports success in proportion
// to its own brokenness. Measured 2026-12-04: the run "passed" in 12ms.
//
// The cause is version skew, not a missing install. Playwright 1.62.1 ships
// Chromium revision 1234 (Chrome 151) and refuses to install it on macOS 12
// ("Playwright does not support chromium on mac12"); the cache held revision
// 1148 (Chromium 131) from an older Playwright. `npx playwright install
// chromium` therefore cannot fix this host, but the already-present browser
// drives fine under the new Playwright — verified launching, navigating to a
// live route and reading the hydrated h1.
//
// So candidates are tried in order, and the FIRST THAT LAUNCHES is used:
// CHROME_PATH (explicit override, unchanged), then the system Chrome, then any
// Chromium already in the Playwright cache. Nothing is downloaded.
//
// And the verdict: a run that could not start is a FAILURE by default.
//
// The variable flipped direction on 2026-12-04. It used to be opt-in
// (`HYDRATION_REQUIRE_BROWSER=1`), which put the burden of remembering on every
// caller: CI set it, nothing else did, and the maintainer's own machine spent
// months reporting "check:hydration OK" in 12ms without opening a page. The
// default is the one that runs when nobody is thinking about it, so the default
// has to be the honest one.
//
//   unset            -> a browser is REQUIRED; no browser exits 1.
//   HYDRATION_ALLOW_SKIP=1 -> old behaviour (exit 0, printed loudly as a skip).
//                       For a contributor machine with no browser at all — an
//                       explicit, searchable choice rather than a silent default.
//   HYDRATION_REQUIRE_BROWSER=1 -> still honoured (force-require), so existing
//                       CI lines and muscle memory keep working.
const REQUIRE_BROWSER =
  !['1', 'true', 'yes'].includes(String(process.env.HYDRATION_ALLOW_SKIP || '').toLowerCase()) ||
  ['1', 'true', 'yes'].includes(String(process.env.HYDRATION_REQUIRE_BROWSER || '').toLowerCase());

function browserCandidates() {
  if (process.env.CHROME_PATH) return [process.env.CHROME_PATH];
  const found = [];
  if (process.platform === 'win32') {
    found.push('C:/Program Files/Google/Chrome/Application/chrome.exe');
    found.push('C:/Program Files (x86)/Google/Chrome/Application/chrome.exe');
  } else if (process.platform === 'darwin') {
    found.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    found.push('/Applications/Chromium.app/Contents/MacOS/Chromium');
    // Playwright's own cache, any revision the host already has. Sorted
    // descending so the newest cached build wins, and only built binaries are
    // considered (the directory exists only after a successful install).
    try {
      const cache = join(process.env.HOME || '', 'Library/Caches/ms-playwright');
      for (const dir of readdirSync(cache).sort().reverse()) {
        if (!/^chromium-\d+$/.test(dir)) continue;
        found.push(join(cache, dir, 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'));
      }
    } catch {
      // No cache directory: not an error, just one fewer candidate.
    }
  } else {
    found.push('/usr/bin/google-chrome');
    found.push('/usr/bin/chromium');
    found.push('/usr/bin/chromium-browser');
  }
  return found;
}

// THE robots ASSERTION DEPENDS ON WHERE THE PROBE IS POINTED.
//
// isNonProductionHostname() in App.tsx forces robots to noindex on `localhost`
// and `127.0.0.1` — deliberately, so a dev server can never be indexed. CI
// serves dist from 127.0.0.1, so every route hydrates as noindex while the
// prerender wrote index,follow, and the two sides can never agree locally.
//
// The previous code compared them with .includes("index,follow"), and that
// substring is CONTAINED IN "noindex,follow,max-image-preview:large". Every
// route passed, every run, asserting nothing — the four-route expectation
// table was the only thing that ever bound, and it went stale the moment a
// content batch flipped a composite.
//
// So the assertion splits by target (see the assertion site): loopback asserts
// the dev-host noindex rule, production asserts exact equality with the
// prerender. Both are real properties; neither can pass vacuously.
//
// Spoofing the production hostname against a loopback server was tried and
// does not work: balancebiketoddler.com is in Chrome's HSTS preload list, so
// http://balancebiketoddler.com:4173 is upgraded to https on that port and
// never reaches the preview server.
//
function skipUnlessRequired(why) {
  // A run that did not happen is not a pass. Say which one it is, name the
  // places that were tried, and let the caller decide whether that is fatal.
  console.log(`hydration-probe DID NOT RUN — ${why}`);
  if (REQUIRE_BROWSER) {
    console.log(
      'A browser is required by default, so a run that could not start is a FAILURE. ' +
        'Set HYDRATION_ALLOW_SKIP=1 only on a machine that genuinely has no browser — ' +
        'and read that as "not checked", never as "passed".',
    );
    process.exit(1);
  }
  console.log('(HYDRATION_ALLOW_SKIP is set, so this exits 0 — the probe did NOT check anything)');
  process.exit(0);
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  skipUnlessRequired('playwright is not installed in this environment.');
}

let browser;
let launchedWith = null;
{
  const tried = [];
  // A null candidate means "let Playwright pick its bundled browser".
  for (const candidate of [...browserCandidates(), null]) {
    if (candidate !== null) {
      try {
        if (!existsSync(candidate)) { tried.push(`${candidate} (absent)`); continue; }
      } catch { tried.push(`${candidate} (unreadable)`); continue; }
    }
    try {
      browser = await chromium.launch(candidate ? { executablePath: candidate } : {});
      launchedWith = candidate || 'playwright-bundled';
      break;
    } catch (e) {
      tried.push(`${candidate || 'playwright-bundled'} (${String(e.message || e).split('\n')[0].slice(0, 80)})`);
    }
  }
  if (!browser) {
    // Required, because a probe that quietly declines to look is how this
    // script reported success in 12ms without opening a page.
    skipUnlessRequired(
      'no usable browser. Tried:\n' + tried.map((t) => `    - ${t}`).join('\n'),
    );
  }
}
console.log(`[browser] launched with ${launchedWith}`);

const failures = [];
// Every static robots value the run actually compared against. The coverage
// assertion below needs to see BOTH sides of COMPOSITE_INDEX_THRESHOLD (both
// are non-empty in dist/ since the 2026-12-31 audit: 4 combinations indexable,
// 31 noindex); a run that only ever visited indexable pages would make the
// equality rule vacuous.
const sawRobots = [];
// Local runs assert the opposite thing (every route must be noindex), so they
// collect into their own bag and the coverage check follows the target.
const sawLocalRobots = [];
// Static-HTML reference for the keywords comparison: one shared request
// context, plain GETs (redirects, if any, are followed to the final 200).
const reqCtx = await browser.newContext();
const staticKeywordsCache = new Map();
const staticRobotsCache = new Map();
// The prerender HTML-escapes attribute values (children&#39;s), while
// getAttribute returns the decoded string (children's). Decode the static side
// before comparing or every keyword containing an apostrophe "diverges".
function decodeEntities(s) {
  return s
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}
async function staticKeywordsFor(route) {
  if (staticKeywordsCache.has(route)) return staticKeywordsCache.get(route);
  const res = await reqCtx.request.get(base + route);
  const html = await res.text();
  const m = html.match(/<meta\s+name="keywords"\s+content="([^"]*)"/i);
  const kw = m ? decodeEntities(m[1]) : null;
  staticKeywordsCache.set(route, kw);
  return kw;
}

// The prerendered robots value for a route — the thing the hydrated DOM must
// not contradict. Kept separate from the keywords fetch only so the cache key
// can be shared; both come from the same request.
async function staticRobotsFor(route) {
  if (staticRobotsCache.has(route)) return staticRobotsCache.get(route);
  const res = await reqCtx.request.get(base + route);
  const html = await res.text();
  const m = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i);
  const v = m ? decodeEntities(m[1]).trim() : null;
  staticRobotsCache.set(route, v);
  return v;
}
for (const route of ROUTES) {
  // Each attempt uses a fresh page: retrying goto() on a page whose previous
  // navigation timed out can raise "Navigation ... is interrupted by another
  // navigation" (the first navigation is still in flight from Playwright's
  // view). A genuinely broken page fails deterministically on both attempts —
  // recovery mode / pageerror are never retried away.
  let probe = null;
  let res = null;
  let pageErrors = [];
  let navError = null;
  for (let attempt = 1; attempt <= 2 && probe === null; attempt++) {
    const page = await browser.newPage();
    pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(String(err.message || err).slice(0, 200)));
    try {
      // The navigation budget is generous on purpose. The heavier Chinese
      // routes need ~40s to hydrate on a slow or sandboxed machine, and a
      // timeout there is an environment problem, not a broken route - a
      // genuinely broken page fails deterministically on both attempts.
      res = await page.goto(base + route, { waitUntil: 'load', timeout: 90000 });
      // Hydration data arrives through a sequential fetch chain on review and
      // product routes (settings → products → content bundle → evaluations).
      // A fixed 3 s settle sampled the page mid-load whenever the last response
      // landed after 3 s (observed at 2.6–5.2 s against a local mock API on
      // 2027-01-01: the Evenflo review URL still showed the /reviews hub h1 and
      // failed the FAQ assertion with correct static HTML). Wait for the
      // network to go idle first — bounded so a hung request cannot stall the
      // probe — then give the SEO effect time to write its JSON-LD.
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      // Review detail routes set <html data-review-detail="<evaluation id>">
      // once the detail view actually mounts (EvaluationsSection). Waiting on
      // that marker is deterministic; without it, a slow machine can sample
      // the page while it still shows the /reviews hub — observed on the
      // Evenflo and WEIZE routes against a local mock API (2.4–8.0 s to
      // detail after `load`). The wait is bounded: a review route that never
      // opens its detail still fails the FAQ/h1 assertions below.
      if (/^\/reviews\/(single|compare)\/[^/]+/.test(route)) {
        await page
          .waitForSelector('html[data-review-detail]', { timeout: 15000, state: 'attached' })
          .catch(() => {});
      }
      await page.waitForTimeout(1500); // let hydration + the SEO effect settle
      probe = await page.evaluate(() => {
        const body = document.body?.innerText || '';
        return {
          recovery: body.includes('Page Recovery Mode'),
          h1: document.querySelector('h1')?.textContent?.slice(0, 60) || '(none)',
          h1Count: document.querySelectorAll('h1').length,
          // The SPA viewport the asset pages render into. A zero-length main
          // after hydration is the 2026-10-23 empty-page signature.
          mainLen: document.querySelector('main')?.innerHTML?.length || 0,
          // The hydrated keywords meta. The A1 bug blanked this (the SPA effect
          // ran with an empty array); the A2 source split had it disagree with
          // the prerendered value. Both are invisible to curl.
          keywords: document.querySelector('meta[name="keywords"]')?.getAttribute('content') || null,
          // The hydrated robots meta, and the canonical it was paired with.
          // Composite pages carry a build-time decisions (index vs noindex from
          // COMPOSITE_INDEX_THRESHOLD) plus a SELF canonical on the thin branch.
          // Both are written by the prerender; if hydration re-derives robots
          // from a default, the page promises Google the opposite of the
          // sitemap — and the static HTML looks correct the whole time.
          robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || null,
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || null,
          // A markdown marker that survived into the hydrated DOM means the
          // app's renderer parsed a syntax level the prerender's did (or the
          // other way round). The static HTML looked perfect the whole time.
          mdLeak: (body.match(/^#{2,4}\s+\S/gm) || []).slice(0, 3),
          // A renamed site can be perfect in the prerendered HTML and still
          // revert to the launch brand after createRoot replaces #root. Read
          // the three sinks readers and crawlers actually see: visible text,
          // meta descriptions and JSON-LD author/publisher names.
          brandLeaks: {
            visible: body.includes('BalanceBikeToddler'),
            meta: [...document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]')]
              .some((m) => (m.getAttribute('content') || '').includes('BalanceBikeToddler')),
            jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')]
              .some((s) => (s.textContent || '').includes('BalanceBikeToddler')),
          },
          // Every href in the hydrated DOM. Compared against HUB_TOPIC_CHILDREN
          // below: a hub that drops its topic-index links on hydration orphans
          // those pages, and only a browser can see it.
          hrefs: Array.from(document.querySelectorAll('a[href^="/"]')).map((a) =>
            a.getAttribute('href').split('?')[0].split('#')[0].replace(/\/$/, '')
          ),
          // FAQ schema vs the text a reader sees. The prerendered HTML is
          // written by scripts/prerender-pages.ts and the hydrated page by the
          // React components — two renderers for the same URL, which is the
          // failure shape this probe exists for. On 2026-11-29 /about shipped
          // three schema questions that only the zh branch rendered, and
          // /reviews and /news carried questions whose visible block each
          // component rendered in only one branch; `npm run check:faq` saw
          // none of it because dist/ was correct. Recorded from the live DOM.
          faqSchema: [...document.querySelectorAll('script[type="application/ld+json"]')]
            .flatMap((s) => {
              try {
                const d = JSON.parse(s.textContent || '');
                return Array.isArray(d) ? d : [d];
              } catch {
                return [];
              }
            })
            .filter((d) => d && d['@type'] === 'FAQPage')
            .flatMap((d) => (Array.isArray(d.mainEntity) ? d.mainEntity : [d.mainEntity]))
            .filter((q) => q && q['@type'] === 'Question')
            .map((q) => String(q.name || '')),
          hydratedBody: body,
        };
      });
    } catch (e) {
      navError = e;
      if (attempt === 1) console.log(`[retry] ${route} — nav failed once (${String(e.message || e).slice(0, 60)}), retrying with a fresh page`);
    } finally {
      await page.close();
    }
  }
  try {
    const short = (v) => String(v.message || v).slice(0, 100);
    let why = null;
    if (navError) why = `nav: ${short(navError)}`;
    else if (probe.recovery) why = 'recovery-mode';
    else if (probe.mdLeak?.length) why = `markdown leak: ${probe.mdLeak.join(', ')}`;
    else if (pageErrors.length) why = pageErrors[0];
    else if (!res || res.status() >= 400) why = `HTTP ${res?.status()}`;
    else if (EXPECT_BRAND !== LEGACY_BRAND && probe.brandLeaks && Object.values(probe.brandLeaks).some(Boolean)) {
      const sinks = Object.entries(probe.brandLeaks).filter(([, hit]) => hit).map(([k]) => k);
      why = `legacy "${LEGACY_BRAND}" survived hydration in: ${sinks.join(', ')} (want "${EXPECT_BRAND}")`;
    }
    else if (!probe.keywords) why = 'hydrated keywords blank — prerender set lost after hydration (the A1 bug)';
    else if (probe.faqSchema?.length) {
      // A schema Question the hydrated page does not print. The prerender ran
      // and dist/ looks right — the component that was supposed to render the
      // visible answer renders it only in a branch this reader did not take.
      const missing = probe.faqSchema.filter((q) => q && !probe.hydratedBody.includes(q));
      if (missing.length) {
        why = `FAQPage names ${missing.length} question(s) the hydrated page does not show: ${missing.map((q) => `"${q.slice(0, 60)}"`).join(', ')}`;
      }
    }
    else if (ASSET_ROUTE_RE.test(route) && probe.h1Count === 0) {
      // The 2026-10-23 empty-<main> bug: correct static HTML, correct title,
      // correct canonical, and an SPA that rendered nothing. Only an h1
      // assertion catches it.
      why = `no <h1> after hydration (main length ${probe.mainLen}) — the page rendered empty`;
    }
    else {
      const staticKw = await staticKeywordsFor(route);
      if (staticKw === null) why = 'static HTML has no keywords meta — prerender stopped emitting';
      else if (staticKw !== probe.keywords) {
        why = `keywords diverge — static "${staticKw}" vs hydrated "${probe.keywords}"`;
      } else {
        const children = HUB_TOPIC_CHILDREN[route];
        if (children) {
          const missing = children.filter((c) => !probe.hrefs.includes(c));
          if (missing.length) {
            why = `hub does not link its topic index(es) after hydration: ${missing.join(', ')}`;
          }
        }
        if (!why) {
          // ROBOTS. Two different assertions depending on where we are probing,
          // because the app makes two different — both correct — promises.
          //
          // LOCAL (loopback): isNonProductionHostname() in App.tsx forces
          // noindex on every route. That is deliberate (a dev server must never
          // be indexed) and it means the hydrated value can NEVER equal the
          // prerendered one locally. Asserting equality here is what forced the
          // old code into `.includes("index,follow")`, and that substring is
          // contained in "noindex,follow,max-image-preview:large" — so the
          // check passed on every route, in every run, asserting nothing. The
          // honest local assertion is the complementary one: every route must
          // come back noindex. That is a real property of the app and it is now
          // actually tested.
          //
          // PRODUCTION: the app takes its production branch, so the hydrated
          // robots must equal exactly what the prerender served for that URL.
          // That is the invariant that catches an SPA re-deriving a build-time
          // decision (the composite threshold) and disagreeing with it.
          const staticRobots = await staticRobotsFor(route);
          if (staticRobots === null) {
            why = 'static HTML has no robots meta — prerender stopped emitting it';
          } else {
            // Recorded on BOTH paths: the coverage check needs to know what the
            // prerender wrote even when the assertion is the local one.
            sawRobots.push(staticRobots);
            const hydrated = String(probe.robots || '');
            if (isLoopback) {
              sawLocalRobots.push(hydrated);
              // On a dev hostname the app may do exactly one of two correct
              // things, and which one it does is decided per route by design:
              //
              //   (a) it never re-writes robots at all — the section branch
              //       returns early when the delivered canonical IS this route
              //       (src/App.tsx, "keep its TDK"), so the prerendered value
              //       survives untouched. `/` is such a page; asserting noindex
              //       there was wrong and is what the first version of this
              //       check got wrong.
              //   (b) it does rewrite robots, and then the dev-host rule in
              //       shouldNoIndexCurrentPath must make it noindex.
              //
              // Anything else is a real defect: a route that rewrites robots on
              // a dev hostname WITHOUT the noindex flag would mean
              // isNonProductionHostname is not reaching that path.
              if (hydrated !== staticRobots && !hydrated.startsWith('noindex')) {
                why = `local preview rewrote robots to "${hydrated}" (prerender had "${staticRobots}") and did not force noindex — the dev-host noindex rule in shouldNoIndexCurrentPath is not reaching this route`;
              }
            } else if (hydrated !== staticRobots) {
              why = `robots changed on hydration — static "${staticRobots}" vs hydrated "${hydrated}"`;
            }
          }
        }
      }
    }

    if (why) {
      failures.push({ route, why });
      console.log(`[FAIL] ${route} — ${why}`);
    } else {
      console.log(`[pass] ${route} — h1: ${probe.h1}`);
    }
  } catch (e) {
    failures.push({ route, why: 'eval: ' + String(e.message || e).slice(0, 100) });
    console.log(`[FAIL] ${route} — ${failures[failures.length - 1].why}`);
  }
}

// 2026-11-16 regression: the language must follow the URL on hydration, not a
// stale `app_lang` in localStorage. Reproduce the reported sequence in one
// browser context: open a /zh page (which persists app_lang=zh), then open an
// English URL directly. The hydrated language toggle must read "English";
// before the fix it read "简体中文" while the static HTML was English.
{
  const langCtx = await browser.newContext();
  // The top nav's Home label is `t.navHome`: "Home" in English, "首页" in
  // Chinese. `document.documentElement.lang` cannot be used here — it follows
  // the canonical path, so it stays "en" even when the UI hydrated to Chinese.
  const navLangText = async (page) => {
    return await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('button span, a span'));
      const hit = spans.find((n) => /^(Home|首页)$/.test((n.textContent || '').trim()));
      return (hit?.textContent || '').trim();
    });
  };
  try {
    const zhPage = await langCtx.newPage();
    await zhPage.goto(base + '/zh/news', { waitUntil: 'load', timeout: 90000 });
    await zhPage.waitForTimeout(2000);
    const zhMarker = await navLangText(zhPage);
    await zhPage.close();
    if (zhMarker !== '首页') {
      failures.push({ route: '/zh/news', why: `language regression setup: /zh page did not hydrate in Chinese (marker "${zhMarker}")` });
      console.log(`[FAIL] /zh/news — setup marker "${zhMarker}" is not Chinese`);
    } else {
      const enPage = await langCtx.newPage();
      await enPage.goto(base + '/news', { waitUntil: 'load', timeout: 90000 });
      await enPage.waitForTimeout(2500);
      const enMarker = await navLangText(enPage);
      await enPage.close();
      if (enMarker !== 'Home') {
        failures.push({ route: '/news (after /zh)', why: `language regression: EN URL hydrated in Chinese (marker "${enMarker}") — URL must decide language, not localStorage` });
        console.log(`[FAIL] /news after /zh — hydrated marker "${enMarker}" should be English`);
      } else {
        console.log(`[pass] /news after /zh — EN URL stayed English after hydration (URL decides language)`);
      }
    }
  } catch (e) {
    failures.push({ route: '/news (after /zh)', why: 'lang scenario: ' + String(e.message || e).slice(0, 120) });
    console.log(`[FAIL] /news after /zh — ${failures[failures.length - 1].why}`);
  } finally {
    await langCtx.close();
  }
}

await browser.close();

// COVERAGE. Whichever assertion ran, the probed set has to be able to
// distinguish correct from incorrect — otherwise "everything agreed" is a
// statement about the route list, not about the app.
//
//   production: the set must contain at least one page the build marked
//     indexable AND at least one it marked noindex, else equality with the
//     prerender would hold trivially on a set that is all one value.
//   loopback: the assertion is "every route is noindex", which can only fail
//     if the app would otherwise have produced index,follow — so the static
//     side must contain an indexable page. If the whole route list were
//     noindex in the prerender too, the local check would prove nothing.
if (isLoopback) {
  const staticIndexable = sawRobots.some((r) => /\bindex\b/.test(r) && !/noindex/.test(r));
  if (!staticIndexable) {
    failures.push({
      route: '(coverage)',
      why: 'no probed route is indexable in the prerender — the local "must be noindex" assertion would hold for any app, including a broken one; add an indexable page',
    });
    console.log('[FAIL] (coverage) — no indexable route in the probed set');
  }
} else {
  const sawIndex = sawRobots.some((r) => /\bindex\b/.test(r) && !/noindex/.test(r));
  const sawNoindex = sawRobots.some((r) => /noindex/.test(r));
  // THE NOINDEX SIDE IS A PROPERTY OF CONTENT, NOT OF THIS ROUTE LIST.
  //
  // This used to fail the run whenever the probed set contained no noindex
  // page, on the premise that the probe always carries a thin composite. That
  // premise expired at threshold 3 (all 35 combinations held exactly 3
  // articles, so the build marked ZERO composites noindex and the only noindex
  // pages left in dist/ were /404.html and /auth.html). It came BACK at
  // threshold 4 with the 2026-12-31 audit: 31 of 35 combinations are below it
  // again, so dist/ now has noindex composites and the branch below requires
  // the probed set to include one.
  //
  // Measured 2026-12-04 (threshold 3): 35 composite pages, counts 3..12.
  // Measured 2026-12-31 (threshold 4): counts 3..9, 31 below threshold, 4 at or
  // above (stroller/scenario 9, balance-bike/beginner 6, stroller/best 5,
  // balance-bike/scenario 4). The noindex side stays DERIVED from the build
  // being probed instead of assumed: if dist/ holds a composite marked noindex,
  // the probed set must contain one, so the equality rule is exercised on both
  // values. If it holds none, the probe says so out loud instead of failing —
  // and it still requires the indexable side, which is the half that could go
  // vacuously true if a future batch noindexed every route.
  let distHasNoindex = null;
  try {
    // Only composite pages are in scope: dist/guides/<category>/<topic>/.
    // /404.html and /auth.html are noindex,nofollow by construction, and
    // counting them would demand probing a URL that is not a reading experience.
    distHasNoindex = readdirSync('dist/guides', { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .flatMap((cat) =>
        readdirSync(join('dist/guides', cat.name), { withFileTypes: true })
          .filter((e) => e.isDirectory())
          .map((topic) => join('dist/guides', cat.name, topic.name, 'index.html')),
      )
      .filter((f) => {
        try {
          return /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(readFileSync(f, 'utf8'));
        } catch {
          return false;
        }
      }).length > 0;
  } catch {
    // No local dist (e.g. probing production from a clean checkout). A warning,
    // not a verdict: "cannot see" must never be reported as "saw a defect" or
    // as "saw nothing".
    distHasNoindex = null;
  }
  if (!sawIndex) {
    failures.push({
      route: '(coverage)',
      why: 'no probed route is indexable in the prerender — the robots equality check would hold for any app, including one that noindexes everything',
    });
    console.log('[FAIL] (coverage) — no indexable route in the probed set');
  } else if (distHasNoindex === true && !sawNoindex) {
    failures.push({
      route: '(coverage)',
      why: 'dist/ contains a composite page marked noindex but the probed set visited none — the equality check never runs on the noindex branch; add that page to ROUTES',
    });
    console.log('[FAIL] (coverage) — dist/ has noindex composites, none probed');
  } else if (distHasNoindex === null) {
    console.log('[warn] (coverage) — cannot read dist/ to derive the noindex side; robots equality asserted on the indexable side only');
  } else if (!sawNoindex) {
    console.log('[note] (coverage) — the build has no noindex composite (every combination is at or above COMPOSITE_INDEX_THRESHOLD), so robots equality was exercised on indexable pages only; derived from dist/, not assumed');
  }
}

if (failures.length > 0) {
  console.log(`\nhydration-probe FAILED — ${failures.length}/${ROUTES.length} route(s) broken after hydration:`);
  for (const f of failures) console.log(`  ${f.route}: ${f.why}`);
  console.log('\nA broken route ships correct static HTML but crashes the hydrated SPA.');
  process.exit(1);
}
console.log(`\nhydration-probe OK — ${ROUTES.length} route(s) hydrate clean (no recovery mode, no pageerror, keywords survive hydration).`);
// This line used to end "(both decisions exercised)" unconditionally, which
// contradicted the [note] printed four lines above the moment the build had no
// noindex composite. The claim now follows what the run actually compared.
const sawIndexFinal = sawRobots.some((r) => /\bindex\b/.test(r) && !/noindex/.test(r));
const sawNoindexFinal = sawRobots.some((r) => /noindex/.test(r));
const decisions =
  sawIndexFinal && sawNoindexFinal
    ? 'both decisions exercised'
    : sawNoindexFinal
      ? 'noindex pages only'
      : 'indexable pages only (the build has no noindex composite)';
console.log(
  isLoopback
    ? `robots: on a dev hostname, ${sawLocalRobots.filter((r) => r.startsWith('noindex')).length}/${sawLocalRobots.length} probed route(s) were forced noindex, the rest kept their prerendered value untouched (early-return path), as designed.`
    : `robots: hydrated value matched the prerender on every probed route (${sawRobots.length} compared, ${decisions}).`,
);
