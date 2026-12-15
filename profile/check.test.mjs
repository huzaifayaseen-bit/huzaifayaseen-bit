import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { XMLValidator } from 'fast-xml-parser';
import { config, loadData, offset, percentages, streaks, sample } from './data.mjs';
import { collect, queries } from './fetch.mjs';
import { layout } from './cards.mjs';
import { pixels } from './pixel-font.mjs';

const dir = new URL('./cards/', import.meta.url);
const md = await readFile(new URL('../README.md', import.meta.url), 'utf8');
const data = await loadData();
const files = (await readdir(dir)).filter((f) => f.endsWith('.svg'));
const findAll = (s, regex) => [...s.matchAll(regex)];

test('all designs have paired, valid, independently decodable SVGs', async () => {
  assert.equal(files.length, config.game ? 34 : 32);
  for (const name of files) {
    const src = await readFile(new URL(name, dir), 'utf8');
    const valid = XMLValidator.validate(src);
    assert.equal(valid, true, name + ': ' + JSON.stringify(valid));
    const meta = await sharp(Buffer.from(src)).metadata();
    assert.equal(meta.format, 'svg');
    assert.equal(
      meta.width,
      /^link-/.test(name) ? 296 : /^(languages|stats|project-\d)-/.test(name) ? 630 : 1280,
      name,
    );
    if (name.startsWith('header-')) {
      assert.equal(meta.height, 358);
      assert.doesNotMatch(src, /avatar\.jpg|portrait/);
    }
    if (name.startsWith('languages-'))
      assert.equal(findAll(src, /<rect [^>]*width="23" height="23"/g).length, 100);
    const preview = await sharp(Buffer.from(src)).resize(160).png().toBuffer();
    assert.ok(preview.length > 150);
    assert.match(src, /<title id="title">[^<]+<\/title>/);
    assert.match(src, /@font-face[^}]+JetBrains Mono[^}]+data:font\/woff2;base64,d09GMg/);
    assert.match(src, /@keyframes /);
    assert.match(src, /12s ease-in-out infinite/);
    assert.match(src, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/);
    assert.match(src, /#still:target \*/);
    assert.doesNotMatch(
      src,
      /<(?:script|a|image|animate|foreignObject)\b|@import|:hover|\son\w+=|\bhref=|url\((?!data:font)|NaN|undefined|Infinity/,
    );
    assert.equal(
      src.includes('>Sample data</text>'),
      Boolean(data.sample && /^(stats|languages|streak)-/.test(name)),
      name,
    );
    assert.ok(md.includes('profile/cards/' + name), name);
  }
});

test('README has alt text, the requested widths and one link per project or contact', () => {
  const pictures = findAll(md, /<picture>(.*?)<\/picture>/g);
  assert.equal(pictures.length, config.game ? 17 : 16);
  assert.equal(
    findAll(md, /<a href="(?:https:\/\/|mailto:)[^"]+"><picture>.*?<\/picture><\/a>/g).length,
    config.game ? 9 : 8,
  );
  for (const [, picture] of pictures) {
    assert.match(picture, /prefers-color-scheme: dark/);
    assert.match(picture, /prefers-color-scheme: light/);
    assert.match(picture, /prefers-reduced-motion: reduce/);
    assert.match(picture, /<img [^>]* alt="[^"]+">/);
  }
  assert.deepEqual(
    findAll(md, /width="(\d+)%"/g).map((m) => +m[1]),
    [100, ...(config.game ? [100] : []), 100, 100, 49, 49, 100, 100, 49, 49, 49, 49, 23, 23, 23, 23, 100],
  );
  assert.equal(pixels(config.name).length, 7);
  assert.equal(pixels(config.name)[0].length, config.name.length * 6 - 1);
});

