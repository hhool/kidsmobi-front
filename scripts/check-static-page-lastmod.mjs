/**
 * "The sitemap says this page changed on X" has to survive the next edit.
 *
 * Two data-derived pages on this site — /kids-bike-recalls/ and
 * /kids-bike-size-chart/ — are rendered from a src/data module, not from the
 * CMS, so nothing in the pipeline can derive their <lastmod>. Both were
 * rewritten on 2026-12-02 while the sitemap still advertised 2026-10-23: the
 * date came from a hyphenated *prefix* rule whose value was the date the whole
 * family was introduced. The pages were served fresh to nobody, because the one
 * signal Google reads to decide whether to refetch said they were unchanged.
 *
 * So the date is declared in scripts/static-page-lastmod.json next to the files
 * that produce it, and this guard checks the declaration against git: for every
 * entry, the last commit touching its `sources` must not be newer than the
 * declared date. Edit the data, forget the date, and this names both.
 *
 * Deliberately NOT auto-derived. A date read from git at build time would mean
 * "last touched by any commit", including a comment fix or a rename, and the
 * front's CI checks out with full history while the pages dev job may not. The
 * declared-then-verified pair is falsifiable: the failure names the file and
 * the date to write.
 *
 * What counts as a change (settled 2026-12-03, asked three times before that):
 * a title or description edit counts. CMS-authored pages already behave this
 * way — their <lastmod> is the row's mod date, and the row carries the title,
 * so a TDK fix moves the date whether or not the body moved. These generated
 * pages were the only place where the same edit left the date untouched, and
 * that asymmetry is exactly how 2026-11-04's title rewrite stayed invisible on
 * thirteen /balance-bike-* and /kids-bike-* pages that still advertise
 * 2026-10-23. Template and layout edits do not count: `sources` names the data
 * module and the page's own component, never the shared shell, so a change to
 * the shell cannot drag 47 dates forward.
 *
 * A month-old edit is not backfilled. These dates are allowed to under-promise:
 * a stale date asks Google to refetch later, a forward-dated one teaches it to
 * ignore the field. So the 2026-11-04 titles stay undated until those pages
 * next change for a reason of their own.
 *
 * Three outcomes per entry, and the difference matters:
 *   ok            git agrees, or the working tree is dirtier than the date
 *   stale         a commit touched the sources after the declared date
 *   unverifiable  git has no history for the sources (shallow clone / tarball)
 *
 * `unverifiable` does not fail — it cannot be a build-stopper — but it is
 * counted and reported, and if EVERY entry is unverifiable the guard fails,
 * because that means the check ran and proved nothing.
 *
 *   node scripts/check-static-page-lastmod.mjs
 *   node scripts/check-static-page-lastmod.mjs --self-test
 */
import { execFileSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const root = process.cwd();
const tablePath = resolve(root, 'scripts', 'static-page-lastmod.json');
const contentTablePath = resolve(root, 'scripts', 'content-change-lastmod.json');

const readTable = () => JSON.parse(readFileSync(tablePath, 'utf8'));
const readContentTable = () =>
  existsSync(contentTablePath) ? JSON.parse(readFileSync(contentTablePath, 'utf8')) : [];

/**
 * Flatten the grouped content-change table
 * (scripts/content-change-lastmod.json: { id, lastmod, routes[], sources[] })
 * into the same per-route shape `audit` consumes, so both declared tables are
 * verified by the same rules (date shape, sources present, git last change).
 * One route named by two groups is a declaration conflict, reported separately.
 */
export function flattenContentTable(groups = []) {
  const rows = [];
  const seen = new Map();
  const duplicates = [];
  const emptyGroups = [];
  for (const group of groups) {
    if (!group || !Array.isArray(group.routes) || group.routes.length === 0) {
      emptyGroups.push(group && group.id ? group.id : '(unnamed group)');
      continue;
    }
    for (const route of group.routes) {
      if (seen.has(route)) duplicates.push({ route, first: seen.get(route), second: group.id });
      seen.set(route, group.id);
      rows.push({ route, lastmod: group.lastmod, sources: group.sources, group: group.id });
    }
  }
  return { rows, duplicates, emptyGroups };
}

// %cs is the committer date in the author's timezone, YYYY-MM-DD. Comparing
// dates rather than timestamps keeps this free of "is 05:30Z still Dec 2".
const gitDateFor = (sources) => {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...sources], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out || null;
  } catch {
    return null;
  }
};

