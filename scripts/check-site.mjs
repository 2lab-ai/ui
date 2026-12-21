// Check static HTML first, then load the published client to check the interactive controls.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Window } from 'happy-dom';

const base = (process.env.SITE_BASE ?? '/ui/').replace(/\/+$/, '');
const out = join('site-dist', base);
const canonical = 'https://www.2lab.ai/ui';
const window = new Window({
  url: `https://www.2lab.ai${base}/docs/icons`,
  settings: { disableCSSFileLoading: true, disableJavaScriptFileLoading: true, disableJavaScriptEvaluation: true },
});
const parser = new window.DOMParser();
const read = (file) => readFileSync(join(out, file), 'utf8');
const parse = (file) => parser.parseFromString(read(file), 'text/html');
const home = parse('index.html');
for (const el of home.querySelectorAll('link[rel="stylesheet"], script[src]')) {
  const path = el.getAttribute('href') || el.getAttribute('src');
  if (path === 'https://www.googletagmanager.com/gtag/js?id=G-R7C8CHD45C') continue;
  assert.ok(path.startsWith(`${base}/`) && existsSync(join('site-dist', path)), `Missing asset ${path}`);
}
assert.ok(home.querySelector('main h1')?.textContent.includes('Agent UI'), 'No introduction without JavaScript');
const image = home.querySelector('meta[property="og:image"]')?.getAttribute('content');
assert.equal(image, 'https://www.2lab.ai/ui/social.png');
const png = readFileSync(join(out, 'social.png'));
assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
const pages = new Set(Array.from(home.querySelectorAll('a[data-link]'), (a) => a.getAttribute('href')));
pages.delete(base || '/');
const guides = ['installation', 'theming', 'icons', 'kit', 'sound'];
if (existsSync('site/designs.ts')) guides.push('designs');
for (const guide of guides) {
  assert.ok(pages.has(`${base}/docs/${guide}`), `Missing guide ${guide}`);
}
for (const slug of readdirSync('src/components')) {
  if (!existsSync(join('src/components', slug, 'docs.ts'))) continue;
  assert.ok(pages.has(`${base}/components/${slug}`), `Missing component ${slug}`);
}
const urls = new Set();
const titles = new Set();
const descriptions = new Set();
for (const page of [base, ...pages]) {
  const path = page.slice(base.length);
  const doc = path ? parse(`${path}.html`) : home;
  const url = canonical + path;
  if (path) urls.add(url);
  assert.equal(doc.querySelectorAll('main h1').length, 1, page);
  assert.ok(doc.querySelector('script[type="module"][src]'), `Missing app script on ${page}`);
  assert.equal(doc.querySelector('link[rel="canonical"]')?.getAttribute('href'), url);
  assert.equal(doc.querySelector('meta[property="og:url"]')?.getAttribute('content'), url);
  const description = doc.querySelector('meta[name="description"]')?.getAttribute('content');
  assert.ok(description && doc.title, `Missing page metadata on ${page}`);
  const schema = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent);
  assert.doesNotMatch(doc.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '', /\bnoindex\b/i, page);
  const gaLoaders = doc.querySelectorAll('script[data-ga4="loader"]');
  const gaConfigs = doc.querySelectorAll('script[data-ga4="config"]');
  assert.equal(gaLoaders.length, 1, `Expected one GA4 loader on ${page}`);
  assert.equal(gaConfigs.length, 1, `Expected one GA4 config on ${page}`);
  assert.equal(gaLoaders[0].getAttribute('src'), 'https://www.googletagmanager.com/gtag/js?id=G-R7C8CHD45C');
  assert.match(gaConfigs[0].textContent ?? '', /G-R7C8CHD45C/);
  assert.equal(schema.url, url);
  assert.equal(schema.description, description);
  if (path.startsWith('/components/')) {
    assert.match(doc.querySelector('#inst')?.textContent, /import '@2lab.ai\/ui\//);
    assert.ok(doc.querySelector('#usage')?.textContent, `Missing usage on ${page}`);
  }
  titles.add(doc.title);
  descriptions.add(description);
}
assert.equal(titles.size, pages.size + 1, 'Duplicate titles');
assert.equal(descriptions.size, pages.size + 1, 'Duplicate descriptions');
const xml = parser.parseFromString(read('sitemap.xml'), 'application/xml');
const listed = Array.from(xml.querySelectorAll('loc'), (loc) => loc.textContent);
assert.deepEqual(new Set(listed), urls);
assert.equal(listed.length, urls.size);
console.log(`check-site: ${titles.size} unique pages, ${listed.length} sitemap entries`);

// Icon and sound examples are a readable reference until the client wires up their actions.
function checkButtons(doc, selector, disabled) {
  const buttons = [...doc.querySelectorAll(selector)];
  assert.ok(buttons.length, `Missing examples for ${selector}`);
  assert.ok(
    buttons.every((button) => button.disabled === disabled),
    `Expected ${selector} disabled=${disabled}`,
  );
}
const icons = '.ic-grid button';
const cues = '.snd-board button';
checkButtons(parse('docs/icons.html'), icons, true);
checkButtons(parse('docs/sound.html'), cues, true);

const { document, location, customElements, HTMLElement, history, MutationObserver } = window;
Object.assign(globalThis, { window, document, location, customElements, HTMLElement, history, MutationObserver });
document.write(read('docs/icons.html'));
const entry = document.querySelector('script[type="module"][src]').getAttribute('src');
await import(pathToFileURL(join('site-dist', entry)).href);
checkButtons(document, icons, false);
document.querySelector(`aside a[href="${base}/docs/sound"]`).click();
checkButtons(document, cues, false);
document.querySelector(`aside a[href="${base}/docs/icons"]`).click();
checkButtons(document, icons, false);
history.replaceState(null, '', `${base}/private-check`);
window.dispatchEvent(new window.PopStateEvent('popstate'));
assert.ok(document.querySelector('meta[name="robots"][content="noindex"]'));
assert.equal(document.querySelectorAll('script[data-ga4]').length, 0, 'No GA4 tags on noindex routes');
history.replaceState(null, '', `${base}/docs/icons`);
window.dispatchEvent(new window.PopStateEvent('popstate'));
assert.equal(document.querySelectorAll('script[data-ga4="loader"]').length, 1, 'GA4 loader returns on public routes');
assert.equal(document.querySelectorAll('script[data-ga4="config"]').length, 1, 'GA4 config returns on public routes');
await window.happyDOM.close();
console.log('check-site: icon and sound buttons skip Tab in static HTML and work after startup and navigation');