test('streaks handle year changes, ties, a partial day, and an inactive account', () => {
  const dates = (counts) => counts.map((count, i) => ({ date: offset('2024-12-30', i), count }));
  const a = streaks(dates([1, 1, 1, 0, 1, 1, 0]));
  assert.equal(a.longest.length, 3);
  assert.equal(a.current.length, 2);
  assert.equal(streaks(dates([1, 0, 1])).longest[0].date, '2025-01-01');
  assert.equal(streaks(dates([1, 0, 0])).current.length, 0);
  assert.deepEqual(streaks(dates([0, 0, 0])), { longest: [], current: [] });
  assert.equal(streaks(dates(Array(365).fill(1))).current.length, 365);
});

test('language square rounding is stable and sums to 100, including grouped results', () => {
  const rows = (n) => Array.from({ length: n }, (_, i) => ({ size: 1, name: String(i) }));
  assert.deepEqual(
    percentages(rows(3)).map((l) => l.pct),
    [34, 33, 33],
  );
  for (const n of [1, 3, 6, 8, 150]) {
    const groups = percentages(rows(n));
    assert.equal(
      groups.reduce((a, l) => a + l.pct, 0),
      100,
    );
    assert.ok(groups.length <= 6);
  }
  assert.deepEqual(percentages([]), []);
  assert.equal(percentages(rows(12)).at(-1).name, 'Other');
});

test('no token is a successful no-op, even with saved data', async () => {
  const cache = new URL('./data/github.json', import.meta.url);
  const before = await readFile(cache, 'utf8').catch(() => null);
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('fetch.mjs', import.meta.url))], {
    env: { ...process.env, GITHUB_TOKEN: '' },
    encoding: 'utf8',
  });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /No GITHUB_TOKEN/);
  assert.equal(await readFile(cache, 'utf8').catch(() => null), before);
});

test('GraphQL paginates both connections, excludes fork bytes and handles true zero totals', async () => {
  const to = '2024-03-01';
  const days = sample(to).days.map(({ date }) => ({ date, contributionCount: 0, contributionLevel: 'NONE' }));
  const more = { hasNextPage: true, endCursor: 'next' },
    end = { hasNextPage: false };
  const lang = (name, size, pageInfo = end) => ({ edges: [{ node: { name }, size }], pageInfo });
  const one = { id: 'one', isFork: false, stargazerCount: 2, languages: lang('JS', 9, more) };
  const two = { id: 'two', isFork: false, stargazerCount: 1, languages: lang('JS', 6) };
  const fork = { id: 'three', isFork: true, stargazerCount: 0, languages: lang('JS', 12345) };
  const request = async (query, vars) => {
    if (query === queries.profile) {
      assert.equal(vars.from, '2023-03-03T00:00:00Z');
      return {
        user: {
          login: 'tester',
          followers: { totalCount: 0 },
          contributionsCollection: {
            totalCommitContributions: 0,
            totalPullRequestContributions: 0,
            totalIssueContributions: 0,
            contributionCalendar: { totalContributions: 0, weeks: [{ contributionDays: days }] },
          },
          repositories: { nodes: [one], pageInfo: more },
        },
      };
    }
    assert.equal(vars.after, 'next');
    if (query === queries.repos) return { user: { repositories: { nodes: [two, fork], pageInfo: end } } };
    assert.equal(query, queries.languages);
    assert.equal(vars.id, 'one');
    return { node: { languages: lang('CSS', 5) } };
  };
  const actual = await collect('tester', request, new Date(to + 'T12:00:00Z'));
  assert.equal(actual.repos, 3);
  assert.equal(actual.stars, 3);
  assert.equal(actual.total, 0);
  assert.deepEqual(actual.languages, [
    { name: 'JS', size: 15 },
    { name: 'CSS', size: 5 },
  ]);
  const empty = { ...actual, languages: [], stars: 0, repos: 0 };
  for (const { id, draw, alt } of layout(empty)
    .flat()
    .filter((c) => ['stats', 'languages', 'streak'].includes(c.id))) {
    const src = await draw('light').svg(alt);
    assert.doesNotMatch(src, /Sample data|NaN|undefined|Infinity/);
    assert.equal(XMLValidator.validate(src), true, id);
  }
  days.pop();
  await assert.rejects(collect('tester', request, new Date(to + 'T12:00:00Z')), /expected 365/);
});
