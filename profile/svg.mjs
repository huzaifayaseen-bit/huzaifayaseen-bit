import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';
import sharp from 'sharp';

export const themes = {
  light: {
    bg: '#FBF3EC',
    border: '#EAD3CC',
    fg: '#1E0B0C',
    muted: '#7A5E5A',
    q: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    face: ['#FFDBCF', '#F9B8A8', '#F58877', '#ED5147', '#CC151F', '#8A1018', '#460D14'],
    lang: ['#9A0B10', '#E1141A', '#F07870', '#F7B2A8', '#A66362', '#50252A'],
  },
  dark: {
    bg: '#140A0B',
    border: '#2E1A1C',
    fg: '#FBF3EC',
    muted: '#A98F8B',
    q: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    face: ['#440D10', '#791017', '#B1121B', '#E4272D', '#FF605D', '#FF9990', '#FFCEB9'],
    lang: ['#FF5A5E', '#B91822', '#F18D83', '#FFD0BC', '#A86F75', '#692432'],
  },
};
export const esc = (str) =>
  String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll("'", '&apos;');
export const fit = (s, size, width) =>
  Math.min(size, Math.floor(width / (0.605 * Math.max(1, [...String(s)].length))));
export const rect = (x, y, w, h, fill, rx = 3, attr = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${attr}/>`;
export const group = (attr, content) => `<g${attr}>${content}</g>`;
export const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const font = await readFile(
  new URL(
    '../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2',
    import.meta.url,
  ),
);
const subsets = new Map();

async function embed(chars) {
  const text = [...chars].sort().join('');
  if (!subsets.has(text)) {
    const small = await subsetFont(font, text, {
      targetFormat: 'woff2',
      keepFeatures: [],
      noLayoutClosure: true,
      noHinting: true,
    });
    subsets.set(text, small.toString('base64'));
  }
  return subsets.get(text);
}

// Each animation runs on the same clock. The varying start time is inside the
// keyframes, so even the last square clears before the next cycle begins.
export function canvas(mode, width, height) {
  const p = themes[mode],
    styles = new Map(),
    chars = new Set();
  const body = [];
  const add = (...markup) => body.push(...markup);
  function text(x, y, s, size = 24, color = p.fg, align = 'start', attr = '') {
    for (const c of String(s)) chars.add(c);
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${align}"${attr}>${esc(s)}</text>`;
  }
  function anim(ms = 0, kind = 'pop') {
    const tick = Math.round(ms / 24),
      name = kind + tick;
    if (!styles.has(name)) {
      const t = tick / 5;
      const start = {
        pop: 'scale(.22)',
        flip: 'scaleX(.05)',
        down: 'translateY(-22px)',
        enter: 'translateY(6px)',
        draw: 'scaleY(0)',
        fill: 'scaleX(0)',
        letter: 'scale(.5)',
      }[kind];
      const end = +(95 + Math.min(t / 8, 3)).toFixed(2);
      let frames;
      if (kind === 'noise') {
        frames = `0%,${t}%{opacity:.89}${t + 2}%,100%{opacity:0}`;
      } else if (kind === 'shine') {
        frames = `0%,${t}%{opacity:0}${t + 2}%{opacity:.62}${t + 6}%,100%{opacity:0}`;
      } else if (kind === 'glow') {
        frames = `0%,${t}%{opacity:0}${t + 1}%,${end}%{opacity:1}100%{opacity:0}`;
      } else {
        const dur = kind === 'draw' ? 2.8 : kind === 'flip' ? 3.7 : 2.4;
        const bounce = ['pop', 'letter', 'down'].includes(kind)
          ? `${t + 1.7}%{opacity:1;transform:scale(1.055)}`
          : '';
        frames = `0%,${t}%{opacity:0;transform:${start}}${bounce}${t + dur}%,${end}%{opacity:1;transform:none}100%{opacity:0;transform:scale(.9)}`;
      }
      const origin = kind === 'draw' ? 'center top' : kind === 'fill' ? 'left center' : 'center';
      styles.set(
        name,
        `.${name}{transform-box:fill-box;transform-origin:${origin};animation:${name} 12s ease-in-out infinite}@keyframes ${name}{${frames}}`,
      );
    }
    return ` class="${name}"`;
  }
  function square(x, y, size, color, ms, kind = 'pop', rx = 2) {
    return rect(x, y, size, size, color, rx, ms === undefined ? '' : anim(ms, kind));
  }
  function mark(x, y, pattern, step = 7, ms = 0) {
    return pattern
      .split('/')
      .map((row, r) =>
        [...row]
          .map((s, c) =>
            s === '.'
              ? ''
              : square(x + c * step, y + r * step, step - 1, p.q[+s], ms + 30 * (c + r), 'pop', 1),
          )
          .join(''),
      )
      .join('');
  }
  function title(label, pattern, x = 40, y = 58) {
    add(
      mark(x, y - 24, pattern, 7),
      text(
        x + 46,
        y,
        label,
        30,
        p.fg,
        'start',
        anim(70, 'enter') + ' stroke="' + p.fg + '" stroke-width=".45"',
      ),
    );
  }
  function badge(sample, x = width - 36, y = 49) {
    if (!sample) return;
    add(
      rect(x - 159, y - 23, 159, 33, p.q[0], 7),
      square(x - 145, y - 11, 9, p.q[3], 120),
      text(x - 13, y, 'Sample data', 17, p.muted, 'end'),
    );
  }
  async function svg(alt) {
    const base = await embed(chars);
    return `<svg id="still" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title">
<title id="title">${esc(alt)}</title>
<style>
@font-face{font-family:'JetBrains Mono';font-weight:600;src:url(data:font/woff2;base64,${base}) format('woff2')}
text{font-family:'JetBrains Mono',monospace;font-weight:600;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
${[...styles.values()].join('\n')}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
#still:target *{animation:none!important}
</style>
${rect(1, 1, width - 2, height - 2, p.bg, Math.min(21, Math.floor(height / 6)), ` stroke="${p.border}" stroke-width="2"`)}
${body.join('\n')}
</svg>\n`;
  }
  return { p, mode, width, height, add, text, anim, square, mark, title, badge, svg };
}

