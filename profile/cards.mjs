import { createHash } from 'node:crypto';
import { canvas, fit, group, logo, rect, repeat } from './svg.mjs';
import { config as c, fmt, streaks, percentages } from './data.mjs';
import { pixels } from './pixel-font.mjs';

// A square skyline echoes the playable game's dusk setting.
function skyline(card, x, y, step, columns, height) {
  const { p, square } = card;
  return repeat(columns, (col) => {
    const rows = height[Math.floor(col / 3) % height.length];
    return repeat(rows, (row) => {
      const lit = row % 3 === 1 && col % 3 === 1;
      const color = lit ? p.accent : p.q[col % 3 === 0 ? 1 : 2];
      return square(x + col * step, y - row * step, step - 2, color, 180 + col * 27 + row * 32);
    });
  });
}

function header(mode) {
  const card = canvas(mode, 1280, 358);
  const { p, add, square, text, anim, mark } = card;
  const start = 42;
  const end = 1233;
  add(
    mark(start, 39, '43./332/.21', 8),
    text(start + 38, 58, '@' + c.username, 22, p.muted, 'start', anim(100, 'enter')),
    skyline(card, 965, 273, 15, 18, [4, 7, 5, 8, 3, 6]),
    mark(1038, 102, '.222./23.32/23..2/.222.', 12, 525),
  );
  if (c.status) {
    const fs = fit(c.status, 20, 325);
    add(
      square(end - 24 - Math.round(c.status.length * fs * 0.6), 44, 12, p.accent, 280),
      text(end, 58, c.status, fs, p.accent, 'end', anim(280, 'enter')),
    );
  }

  const rows = pixels(c.name);
  const cols = rows[0].length;
  const across = Math.max(41, cols);
  const step = Math.min(21, 845 / across);
  const size = +(step * 0.86).toFixed(2);
  let seed = 136;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const base = [],
    noise = [],
    ink = [],
    sweep = [];
  for (let i = 0; i < across; i++) {
    for (let j = 0; j < 7; j++) {
      const x = +(start + i * step).toFixed(2);
      const y = +(88 + j * step).toFixed(2);
      const t = Math.round(380 + (1120 * i) / across + j * 18);
      base.push(square(x, y, size, p.q[0]));
      const color = Math.floor(next() * 5);
      if (color) noise.push(rect(x, y, size, size, p.q[color], 3, anim(t, 'noise') + ' opacity="0"'));
      if (rows[j][i] === '1') {
        const shade = mode === 'light' ? (j >= 5 ? 4 : 3) : j < 3 ? 4 : 3;
        ink.push(square(x, y, size, p.q[shade], t, 'letter', 3));
        sweep.push(rect(x, y, size, size, '#FFF3DE', 3, anim(1660 + i * 18, 'shine') + ' opacity="0"'));
      }
    }
  }
  add(base.join(''), noise.join(''), ink.join(''), sweep.join(''));
  add(
    text(start, 276, c.role, fit(c.role, 27, 840), p.fg, 'start', anim(1050, 'enter')),
    group(
      anim(1230, 'enter'),
      logo('location', start - 2, 307, 24, p.q[4]) +
        text(start + 32, 327, c.location, fit(c.location, 21, 225), p.muted) +
        square(start + 272, 316, 7, p.q[2]) +
        text(start + 303, 327, c.education, fit(c.education, 21, 530), p.muted),
    ),
  );
  return card;
}

function featuredGame(mode, game) {
  const card = canvas(mode, 1280, 161);
  const { p, add, text, anim, mark } = card;
  add(
    mark(44, 48, '...4../..44../.4444./444444/..44..', 10),
    text(129, 62, game.name, fit(game.name, 37, 720), p.fg, 'start', anim(180, 'enter')),
    text(130, 101, game.description, fit(game.description, 21, 812), p.muted, 'start', anim(380, 'enter')),
    text(130, 132, game.controls, fit(game.controls, 17, 812), p.muted, 'start', anim(560, 'enter')),
    group(
      anim(680, 'enter'),
      rect(942, 52, 288, 57, p.accentBg, 9) +
        text(964, 89, 'Play in Browser', 24, p.accent) +
        logo('arrow', 1179, 68, 23, p.accent),
    ),
  );
  return card;
}

