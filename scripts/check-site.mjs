// Check the published files without executing the site's JavaScript.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Window } from 'happy-dom';

const base = (process.env.SITE_BASE ?? '/ui/').replace(/\/+$/, '');
const out = join('site-dist', base);
const canonical = 'https://www.2lab.ai/ui';
const window = new Window();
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
