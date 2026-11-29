// IndexNow submission for kidstravellab.com.
//
// Fetches the live sitemap, computes a delta vs the last submitted snapshot, and
// POSTs the changed URLs (added AND removed) to the IndexNow global hub. One
// submission propagates: participating engines agree to share submitted URLs,
// and the FAQ states you may submit to only one endpoint. Posting the same
// payload to every hub sends each URL N times for no added reach.
//
// Usage:
//   node scripts/seo/indexnow-submit.mjs                 # delta submit (default)
//   node scripts/seo/indexnow-submit.mjs --full          # submit ALL urls
//   node scripts/seo/indexnow-submit.mjs --force         # resubmit even if no delta
//   node scripts/seo/indexnow-submit.mjs --dry-run       # parse only, no POST
//   node scripts/seo/indexnow-submit.mjs --sitemap=public/sitemap.xml --dry-run
//   node scripts/seo/indexnow-submit.mjs --urls=<a,b,c>  # explicit set, snapshot untouched
//
// Env: SEO_SITE_BASE_URL, INDEXNOW_KEY

import {
  SITE_BASE,
  SITEMAP_URL,
  INDEXNOW_KEY,
  INDEXNOW_KEY_LOCATION,
  INDEXNOW_ENDPOINTS,
  INDEXNOW_MAX_URLS_PER_POST,
} from './config.mjs';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SNAPSHOT = resolve(__dirname, '.last-indexnow.json');