function about(mode) {
  const card = canvas(mode, 1280, 106 + 57 * c.about.length);
  const { p, add, text, square, anim, title } = card;
  title('About', '4.../43.3/4.3./4...');
  add(
    text(1236, 57, '$ git log --graph', 21, p.muted, 'end', anim(100, 'enter')),
    rect(29, 87, 1222, 49, p.q[0], 8, anim(210, 'enter')),
  );
  c.about.forEach(({ message, date }, i) => {
    const hash = createHash('sha1').update(message, 'utf8').digest('hex').slice(0, 7);
    const y = 111 + i * 57,
      t = 255 + i * 345;
    if (i < c.about.length - 1) add(rect(50, y, 4, 57, p.q[2], 0, anim(t + 75, 'draw')));
    add(
      square(43, y - 9, 18, p.q[i === 0 ? 3 : 2], t, 'pop', 4),
      square(48, y - 4, 8, i === 0 ? p.bg : p.q[4], t + 80, 'pop', 1),
    );
    const x = i === 0 ? 403 : 209;
    add(
      group(
        anim(t + 105, 'enter'),
        text(89, y + 8, hash, 23, p.q[4]) +
          (!i ? text(205, y + 7, '(HEAD -> main)', 21, p.q[4]) : '') +
          text(x, y + 8, message, fit(message, 24, 1055 - x), p.fg) +
          text(1227, y + 7, '<' + date + '>', 20, p.muted, 'end'),
      ),
    );
  });
  return card;
}

function stack(mode) {
  const card = canvas(mode, 1280, 112 + 152 * Math.ceil(c.stack.length / 8));
  const { p, add, text, anim, title } = card;
  title('Tech stack', '4433/..../3322/2211');
  add(text(1236, 57, '$ ls ./tools', 21, p.muted, 'end', anim(90, 'enter')));
  c.stack.forEach((label, i) => {
    const x = 39 + 152 * (i % 8),
      y = 89 + Math.floor(i / 8) * 152;
    add(
      group(
        anim(180 + i * 86, 'flip'),
        rect(x, y, 138, 138, p.q[0], 13) +
          logo(label, x + 43, y + 24, 52, p.fg) +
          text(x + 69, y + 113, label, fit(label, 20, 128), p.fg, 'middle'),
      ),
    );
  });
  return card;
}

const metrics = [
  ['commits', 'Commits'],
  ['prs', 'PRs'],
  ['issues', 'Issues'],
  ['stars', 'Stars'],
  ['repos', 'Repos'],
];
function stats(mode, d) {
  const card = canvas(mode, 630, 410);
  const { p, add, text, square, anim, title, badge } = card;
  title('GitHub stats', '...3/.4.3/.423/3423', 34);
  badge(d.sample);
  const max = Math.max(1, ...metrics.map(([key]) => d[key]));
  metrics.forEach(([key, label], i) => {
    const count = d[key],
      n = Math.ceil((10 * Math.log1p(count)) / Math.log1p(max));
    const cx = 89 + 113 * i;
    for (let row = 0; row < n; row++)
      for (let j = 0; j < 4; j++) {
        const color = p.q[row === n - 1 ? 4 : row >= n * 0.52 ? 3 : row >= n * 0.18 ? 2 : 1];
        add(
          square(cx - 37 + j * 19, 302 - row * 19, 16, color, 200 + i * 127 + row * 90 + j * 27, 'down', 3),
        );
      }
    add(
      text(
        cx,
        306 - n * 19,
        fmt(count),
        fit(fmt(count), 28, 105),
        p.fg,
        'middle',
        anim(400 + i * 127 + n * 90, 'enter'),
      ),
      text(cx, 351, label, 21, p.fg, 'middle', anim(200 + i * 83, 'enter')),
    );
  });
  add(
    rect(33, 365, 564, 1, p.border, 0),
    text(36, 393, 'Activity · 365 days', 18, p.muted),
    text(595, 393, fmt(d.followers) + ' followers', 18, p.muted, 'end'),
  );
  return card;
}

function languages(mode, d) {
  const card = canvas(mode, 630, 410);
  const { p, add, text, square, anim, title, badge } = card;
  title('Languages', '44.3/44.3/..../3222', 34);
  badge(d.sample);
  const rows = percentages(d.languages);
  const cells = rows.flatMap((r, i) => Array(r.pct).fill(p.lang[i]));
  add(
    repeat(100, (i) =>
      square(36 + (i % 10) * 27, 97 + Math.floor(i / 10) * 27, 23, cells[i] ?? p.q[0], 172 + i * 16),
    ),
  );
  if (!rows.length) add(text(465, 233, 'No language data', 21, p.muted, 'middle'));
  rows.forEach(({ name, pct }, i) => {
    const y = 237 + (i - (rows.length - 1) / 2) * 45;
    add(
      group(
        anim(250 + i * 190, 'enter'),
        square(337, y - 15, 17, p.lang[i]) +
          text(368, y, name, fit(name, 22, 163), p.fg) +
          text(594, y, pct + '%', 22, p.muted, 'end'),
      ),
    );
  });
  return card;
}

