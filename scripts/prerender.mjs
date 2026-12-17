// Render the same router, registry and templates as the browser. No demo code runs during the build.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Window } from 'happy-dom';
import { runnerImport } from 'vite';

const base = `${(process.env.SITE_BASE ?? '/ui/').replace(/\/+$/, '')}/`;
const out = join('site-dist', base);
const window = new Window({
  url: `https://www.2lab.ai${base}`,
  settings: { disableCSSFileLoading: true, disableJavaScriptFileLoading: true, disableJavaScriptEvaluation: true },
});
const { document, location, customElements, HTMLElement } = window;
Object.assign(globalThis, { window, document, location, customElements, HTMLElement });
document.write(readFileSync(join(out, 'index.html'), 'utf8'));
await runnerImport(resolve('site/main.ts'), { base, resolve: { alias: { '@2lab.ai/ui': resolve('src') } } });

function save(file) {
  // The client replaces this markup on startup. Until then, these examples have no action.
  for (const button of document.querySelectorAll('.ic-grid button, .snd-board button')) button.disabled = true;
  const target = join(out, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `<!doctype html>\n${document.documentElement.outerHTML}\n`);
}

save('index.html');
const links = new Set(Array.from(document.querySelectorAll('a[data-link]'), (a) => a.getAttribute('href')));
links.delete(base.slice(0, -1) || '/');
const entries = [];
for (const href of links) {
  const path = href.slice(base.length);
  if (!href.startsWith(base) || !/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path)) throw new Error(`Invalid route ${href}`);
  window.history.replaceState(null, '', href);
  window.dispatchEvent(new window.PopStateEvent('popstate'));
  const url = document.querySelector('link[rel="canonical"]').getAttribute('href');
  if (!url) throw new Error(`Missing documentation for ${href}`);
  save(`${path}.html`);
  entries.push(`  <url><loc>${url}</loc></url>`);
}
// The parent sitemap covers /ui. This sitemap lives under /ui/ and lists its children.
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`,
);
await window.happyDOM.close();