async function loadUrls(sitemapArg) {
  if (sitemapArg && existsSync(sitemapArg)) {
    const xml = readFileSync(sitemapArg, 'utf8');
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter(Boolean);
  }
  const res = await fetch(SITEMAP_URL, { redirect: 'follow' });
  if (!res.ok) throw new Error(`sitemap fetch failed: HTTP ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter(Boolean);
}

function loadSnapshot() {
  if (!existsSync(SNAPSHOT)) return { urls: [] };
  try {
    return JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
  } catch {
    return { urls: [] };
  }
}

function saveSnapshot(urls) {
  mkdirSync(dirname(SNAPSHOT), { recursive: true });
  writeFileSync(SNAPSHOT, JSON.stringify({ updatedAt: new Date().toISOString(), urls }, null, 2));
}

async function postOne(endpoint, payload) {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    return { endpoint, status: res.status, ok: res.ok, body: text.slice(0, 200) };
  } catch (e) {
    return { endpoint, ok: false, error: String(e).slice(0, 200) };
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const force = args.includes('--force');
  const full = args.includes('--full');
  const sitemapArg = args.find((a) => a.startsWith('--sitemap='))?.split('=')[1];
  // --urls=a,b,c / --urls-file=<path>: submit an explicit set.
  //
  // Why this mode exists. The delta only sees ADDED URLs, so a change that
  // keeps the URL set identical - a template fix, a corrected schema block,
  // copy edits - produces "No changes since last submission" even though the
  // pages now say something different. The sitemap's <lastmod> cannot be used
  // as the signal either: section pages derive it from CMS content rows
  // (deriveListingDates), so a code-level fix leaves it untouched. The
  // alternative was --full, which resubmits all 405 on an 80/day budget.
  //
  // This mode does NOT touch the snapshot. Writing a hand-picked subset into
  // it would shrink the recorded set and make the NEXT delta re-report every
  // other URL as "added".
  const urlsArg = args.find((a) => a.startsWith('--urls='))?.slice('--urls='.length);
  const urlsFileArg = args.find((a) => a.startsWith('--urls-file='))?.split('=')[1];

  console.log(
    `IndexNow submit | site=${SITE_BASE} key=${INDEXNOW_KEY.slice(0, 8)}… dryRun=${dryRun} force=${force} full=${full}`
  );

  const urls = await loadUrls(sitemapArg);
  console.log(`sitemap URLs: ${urls.length}`);

  // Explicit-list mode overrides the delta entirely. It is checked before the
  // "no changes" early return, because the whole point is that the URL SET has
  // not changed while the pages have.
  const explicit = urlsArg
    ? urlsArg.split(',').map((u) => u.trim()).filter(Boolean)
    : urlsFileArg
      ? readFileSync(urlsFileArg, 'utf8').split('\n').map((u) => u.trim()).filter(Boolean)
      : null;

  const snap = loadSnapshot();
  const prev = new Set(snap.urls);
  let toSubmit = urls;
  if (explicit) {
    // Refuse anything the sitemap does not publish: a typo'd or retired URL
    // submitted to a search engine is a 404 request dressed as a ping.
    const notInSitemap = explicit.filter((u) => !urls.includes(u));
    if (notInSitemap.length) {
      console.error(`--urls contains ${notInSitemap.length} URL(s) the sitemap does not publish:`);
      notInSitemap.slice(0, 10).forEach((u) => console.error('  ' + u));
      process.exit(2);
    }
    toSubmit = [...new Set(explicit)];
    console.log(`explicit: submitting ${toSubmit.length} URL(s) [snapshot untouched]`);
  } else if (!full) {
    const added = urls.filter((u) => !prev.has(u));
    const removed = [...prev].filter((u) => !urls.includes(u));
    // --force means "resubmit the whole sitemap even when nothing changed".
    // It used to leave toSubmit as the empty delta, so the run printed
    // "Nothing to submit" while claiming to force — a retry path that could
    // never retry (the hub rejects everything until key verification settles).
    //
    // Removed URLs are submitted, not merely counted. The specification is
    // explicit that deleted URLs belong in the submission: "Should I submit
    // redirected or deleted URLs using IndexNow? Yes." Submitting a URL that
    // now returns 404/410 (or a 301) is how a search engine drops the stale
    // entry - it is the only signal available for a page that no longer exists,
    // because a sitemap can only ever describe pages that DO exist.
    //
    // This used to print "-N removed" and submit none of them, so every
    // retired or redirected URL stayed in the index indefinitely. Counting a
    // change and reporting it is not the same as communicating it.
    toSubmit = force ? urls : [...added, ...removed];
    console.log(`delta: +${added.length} added, -${removed.length} removed (previous ${prev.size})${force ? ' [force: resubmitting all]' : ''}`);
    if (added.length === 0 && removed.length === 0 && !force) {
      console.log('No changes since last submission. Use --force to resubmit all, --full, or --urls=<list>.');
      return;
    }
    if (removed.length) {
      console.log(`submitting ${removed.length} removed URL(s) so engines drop the stale entries`);
    }
  }

  if (toSubmit.length === 0) {
    console.log('Nothing to submit.');
    return;
  }

  // The protocol accepts at most 10,000 URLs per POST; a larger list returns
  // 422. Chunk rather than truncate - silently dropping the tail would look
  // like a successful submission of a subset.
  if (toSubmit.length > INDEXNOW_MAX_URLS_PER_POST) {
    console.log(`splitting ${toSubmit.length} URLs into chunks of ${INDEXNOW_MAX_URLS_PER_POST} (protocol limit)`);
  }
  const chunks = [];
  for (let i = 0; i < toSubmit.length; i += INDEXNOW_MAX_URLS_PER_POST) {
    chunks.push(toSubmit.slice(i, i + INDEXNOW_MAX_URLS_PER_POST));
  }

  if (dryRun) {
    console.log('[dry-run] would submit:');
    toSubmit.slice(0, 20).forEach((u) => console.log('  ' + u));
    if (toSubmit.length > 20) console.log(`  …and ${toSubmit.length - 20} more`);
    return;
  }

  const results = [];
  for (const chunk of chunks) {
    const payload = {
      host: new URL(SITE_BASE).host,
      key: INDEXNOW_KEY,
      keyLocation: INDEXNOW_KEY_LOCATION,
      urlList: chunk,
    };
    for (const ep of INDEXNOW_ENDPOINTS) {
      results.push({ ...(await postOne(ep, payload)), count: chunk.length });
    }
  }
  results.forEach((r) =>
    console.log(`${r.ok ? 'OK ' : 'ERR'} ${r.status ?? ''} ${r.endpoint} (${r.count} urls) ${r.body || r.error || ''}`)
  );

  // Explicit mode must not write the snapshot. Recording a hand-picked subset
  // would shrink the recorded set, and the very next delta run would re-report
  // every untouched URL as "added" - i.e. one targeted ping would degrade the
  // default path into a --full resubmission.
  if (!explicit) saveSnapshot(urls);
  const allOk = results.every((r) => r.ok);
  console.log(allOk ? 'DONE: all endpoints accepted.' : 'DONE: some endpoints failed (see above).');
  process.exit(allOk ? 0 : 1);
}

main().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