const iconPaths = {
  linkedin: 'M3 3H21V21H3Z M7.5 10V17 M7.5 7V7.1 M11.5 17V10 M11.5 13C11.5 9 17 9 17 13V17',
  'c#': 'M12 5Q3 0 3 12T12 19 M16 7L14 18 M21 7L19 18 M13 11H23 M12 15H22',
  repos: 'M3 5H10L12 8H21V20H3Z M3 8H12',
  email: 'M2 5H22V19H2Z M2 6L12 14L22 6',
  arrow: 'M6 18L18 6 M6 6H18V18',
  location: 'M12 22C9 18 4 13 4 9A8 8 0 1 1 20 9C20 13 15 18 12 22Z M9 9H15V14H9Z',
  terminal: 'M3 5L10 12L3 19 M12 19H22',
  generic: 'M9 5L2 12L9 19 M15 5L22 12L15 19',
};
const iconIndex = new Map(
  Object.values(icons)
    .filter((i) => i.slug)
    .map((i) => [i.slug, i.path]),
);
export function logo(name, x, y, size, color) {
  const key = name.toLowerCase().replaceAll(' ', '').replaceAll('.', 'dot');
  const d = iconIndex.get(key);
  const path = d
    ? `fill="${color}" d="${d}"`
    : `fill="none" stroke="${color}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" d="${iconPaths[key] ?? iconPaths.generic}"`;
  return `<path transform="translate(${x} ${y}) scale(${size / 24})" ${path}/>`;
}

// Optional source-pixel polygon isolates a face even against a textured background.
function inside(x, y, polygon) {
  let yes = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = polygon[i],
      [c, d] = polygon[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes;
  }
  return yes;
}
export async function portrait({ file, crop, outline }) {
  const img = sharp(fileURLToPath(new URL(file, import.meta.url))).autoOrient();
  const { width, height } = (await img.metadata()).autoOrient;
  const size = crop?.size ?? Math.min(width, height);
  const left = crop?.left ?? Math.floor((width - size) / 2),
    top = crop?.top ?? Math.floor((height - size) / 2);
  const buf = await img
    .extract({ left, top, width: size, height: size })
    .resize(40, 40)
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer();
  const values = Array.from({ length: 1600 }, (_, i) => {
    const [r, g, b, a] = buf.subarray(i * 4, i * 4 + 4);
    const x = left + (((i % 40) + 0.5) * size) / 40,
      y = top + ((Math.floor(i / 40) + 0.5) * size) / 40;
    if (
      a < 80 ||
      (outline?.length ? !inside(x, y, outline) : Math.hypot(r - buf[0], g - buf[1], b - buf[2]) < 32)
    )
      return null;
    return 0.3 * r + 0.59 * g + 0.11 * b;
  });
  const sorted = values.filter((v) => v !== null).sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.05)],
    hi = sorted[Math.floor(sorted.length * 0.97)];
  return values.map((v) =>
    v === null ? null : Math.max(0, Math.min(6, Math.round((6 * (v - lo)) / Math.max(1, hi - lo)))),
  );
}
