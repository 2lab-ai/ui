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
  // The same pre-rendered files are served on preview domains.
  assert.equal(doc.querySelectorAll('script[data-ga4], script[src^="https:"], script[src^="//"]').length, 0, page);
  for (const script of doc.querySelectorAll('script')) {
    assert.doesNotMatch(script.textContent, /googletagmanager|\bgtag\s*\(/, page);
  }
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
const id = process.env.VITE_GA_MEASUREMENT_ID ?? 'G-R7C8CHD45C';
const disabled = `ga-disable-${id}`;
const loader = () => document.querySelector('script[data-ga4="loader"]');
const commands = () => Array.from(window.dataLayer ?? [], (args) => Array.from(args));
const views = () => commands().filter(([command, action]) => command === 'event' && action === 'page_view');
function visit(url) {
  window.happyDOM.setURL(url);
  window.dispatchEvent(new window.PopStateEvent('popstate'));
}
function untracked(url) {
  assert.equal(loader(), null, url);
  assert.deepEqual(commands(), [], url);
}

// Serve the real built client with a stale, public HTML shell on a preview domain.
window.happyDOM.setURL(`https://ui-preview.vercel.app${base}/docs/icons`);
Object.defineProperty(document, 'referrer', { value: 'https://news.example/path?token=secret#secret' });
await import(pathToFileURL(join('site-dist', entry)).href);
checkButtons(document, icons, false);
untracked(location.href);
document.querySelector(`aside a[href="${base}/docs/sound"]`).click();
checkButtons(document, cues, false);
untracked(location.href);
for (const url of [
  'http://localhost:5173/ui/docs/icons',
  'https://www.2lab.ai.example/ui/docs/icons',
  'https://2lab.ai/ui/docs/icons',
  'http://www.2lab.ai/ui/docs/icons',
  'https://www.2lab.ai/docs/icons',
  `${canonical}/docs/unknown`,
  `${canonical}/components/unknown`,
  `${canonical}/private-check`,
  `${canonical}/lib/index.js`,
]) {
  visit(url);
  untracked(url);
}
if (base === '/ui' && /^G-[A-Z0-9]+$/.test(id)) {
  const iconsUrl = `${canonical}/docs/icons`;
  document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="follow, NOINDEX" id="opt-out">');
  visit(iconsUrl);
  untracked(iconsUrl);
  document.getElementById('opt-out').remove();
  window[disabled] = true;
  visit(iconsUrl);
  untracked(iconsUrl);
  window[disabled] = false;
  visit(`${iconsUrl}?token=secret#secret`);
  checkButtons(document, icons, false);
  const tag = loader();
  assert.equal(tag?.src, `https://www.googletagmanager.com/gtag/js?id=${id}`);
  assert.equal(tag.referrerPolicy, 'no-referrer');
  assert.deepEqual(views(), [
    [
      'event',
      'page_view',
      {
        page_location: iconsUrl,
        page_title: 'Icons — 2lab/ui',
        page_referrer: 'https://news.example',
        send_to: id,
      },
    ],
  ]);
  assert.deepEqual(
    commands().map(([name]) => name),
    ['js', 'set', 'config', 'event'],
  );
  document.querySelector('#theme').click();
  visit(`${iconsUrl}?other=secret`);
  assert.equal(views().length, 1, 'UI updates and query changes are not page views');
  document.querySelector('aside a[href="/ui/docs/sound"]').click();
  checkButtons(document, cues, false);
  assert.equal(views()[1][2].page_location, `${canonical}/docs/sound`);
  assert.equal(views()[1][2].page_referrer, '');
  visit(`${canonical}/private-check?token=secret`);
  assert.ok(document.querySelector('meta[name="robots"][content="noindex"]'));
  assert.equal(window[disabled], true, 'Pause collection on unknown routes');
  assert.equal(views().length, 2);
  visit(`${canonical}/docs/sound`);
  assert.equal(window[disabled], false);
  assert.equal(views().length, 3, 'Returning from an unknown route is a fresh visit');
  assert.equal(loader(), tag, 'Keep the same script across navigation');
  assert.equal(document.querySelectorAll('script[data-ga4]').length, 1);
  assert.deepEqual(
    commands().filter(([name]) => name === 'config'),
    [['config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false }]],
  );
  assert.doesNotMatch(JSON.stringify(commands()), /secret|private-check|news\.example\/path/);
  console.log('check-site: one sanitized GA4 view per public navigation, no preview or noindex collection');
}
await window.happyDOM.close();
console.log('check-site: icon and sound buttons skip Tab in static HTML and work after startup and navigation');
