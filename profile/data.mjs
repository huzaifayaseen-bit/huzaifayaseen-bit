import { readFile } from 'node:fs/promises';

export const config = JSON.parse(await readFile(new URL('./config.json', import.meta.url), 'utf8'));
export const cache = new URL('./data/github.json', import.meta.url);
export const dayMs = 86_400_000;
export const isoDay = (d) => new Date(d).toISOString().slice(0, 10);
export const offset = (date, n) => isoDay(Date.parse(date) + n * dayMs);
export const fmt = (n) => n.toLocaleString('en-US');

export function assertValid(data) {
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  const fail = (message) => {
    throw new Error(`Invalid profile data: ${message}`);
  };
  for (const key of ['commits', 'prs', 'issues', 'stars', 'repos', 'followers', 'total']) {
    if (!count(data[key])) fail(key);
  }
  if (!Array.isArray(data.days) || data.days.length !== 365) fail('expected 365 days');
  for (const [i, day] of data.days.entries()) {
    if (day.date !== offset(data.to, i - 364) || !count(day.count) || !count(day.level) || day.level > 4)
      fail('incomplete calendar');
  }
  if (data.days.reduce((n, d) => n + d.count, 0) !== data.total) fail('contribution total');
  if (!Array.isArray(data.languages) || data.languages.some((l) => !l.name || !count(l.size)))
    fail('languages');
  return data;
}

export function streaks(days) {
  let run = [],
    longest = [];
  for (const day of days) {
    if (day.count === 0) {
      run = [];
      continue;
    }
    if (run.length && offset(run.at(-1).date, 1) !== day.date) run = [];
    run.push(day);
    if (run.length >= longest.length) longest = run.slice();
  }
  // A day still in progress does not break yesterday's streak.
  let i = days.length - 1;
  if (i >= 0 && !days[i].count) i--;
  const current = [];
  for (; i >= 0 && days[i].count; --i) {
    if (current.length && offset(days[i].date, 1) !== current[0].date) break;
    current.unshift(days[i]);
  }
  return { current, longest };
}

// Largest-remainder apportionment keeps the square count and the legend identical.
export function percentages(languages) {
  const sorted = languages.filter((l) => l.size > 0).toSorted((a, b) => b.size - a.size);
  if (sorted.length > 6) {
    const rest = sorted.splice(5);
    sorted.push({ name: 'Other', size: rest.reduce((s, l) => s + l.size, 0) });
  }
  const total = sorted.reduce((s, l) => s + l.size, 0);
  const rows = sorted.map(({ name, size }) => ({
    name,
    pct: Math.floor((size * 100) / total),
    remainder: (size * 100) % total,
  }));
  const extra = 100 - rows.reduce((s, l) => s + l.pct, 0);
  for (const row of rows.toSorted((a, b) => b.remainder - a.remainder).slice(0, extra)) row.pct++;
  return rows.filter((l) => l.pct > 0);
}

// An explicitly labelled, deterministic demonstration, never written to the GitHub cache.
export function sample(to = isoDay(Date.now())) {
  let seed = 1987;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
  const days = Array.from({ length: 365 }, (_, i) => {
    const active = (i >= 185 && i < 204) || i >= 359 || random() > 0.46;
    const count = active ? Math.ceil(9 * random() ** 2) : 0;
    return { date: offset(to, i - 364), count, level: Math.min(4, Math.ceil(count / 2)) };
  });
  return assertValid({
    sample: true,
    to,
    days,
    total: days.reduce((s, d) => s + d.count, 0),
    commits: 416,
    prs: 38,
    issues: 12,
    stars: 64,
    repos: 21,
    followers: 32,
    languages: ['TypeScript', 'Python', 'JavaScript', 'C#', 'CSS', 'HTML'].map((name, i) => ({
      name,
      size: [42, 24, 14, 10, 6, 4][i],
    })),
  });
}

export async function loadData() {
  let data;
  try {
    data = JSON.parse(await readFile(cache, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    return sample();
  }
  if (data.username?.toLowerCase() !== config.username.toLowerCase()) {
    console.warn('Ignoring data for a different GitHub account.');
    return sample();
  }
  return assertValid(data);
}
