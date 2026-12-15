/**
 * Per-language freshness guard.
 *
 * WHAT IT PROTECTS. A guide/news record holds two bodies but used to carry one
 * record-level `updatedAt`, and every write re-stamped it. An en-only batch
 * therefore advanced the Chinese page's `dateModified` and sitemap `<lastmod>`
 * — 9 of 117 zh guide pages were declaring a date up to 42 days later than the
 * last real change of their own body (2026-12-15). The fix is a per-language
 * stamp (`en.updatedAt` / `zh.updatedAt`) read by the prerender and written by
 * the CMS save handler.
 *
 * WHY THE SELF-TEST EXISTS. The stamps are initialised lazily by the save
 * handler, so on the day this guard is added NO record carries one and every
 * real page still falls back to the record-level value. A guard that only
 * compared built output against the snapshot would therefore pass while
 * checking nothing — the failure mode this repo has hit before ("a permanently
 * green guard is an ignored guard"). The self-test below feeds the shared rule
 * synthetic records whose stamps diverge and asserts the divergence survives,
 * so the guard is red-capable from the first commit, and the real-output pass
 * prints how many records it actually covered instead of passing silently.
 *
 * Exit codes: 0 clean, 1 violation, 2 probe failure (could not read inputs).
 * A probe that cannot read what it needs must never report "clean".
 *
 * Run: npm run check:langfreshness
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

import {
  languageModifiedStamp,
  renderedBodyLang,
  hasLanguageStamps,
} from './lib/langFreshness.mjs';

const root = process.cwd();
const distDir = join(root, 'dist');
const snapshotDir = join(root, 'scripts', 'cms-snapshots');

const failures = [];
const notes = [];
const fail = (name, detail) => failures.push({ name, detail });

// ---------------------------------------------------------------- self-test
// These assertions are the reason this guard can fail today. They exercise the
// shared rule directly, including the exact regression that caused D1: a
// record-level bump must NOT move a page whose own stamp exists.
{
  const base = {
    updatedAt: '2026-12-15T00:00:00.000Z',
    publishedAt: '2026-10-01T00:00:00.000Z',
    en: { title: 'E', content: 'english body', updatedAt: '2026-11-03T00:00:00.000Z' },
    zh: { title: 'Z', content: '中文正文', updatedAt: '2026-10-20T00:00:00.000Z' },
  };

  const cases = [
    {
      name: 'divergent stamps stay divergent',
      got: [languageModifiedStamp(base, false), languageModifiedStamp(base, true)],
      want: ['2026-11-03T00:00:00.000Z', '2026-10-20T00:00:00.000Z'],
    },
    {
      name: 'record-level bump does not move a stamped page',
      got: [languageModifiedStamp({ ...base, updatedAt: '2026-12-31T00:00:00.000Z' }, true)],
      want: ['2026-10-20T00:00:00.000Z'],
    },
    {
      name: 'missing stamp falls back to the record level',
      got: [
        languageModifiedStamp({ ...base, en: { title: 'E', content: 'english body' } }, false),
      ],
      want: ['2026-12-15T00:00:00.000Z'],
    },
    {
      name: 'un-stamped record behaves exactly as before the change',
      got: [
        languageModifiedStamp(
          {
            updatedAt: '2026-12-15T00:00:00.000Z',
            en: { title: 'E', content: 'english body' },
            zh: { title: 'Z', content: '中文正文' },
          },
          true,
        ),
      ],
      want: ['2026-12-15T00:00:00.000Z'],
    },
    {
      name: 'an en page rendering the zh body is dated by the zh stamp',
      got: [
        languageModifiedStamp(
          {
            updatedAt: '2026-12-15T00:00:00.000Z',
            en: { title: '' },
            zh: { title: 'Z', content: '中文正文', updatedAt: '2026-10-20T00:00:00.000Z' },
          },
          false,
        ),
      ],
      want: ['2026-10-20T00:00:00.000Z'],
    },
    {
      name: 'body language follows the rendered body',
      got: [
        renderedBodyLang(base, false),
        renderedBodyLang(base, true),
        renderedBodyLang({ en: { content: 'x' }, zh: { content: '' } }, true),
      ],
      want: ['en', 'zh', 'en'],
    },
    {
      name: 'stamp presence is detected',
      got: [hasLanguageStamps(base), hasLanguageStamps({ en: {}, zh: {} })],
      want: [true, false],
    },
  ];

  for (const c of cases) {
    const ok = JSON.stringify(c.got) === JSON.stringify(c.want);
    if (!ok) {
      fail(`selftest: ${c.name}`, `got ${JSON.stringify(c.got)}, want ${JSON.stringify(c.want)}`);
    }
  }
}

// ------------------------------------------------------------------- inputs
for (const p of [distDir, snapshotDir, join(distDir, 'sitemap.xml')]) {
  if (!existsSync(p)) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          failed: [
            {
              name: 'inputs-present',
              detail: `missing ${p} — run \`npm run build\` before this guard`,
            },
          ],
        },
        null,
        2,
      ),
    );
    process.exit(2);
  }
}

const unwrap = (parsed) => (Array.isArray(parsed) ? parsed : Array.isArray(parsed?.data) ? parsed.data : []);
const readSnapshot = (name) => {
  const p = join(snapshotDir, name);
  if (!existsSync(p)) return null;
  return unwrap(JSON.parse(readFileSync(p, 'utf8')));
};

const guides = readSnapshot('guides.json');
const news = readSnapshot('news.json');
if (!guides || !news) {
  console.error(
    JSON.stringify(
      { ok: false, failed: [{ name: 'snapshots-present', detail: 'guides.json or news.json unreadable' }] },
      null,
      2,
    ),
  );
  process.exit(2);
}

// sitemap loc -> lastmod
const sitemapXml = readFileSync(join(distDir, 'sitemap.xml'), 'utf8');
const sitemapLastmod = new Map();
for (const m of sitemapXml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const loc = (m[1].match(/<loc>([^<]+)<\/loc>/) || [])[1];
  const lastmod = (m[1].match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || null;
  if (loc) sitemapLastmod.set(new URL(loc).pathname, lastmod);
}
if (sitemapLastmod.size === 0) {
  console.error(
    JSON.stringify(
      { ok: false, failed: [{ name: 'sitemap-parsed', detail: 'no <url> entries parsed from dist/sitemap.xml' }] },
      null,
      2,
    ),
  );
  process.exit(2);
}

// dist html files, indexed by basename so a route change cannot hide a page
const htmlBySlug = new Map();
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else if (entry.endsWith('.html')) {
      const slug = entry.slice(0, -5);
      if (!htmlBySlug.has(slug)) htmlBySlug.set(slug, []);
      htmlBySlug.get(slug).push(full);
    }
  }
};
walk(distDir);

const day = (value) => String(value || '').slice(0, 10);
const isoDay = (value) => {
  const text = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(text)) return '';
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};
const pageModified = (file) => {
  const html = readFileSync(file, 'utf8');
  const m = html.match(/"dateModified":"([^"]+)"/);
  return m ? m[1] : null;
};

// --------------------------------------------------------- real-output pass
let stampedRecords = 0;
let checkedPages = 0;
let zhPages = 0;

for (const [collection, records, section] of [
  ['guides', guides, 'guides'],
  ['news', news, 'news'],
]) {
  for (const record of records) {
    const slug = String(record.slug || record.id || '').trim();
    if (!slug) continue;
    const files = htmlBySlug.get(slug) || [];
    const stamped = hasLanguageStamps(record);
    if (stamped) stampedRecords += 1;

    for (const file of files) {
      const rel = file.slice(distDir.length + 1);
      const isZh = rel.startsWith('zh/');
      const want = day(languageModifiedStamp(record, isZh) || record.publishedAt);
      const got = pageModified(file);
      if (got === null) continue; // page without an Article node (hub/listing)
      checkedPages += 1;
      if (isZh) zhPages += 1;
      if (want && got !== want) {
        fail(
          `${collection}:${slug}${isZh ? ' (zh)' : ''} dateModified`,
          `page ${rel} declares ${got}, the body it renders (${renderedBodyLang(record, isZh)}) was last written ${want}`,
        );
      }
    }
  }
}

// sitemap: a /zh URL must not be dated by the English route's stamp
let sitemapChecked = 0;
for (const record of [...guides, ...news]) {
  const slug = String(record.slug || record.id || '').trim();
  if (!slug) continue;
  for (const [pathname, lastmod] of sitemapLastmod) {
    if (!pathname.endsWith(`/${slug}`)) continue;
    const isZh = pathname.startsWith('/zh/');
    const want = isoDay(languageModifiedStamp(record, isZh) || record.publishedAt);
    if (!want || !lastmod) continue;
    sitemapChecked += 1;
    if (day(lastmod) !== want) {
      fail(
        `sitemap ${pathname}`,
        `lastmod ${day(lastmod)} but the rendered body (${renderedBodyLang(record, isZh)}) was last written ${want}`,
      );
    }
  }
}

notes.push(`records carrying per-language stamps: ${stampedRecords}`);
notes.push(`pages with a dateModified checked: ${checkedPages} (${zhPages} zh)`);
notes.push(`sitemap entries checked: ${sitemapChecked}`);

if (stampedRecords === 0) {
  notes.push(
    'no record carries a per-language stamp yet — the real-output pass is currently a no-op regression check (every page must still equal the record-level date). The self-test above is what proves the rule works.',
  );
}

if (failures.length > 0) {
  console.error(JSON.stringify({ ok: false, failed: failures, notes }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ ok: true, notes }, null, 2));