function dateLabel(iso, year = false) {
  return new Date(iso).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    ...(year ? { year: 'numeric' } : {}),
  });
}
function span(days) {
  if (!days.length) return 'No active days';
  const a = days[0].date,
    b = days.at(-1).date;
  return days.length === 1
    ? dateLabel(a, true)
    : dateLabel(a, a.slice(0, 4) !== b.slice(0, 4)) + ' - ' + dateLabel(b, true);
}
function streak(mode, d) {
  const card = canvas(mode, 1280, 347);
  const { p, add, text, square, anim, title, badge } = card;
  title('Contributions', '..3./.43./.434/3434');
  badge(d.sample, 887, 55);
  const { longest, current } = streaks(d.days);
  const start = new Date(d.days[0].date).getUTCDay();
  const cols = Math.ceil((start + d.days.length) / 7),
    step = +(807 / cols).toFixed(2);
  const x0 = 88,
    y0 = 137,
    cell = +(step - 2.4).toFixed(2);
  let labelX = -50;
  const dates = new Map(longest.map((day, i) => [day.date, i]));
  d.days.forEach(({ date, level }, i) => {
    const col = Math.floor((start + i) / 7),
      row = (start + i) % 7;
    const x = +(x0 + step * col).toFixed(2),
      y = +(y0 + step * row).toFixed(2);
    if (date.endsWith('-01') && x - labelX >= 49 && x < 856) {
      labelX = x;
      add(text(x, 117, dateLabel(date).slice(0, 3), 17, p.muted));
    }
    add(square(x, y, cell, p.q[level], 155 + col * 19 + row * 21));
    if (dates.has(date)) {
      const t = 1600 + dates.get(date) * Math.min(90, 1430 / longest.length);
      add(rect(x, y, cell, cell, p.q[4], 2, anim(t, 'glow') + ` stroke="${p.fg}" stroke-width="1.4"`));
    }
  });
  ['Mon', 'Wed', 'Fri'].forEach((str, i) =>
    add(text(40, Math.round(y0 + step * (2 * i + 1) + 11), str, 17, p.muted)),
  );
  add(
    rect(42, 286, 14, 14, p.q[4], 2, anim(350) + ' stroke="' + p.fg + '" stroke-width="1.4"'),
    text(68, 300, 'Longest streak', 19, p.muted),
    text(693, 300, 'Less', 18, p.muted, 'end'),
    repeat(5, (i) => square(709 + 23 * i, 284, 18, p.q[i], 205 + 96 * i)),
    text(833, 300, 'More', 18, p.muted),
    rect(927, 34, 2, 279, p.border, 0),
  );
  [
    [fmt(d.total), 'contributions', span(d.days)],
    [fmt(current.length), 'current streak', span(current)],
    [fmt(longest.length), 'longest streak', span(longest)],
  ].forEach(([v, label, range], i) => {
    const y = 70 + i * 99;
    const value = i === 0 ? v : v + (v === '1' ? ' day' : ' days');
    const sz = fit(value, 28, 120);
    add(
      group(
        anim(490 + 510 * i, 'enter'),
        text(960, y, value, sz, p.q[4]) +
          text(960 + Math.round(value.length * sz * 0.6) + 14, y, label, fit(label, 18, 148), p.fg) +
          text(960, y + 29, range, fit(range, 18, 288), p.muted),
      ),
    );
  });
  return card;
}