const isDirty = (sources) => {
  try {
    const out = execFileSync('git', ['status', '--porcelain', '--', ...sources], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.trim().length > 0;
  } catch {
    return false;
  }
};

const today = () => new Date().toISOString().slice(0, 10);

/**
 * @param entries table rows
 * @param opts.gitDate (sources) => YYYY-MM-DD | null
 * @param opts.dirty   (sources) => boolean
 */
export function audit(entries, opts = {}) {
  const gitDate = opts.gitDate ?? gitDateFor;
  const dirty = opts.dirty ?? isDirty;
  const rows = [];
  const failed = [];

  for (const entry of entries) {
    const label = entry.route ?? '(no route)';
    const declared = String(entry.lastmod ?? '');
    const sources = Array.isArray(entry.sources) ? entry.sources : [];

    if (!/^\d{4}-\d{2}-\d{2}$/.test(declared)) {
      failed.push({ name: 'date-shape', route: label, detail: `lastmod ${JSON.stringify(entry.lastmod)} is not YYYY-MM-DD` });
      rows.push({ route: label, status: 'bad-date', declared });
      continue;
    }
    const missing = sources.filter((s) => !existsSync(resolve(root, s)));
    if (sources.length === 0 || missing.length > 0) {
      failed.push({
        name: 'sources-present',
        route: label,
        detail: sources.length === 0 ? 'no sources declared — the date cannot be checked' : `missing source(s): ${missing.join(', ')}`,
      });
      rows.push({ route: label, status: 'bad-source', declared });
      continue;
    }

    const lastChange = gitDate(sources);
    // An uncommitted edit is newer than every commit by definition, so the
    // honest comparison target is today, not the last commit.
    const dirtyNow = dirty(sources);
    const target = dirtyNow ? today() : lastChange;

    if (!target) {
      rows.push({ route: label, status: 'unverifiable', declared });
      continue;
    }
    if (declared < target) {
      failed.push({
        name: 'lastmod-stale',
        route: label,
        detail:
          `${dirtyNow ? 'working tree has uncommitted changes to' : 'last commit touching'} ` +
          `${sources.join(', ')} is ${target}, but the table declares ${declared}. ` +
          `Sitemap <lastmod> would tell the crawler this page is older than it is — set lastmod to ${target}.`,
      });
      rows.push({ route: label, status: 'stale', declared, actual: target });
      continue;
    }
    rows.push({ route: label, status: 'ok', declared, actual: target });
  }

  const unverifiable = rows.filter((r) => r.status === 'unverifiable').length;
  if (entries.length > 0 && unverifiable === entries.length) {
    failed.push({
      name: 'git-usable',
      detail:
        `git returned no history for any of the ${entries.length} declared page(s) — the guard ran and verified ` +
        `nothing. Check out with full history (fetch-depth: 0) instead of treating this as a pass.`,
    });
  }

  return { ok: failed.length === 0, rows, failed, unverifiable };
}

function selfTest() {
  const cases = [
    {
      name: 'stale date is reported',
      entries: [{ route: '/x/', lastmod: '2026-01-01', sources: ['package.json'] }],
      opts: { gitDate: () => '2026-12-02', dirty: () => false },
      expect: 'lastmod-stale',
    },
    {
      name: 'fresh date passes',
      entries: [{ route: '/x/', lastmod: '2026-12-02', sources: ['package.json'] }],
      opts: { gitDate: () => '2026-12-02', dirty: () => false },
      expect: null,
    },
    {
      name: 'uncommitted edit forces today',
      entries: [{ route: '/x/', lastmod: '2026-01-01', sources: ['package.json'] }],
      opts: { gitDate: () => '2026-01-01', dirty: () => true },
      expect: 'lastmod-stale',
    },
    {
      name: 'unknown route cannot silently do nothing',
      entries: [{ route: '/x/', lastmod: '2026-12-02', sources: ['does/not/exist.ts'] }],
      opts: { gitDate: () => '2026-12-02', dirty: () => false },
      expect: 'sources-present',
    },
    {
      name: 'bad date shape is reported',
      entries: [{ route: '/x/', lastmod: 'Dec 2026', sources: ['package.json'] }],
      opts: { gitDate: () => null, dirty: () => false },
      expect: 'date-shape',
    },
  ];

  let bad = 0;
  for (const c of cases) {
    const res = audit(c.entries, c.opts);
    const hit = c.expect ? res.failed.some((f) => f.name === c.expect) : res.ok;
    if (!hit) {
      bad += 1;
      console.error(`  FAIL  ${c.name} — expected ${c.expect ?? 'pass'}, got ${JSON.stringify(res.failed)}`);
    } else {
      console.log(`  ok    ${c.name}`);
    }
  }

  // Every entry unverifiable must be a failure, not a green no-op.
  const vacuous = audit([{ route: '/x/', lastmod: '2026-12-02', sources: ['package.json'] }], {
    gitDate: () => null,
    dirty: () => false,
  });
  if (!vacuous.failed.some((f) => f.name === 'git-usable')) {
    bad += 1;
    console.error('  FAIL  all-unverifiable is not treated as a failure');
  } else {
    console.log('  ok    all-unverifiable fails instead of passing vacuously');
  }

  // Grouped content-change table: the same audit rules must catch a stale
  // floor (a source edited after the declared date), a missing source, and a
  // route declared by two groups. A guard that only tested the flat table
  // would pass vacuously for the table the floor actually ships in.
  {
    const flat = flattenContentTable([
      { id: 'g1', lastmod: '2026-01-01', routes: ['/a', '/b'], sources: ['package.json'] },
    ]);
    const stale = audit(flat.rows, { gitDate: () => '2026-12-02', dirty: () => false });
    if (stale.failed.some((f) => f.name === 'lastmod-stale' && f.route === '/b')) {
      console.log('  ok    grouped floor stale date is reported per route');
    } else {
      bad += 1;
      console.error('  FAIL  grouped floor stale date not reported');
    }
    const fresh = audit(
      flattenContentTable([{ id: 'g2', lastmod: '2026-12-02', routes: ['/a'], sources: ['package.json'] }]).rows,
      { gitDate: () => '2026-12-02', dirty: () => false },
    );
    if (fresh.ok) {
      console.log('  ok    grouped floor fresh date passes');
    } else {
      bad += 1;
      console.error('  FAIL  grouped floor fresh date failed', JSON.stringify(fresh.failed));
    }
    const dup = flattenContentTable([
      { id: 'g1', lastmod: '2026-12-02', routes: ['/a'], sources: ['package.json'] },
      { id: 'g2', lastmod: '2026-12-02', routes: ['/a'], sources: ['package.json'] },
    ]);
    if (dup.duplicates.length === 1 && dup.duplicates[0].route === '/a') {
      console.log('  ok    route declared by two floor groups is reported');
    } else {
      bad += 1;
      console.error('  FAIL  duplicate floor route not reported');
    }
    const empty = flattenContentTable([{ id: 'g3', lastmod: '2026-12-02', routes: [], sources: ['package.json'] }]);
    if (empty.emptyGroups.length === 1 && empty.emptyGroups[0] === 'g3' && empty.rows.length === 0) {
      console.log('  ok    floor group with no routes is reported, not silently dropped');
    } else {
      bad += 1;
      console.error('  FAIL  route-less floor group passed');
    }
  }

  console.log(bad === 0 ? 'self-test: PASS' : `self-test: ${bad} FAILED`);
  return bad === 0 ? 0 : 1;
}

if (process.argv.includes('--self-test')) {
  process.exit(selfTest());
}

const entries = readTable();
const contentTable = readContentTable();
const flatContent = flattenContentTable(contentTable);
const result = audit([...entries, ...flatContent.rows]);
for (const groupId of flatContent.emptyGroups) {
  result.failed.push({
    name: 'empty-floor-group',
    route: groupId,
    detail: 'content-change group declares no routes — either list the routes it moves or delete the group; an empty group proves nothing',
  });
  result.ok = false;
}
if (flatContent.duplicates.length > 0) {
  for (const dup of flatContent.duplicates) {
    result.failed.push({
      name: 'duplicate-route',
      route: dup.route,
      detail: `route is declared by two content-change groups (${dup.first} and ${dup.second}) — keep one owner per route`,
    });
  }
  result.ok = false;
}

for (const row of result.rows) {
  const actual = row.actual ? `  (source ${row.actual})` : '';
  console.log(`  ${row.status.padEnd(12)} ${row.route}  declared ${row.declared}${actual}`);
}
if (result.unverifiable > 0) {
  console.log(
    `\n${result.unverifiable}/${entries.length} entr(ies) unverifiable: no git history for their sources. ` +
      `Partial history makes this check weaker, not greener.`,
  );
}

if (!result.ok) {
  console.error(JSON.stringify({ ok: false, failed: result.failed }, null, 2));
  process.exit(1);
}
console.log(
  JSON.stringify(
    {
      ok: true,
      checked: entries.length + flatContent.rows.length,
      staticPages: entries.length,
      contentFloorRoutes: flatContent.rows.length,
      contentFloorGroups: contentTable.length,
      unverifiable: result.unverifiable,
    },
    null,
    2,
  ),
);
