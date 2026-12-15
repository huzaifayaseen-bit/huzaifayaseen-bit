import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { config } from './data.mjs';
import { esc } from './svg.mjs';

// Use the actual README markup. Select a specific source for each pane so that
// both themes can be inspected at once regardless of the browser preference.
async function sheet(inline) {
  const md = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  let page = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(config.fullName)} · GitHub profile preview</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f6f8fa;color:#1f2328;font:14px system-ui,sans-serif}
body:has(#dark:checked){background:#0d1117;color:#f0f6fc}
header{position:sticky;top:0;z-index:2;background:inherit;border-bottom:1px solid #8884}
nav{max-width:962px;padding:14px 24px;margin:auto;display:flex;align-items:center;gap:8px}
strong{flex:1;font:600 15px ui-monospace,monospace}
label{cursor:pointer;padding:7px 13px;border-radius:7px;border:1px solid #8886;font-weight:550}
input{position:absolute;width:1px;height:1px;opacity:0}
input:focus-visible+label{outline:2px solid #4081bb}
input:checked+label{color:#fff;background:#30171a;border-color:#703135}
#dark:checked+label{background:#fbf3ec;color:#1e0b0c}
body:has(#dark:checked) .light,body:has(#light:checked) .dark{display:none}
section{margin:24px auto;max-width:962px;padding:24px 32px 32px;border:1px solid #d1d9e0;border-radius:10px;background:white}
.dark{background:#0d1117;color:#f0f6fc;border-color:#3d444d}
h2{margin:0 0 19px;font:500 13px ui-monospace,monospace}
h2 span{opacity:.65;float:right}
p{display:flex;justify-content:space-between;align-items:center;margin:0 0 16px}
p:last-child{margin-bottom:0}
a,img,picture{display:block}img{width:100%}
@media(max-width:720px){section{margin:8px 0;padding:10px}nav{padding:10px;gap:4px}strong{font-size:12px}label{padding:6px 8px}p{margin-bottom:8px}h2{margin:4px 0 12px}}
</style></head><body>
<header><nav aria-label="Preview settings"><strong>@${esc(config.username)}</strong>
<input id="light" type="radio" name="theme" checked><label for="light">Light</label>
<input id="dark" type="radio" name="theme"><label for="dark">Dark</label>
<input id="both" type="radio" name="theme"><label for="both">Both</label>
</nav></header><main>`;
  for (const mode of ['light', 'dark']) {
    let pane = md.replace(
      /<picture>.*?<img src="([^"]+)-light.svg" (.*?)><\/picture>/g,
      (_, path, attrs) => `<img src="${path}-${mode}.svg" ${attrs}>`,
    );
    pane = pane.replace(
      /(<a href="[^"]+")><img src="([^"]+)" width="(\d+)%"/g,
      '$1 style="width:$3%" target="_blank" rel="noopener noreferrer"><img src="$2"',
    );
    if (inline) {
      for (const [, src] of pane.matchAll(/src="(\.\/profile\/cards\/[a-z0-9-]+\.svg)"/g)) {
        const bytes = await readFile(new URL('../' + src, import.meta.url));
        pane = pane.replace(src, 'data:image/svg+xml;base64,' + bytes.toString('base64'));
      }
    }
    pane = pane.replace(
      /<img src="([^"]+)"(?: width="(\d+)%")? alt="([^"]*)">/g,
      (_, src, width, alt) =>
        `<picture style="width:${width || 100}%"><source media="(prefers-reduced-motion: reduce)" srcset="${src}#still"><img src="${src}" alt="${alt}"></picture>`,
    );
    page += `<section class="${mode}"><h2>${esc(config.username)} / README.md<span>${mode}</span></h2>${pane}</section>`;
  }
  return page + '</main></body></html>';
}

if (process.argv.includes('--export')) {
  await mkdir(new URL('./data/', import.meta.url), { recursive: true });
  await writeFile(new URL('./data/preview.html', import.meta.url), await sheet(true));
  console.log('Offline copy written to profile/data/preview.html');
} else {
  const port = Number(process.env.PORT || 4173);
  createServer(async (req, res) => {
    try {
      const path = req.url.split('?')[0];
      const home = ['/', '/preview.html'].includes(path);
      if (!home && !/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(path)) {
        res.writeHead(404);
        res.end();
        return;
      }
      const bytes = home ? await sheet(false) : await readFile(new URL('..' + path, import.meta.url));
      res.writeHead(200, {
        'Content-Type': (home ? 'text/html' : 'image/svg+xml') + '; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(bytes);
    } catch (e) {
      console.error(e.message);
      res.writeHead(500);
      res.end('Run npm run render first.');
    }
  }).listen(port, '127.0.0.1', () => console.log(`Profile preview at http://127.0.0.1:${port}/`));
}