function projects(mode) {
  const card = canvas(mode, 1280, 94);
  const { p, add, square, title } = card;
  title('Selected projects', '.33./4334/4..4/4444');
  add(repeat(35, (i) => square(438 + i * 23, 39, 17, p.q[Math.floor(i / 7)], 200 + i * 29)));
  return card;
}
const projectMarks = {
  agents: '..44.../..44.../...3.../.33333./.3...3./44...22/44...22',
  store: '.44444./3333333/4343434/......./.4...4./.4.2.4./.44444.',
  art: '4444444/4.....4/4...2.4/4.3...4/4333.34/4333334/4444444',
  city: '....44./....42./.33.44./.23.42./.334444/4334424/4434444',
};
function wrap(s, limit) {
  const lines = [];
  for (const word of s.split(/\s+/)) {
    if (!lines.length || lines.at(-1).length + word.length + 1 > limit) lines.push(word);
    else lines[lines.length - 1] += ' ' + word;
  }
  return lines;
}
function project(mode, item) {
  const card = canvas(mode, 630, 274);
  const { p, add, anim, mark, text } = card;
  const lines = wrap(item.description, 39);
  if (lines.length > 3) throw new Error(`Shorten the description for ${item.name} to three lines.`);
  add(
    mark(34, 33, projectMarks[item.icon] ?? projectMarks.agents, 6, 90),
    text(94, 64, item.name, fit(item.name, 28, 451), p.fg, 'start', anim(220, 'enter')),
    group(anim(520, 'enter'), logo('arrow', 563, 35, 33, p.q[4])),
  );
  lines.forEach((line, i) =>
    add(text(35, 118 + i * 31, line, fit(line, 23, 560), p.muted, 'start', anim(380 + i * 120, 'enter'))),
  );
  const size = fit(item.language, 20, 157);
  add(
    group(
      anim(770, 'enter'),
      `<circle cx="44" cy="222" r="8" fill="${item.language === 'C#' ? p.q[2] : p.q[3]}"/>` +
        text(63, 229, item.language, size),
    ),
  );
  let x = 596;
  const space = 510 - Math.ceil(size * 0.61 * item.language.length) - item.tags.length * 30;
  const fs = fit(item.tags.join(''), 18, space);
  item.tags.toReversed().forEach((tag, i) => {
    const width = Math.ceil(tag.length * fs * 0.6) + 22;
    x -= width;
    add(
      group(
        anim(1220 - i * 120, 'enter'),
        rect(x, 204, width, 36, p.q[0], 7) + text(x + width / 2, 228, tag, fs, p.muted, 'middle'),
      ),
    );
    x -= 9;
  });
  return card;
}
function button(mode, label, icon) {
  const card = canvas(mode, 296, 98);
  const { p, add, text, anim } = card;
  const size = fit(label, 24, 155);
  add(
    group(anim(50, 'flip'), logo(icon, 24, 32, 34, p.fg)),
    text(76, 58, label, size, p.fg, 'start', anim(240, 'enter')),
    group(anim(470, 'enter'), logo('arrow', 246, 36, 26, p.q[4])),
  );
  return card;
}
function footer(mode) {
  const card = canvas(mode, 1280, 116);
  const { p, add, anim, square, text } = card;
  add(
    group(anim(65, 'enter'), logo('terminal', 37, 43, 30, p.q[4]) + text(83, 66, 'git push origin main', 23)),
  );
  add(repeat(26, (i) => square(396 + 21 * i, 49, 17, p.q[Math.min(4, 1 + Math.floor(i / 7))], 250 + i * 59)));
  add(text(1237, 66, 'Everything up-to-date', 21, p.muted, 'end', anim(2060, 'enter')));
  return card;
}

export function layout(d) {
  const label = d.sample ? 'Sample data. ' : '';
  const { current, longest } = streaks(d.days);
  const { instagram, github, linkedin, email } = c.links;
  const links = [
    instagram
      ? [
          'Instagram',
          'instagram',
          instagram.startsWith('https://')
            ? instagram
            : `https://www.instagram.com/${instagram.replace(/^@/, '')}/`,
        ]
      : ['Repositories', 'repos', github + '?tab=repositories'],
    ['GitHub', 'github', github],
    ['LinkedIn', 'linkedin', linkedin],
    ['Email', 'email', email.startsWith('mailto:') ? email : 'mailto:' + email],
  ];
  const one = (id, draw, alt, url) => ({ id, draw, alt, url });
  const pairs = c.projects.map((item, i) =>
    one(
      'project-' + (i + 1),
      (mode) => project(mode, item),
      `${item.name} · ${item.language}. ${item.description} ${item.tags.join(', ')}`,
      item.url,
    ),
  );
  return [
    [
      one(
        'header',
        header,
        [c.fullName, c.role, c.location, c.education, c.status].filter(Boolean).join(' · '),
      ),
    ],
    ...(c.game
      ? [
          [
            one(
              'rooftop-sprint',
              (mode) => featuredGame(mode, c.game),
              'Play ' + c.game.name + ' in browser. ' + c.game.description + ' ' + c.game.controls,
              c.game.url,
            ),
          ],
        ]
      : []),
    [one('about', about, 'About. ' + c.about.map((a) => a.date + ' — ' + a.message).join('. '))],
    [one('stack', stack, 'Tech stack. ' + c.stack.join(', '))],
    [
      one(
        'stats',
        (mode) => stats(mode, d),
        label +
          metrics.map(([key, k]) => fmt(d[key]) + ' ' + k).join(', ') +
          ', ' +
          fmt(d.followers) +
          ' followers.',
      ),
      one(
        'languages',
        (mode) => languages(mode, d),
        label +
          'Languages by repository bytes. ' +
          (percentages(d.languages)
            .map((l) => l.name + ' ' + l.pct + '%')
            .join(', ') || 'No language data.'),
      ),
    ],
    [
      one(
        'streak',
        (mode) => streak(mode, d),
        label +
          `${fmt(d.total)} contributions from ${span(d.days)}. Current streak ${current.length} days (${span(current)}). Longest ${longest.length} days (${span(longest)}).`,
      ),
    ],
    [one('projects', projects, 'Selected projects')],
    pairs.slice(0, 2),
    pairs.slice(2),
    links.map(([label, icon, url]) =>
      one('link-' + icon, (mode) => button(mode, label, icon), label + ' · ' + c.fullName, url),
    ),
    [one('footer', footer, 'git push origin main — Everything up-to-date')],
  ];
}
