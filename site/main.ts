import '@2lab.ai/ui';
import { DARK, DESIGNS, LIGHT, tokensCss } from '@2lab.ai/ui/core/tokens';
import { DOCS, docBySlug } from '@2lab.ai/ui/docs/registry';
import type { ComponentDoc, DemoDoc } from '@2lab.ai/ui/docs/types';
import { icon } from '@2lab.ai/ui/icons/icons';
import { kitCss } from '@2lab.ai/ui/kit/kit';
import { playSound } from '@2lab.ai/ui/sound/sound';
import pkg from '../package.json';
import { designsPage, mountDesignExample } from './designs';
import { iconsPage, kitPage, wireKit } from './foundations';
import { describePage } from './metadata';
import { setSiteSound, soundButton, soundNow, soundPage, startSiteSound, wireSoundPage } from './sound';
import { looksCollapsed, THUMB_CARD_W, THUMB_W, thumbFit } from './thumb-fit';
import { setAnalyticsEnabled } from './analytics';

const app = document.getElementById('app')!;
const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Where the site lives: Vite's `base` (`/ui/` — the docs are served at https://2lab.ai/ui). Every internal link and
 * asset goes through `at()`, and the router reads paths with the base taken off, so the same build works under any base.
 */
const BASE = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
const at = (path: string): string => (path === '/' ? BASE.slice(0, -1) || '/' : `${BASE}${path.replace(/^\/+/, '')}`);

// The published library already ships both stylesheets. Link them once instead of inlining a copy on every page.
if (import.meta.env.SSR) {
  for (const file of ['lib/tokens.css', 'lib/ui-kit.css']) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.setAttribute('href', at(file));
    document.head.append(link);
  }
} else if (import.meta.env.DEV) {
  const tok = document.createElement('style');
  tok.textContent = `${tokensCss}\n${kitCss}`;
  document.head.append(tok);
}

/** The site path of a location (`/ui/components/meter` → `/components/meter`; the base itself → `/`). */
function sitePath(pathname: string): string {
  const root = BASE.replace(/\/+$/, '');
  const rest = root && (pathname === root || pathname.startsWith(`${root}/`)) ? pathname.slice(root.length) : pathname;
  return rest.replace(/\/+$/, '') || '/';
}

const ICON = {
  sun: icon('sun'),
  moon: icon('moon'),
  menu: icon('menu'),
  replay: icon('refresh'),
  ext: icon('external', { size: 12 }),
};

const WIDE = new Set([
  'agent-run',
  'agent-inbox',
  'agent-queue',
  'app-bar',
  'stat-strip',
  'artifact-viewer',
  'settings-nav',
  'knowledge-pages',
  'mood',
  'mood-hud',
  'greeble',
  'greeble-studio',
]);

function themeNow(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function shell(active: string, body: string): string {
  const link = (href: string, label: string, extra = '') =>
    `<a href="${at(href)}" data-link${active === href ? ' aria-current="page"' : ''}>${label}${extra}</a>`;
  // The top nav marks its section: Components on every component page, Docs on every docs page.
  const section = (href: string, label: string, on: boolean) =>
    `<a href="${at(href)}" data-link${on ? ' aria-current="page"' : ''}>${label}</a>`;
  const screens = DOCS.filter((d) => d.group === 'Screens');
  const comps = DOCS.filter((d) => d.group === 'Components');
  const pages = DOCS.filter((d) => d.group === 'Pages');
  const prims = DOCS.filter((d) => d.group === 'Primitives');
  const effects = DOCS.filter((d) => d.group === 'Effects');
  return `<header class="top">
  <button class="icon-btn menu-btn" id="menu" aria-label="Menu">${ICON.menu}</button>
  <a class="brand" href="${at('/')}" data-link><img src="${at('favicon.svg')}" alt="" />2lab<span>/ui</span></a>
  <nav>${section('/components', 'Components', active.startsWith('/components'))}${section('/docs/installation', 'Docs', active.startsWith('/docs/'))}</nav>
  <div class="grow"></div>
  <span class="ver">v${esc(pkg.version)}</span>
  ${soundButton()}
  <button class="icon-btn" id="theme" aria-label="Toggle site theme">${themeNow() === 'dark' ? ICON.sun : ICON.moon}</button>
</header>
<div class="layout">
  <aside class="side" aria-label="Sections">
    <h4>Getting started</h4>
    ${link('/', 'Introduction')}${link('/docs/installation', 'Installation')}${link('/docs/theming', 'Theming')}${link('/docs/designs', 'Designs', `<small>${DESIGNS.length}</small>`)}
    <h4>Foundations</h4>
    ${link('/docs/icons', 'Icons')}${link('/docs/kit', 'UI kit', '<small>css</small>')}${link('/docs/sound', 'Sound', '<small>opt-in</small>')}
    <h4>Screens</h4>
    ${screens.map((d) => link(`/components/${d.slug}`, esc(d.name), '<small>screen</small>')).join('')}
    <h4>Components</h4>
    ${comps.map((d) => link(`/components/${d.slug}`, esc(d.name))).join('')}
    <h4>Page parts</h4>
    ${pages.map((d) => link(`/components/${d.slug}`, esc(d.name))).join('')}
    <h4>Primitives</h4>
    ${prims.map((d) => link(`/components/${d.slug}`, esc(d.name))).join('')}
    ${effects.length ? `<h4>Effects</h4>\n    ${effects.map((d) => link(`/components/${d.slug}`, esc(d.name))).join('')}` : ''}
  </aside>
  <main id="main" tabindex="-1"><div class="page">${body}
    <div class="foot">@2lab.ai/ui v${esc(pkg.version)} · Web Components, zero runtime dependencies · built from the soma-work dashboard · interaction patterns studied from <a href="https://www.affectui.com" target="_blank" rel="noopener">affectUI</a> (no code or assets copied)</div>
  </div></main>
</div>`;
}

function codeBlock(code: string, id: string): string {
  return `<div class="code-wrap"><pre class="code" id="${id}">${esc(code)}</pre><button class="copy" data-copy="${id}">Copy</button></div>`;
}

const GROUP_LABEL: Record<ComponentDoc['group'], string> = {
  Screens: 'Screen',
  Components: 'Component',
  Pages: 'Page part',
  Primitives: 'Primitive',
  Effects: 'Effect',
};

function homePage(): string {
  const cards = DOCS.map(
    (d) => `<a class="card" href="${at(`components/${d.slug}`)}" data-link>
      <div class="thumb" data-thumb="${d.slug}"><div></div></div>
      <div class="meta"><em>${GROUP_LABEL[d.group]}</em><b>${esc(d.name)}</b><span>${esc(d.summary)}</span></div></a>`,
  ).join('');
  return `<section class="hero">
    <div class="crumb">@2lab.ai/ui</div>
    <h1>Agent UI components that show what the agent is doing — and what it needs from you.</h1>
    <p class="lede">${DOCS.length} Web Components from the 2lab soma-work dashboard: runs, approvals, conversations, plans and costs, plus the settings and sign-in pages around them. Pass data in, get events out. No runtime dependencies. Light and dark. Works with a keyboard.</p>
    <div class="cta"><a class="btn primary" href="${at('components')}" data-link>Browse components</a><a class="btn" href="${at('docs/installation')}" data-link>Install</a></div>
  </section>
  <h2 id="components">Components <span class="chip">${DOCS.length}</span></h2>
  <div class="grid">${cards}</div>`;
}

function componentsPage(): string {
  return homePage().replace(
    /<section class="hero">[\s\S]*?<\/section>/,
    '<div class="crumb">Components</div><h1>Components</h1><p class="lede">Every component is a custom element. Set <code>el.data</code>, listen for <code>ui-*</code> events.</p>',
  );
}

function table(head: string[], rows: string[][]): string {
  if (!rows.length) return '<p class="desc">None.</p>';
  return `<div class="tbl"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

function componentPage(d: ComponentDoc): string {
  const demos = d.demos
    .map((m, i) => `<button role="tab" data-demo="${esc(m.id)}" aria-selected="${i === 0}">${esc(m.title)}</button>`)
    .join('');
  const props = table(
    ['Prop', 'Type', 'Default', 'Description'],
    d.props.map((p) => [
      `<code>${esc(p.name)}</code>${p.required ? '<span class="req">required</span>' : ''}`,
      `<code class="type">${esc(p.type)}</code>`,
      p.default ? `<code>${esc(p.default)}</code>` : '—',
      esc(p.description),
    ]),
  );
  const events = table(
    ['Event', 'detail', 'When'],
    d.events.map((e) => [
      `<code>${esc(e.name)}</code>`,
      `<code class="type">${esc(e.detail)}</code>`,
      esc(e.description),
    ]),
  );
  const keys = table(
    ['Keys', 'Action'],
    d.keyboard.map(([k, a]) => [
      k
        .split(/\s*\/\s*/)
        .map((x) => `<kbd>${esc(x)}</kbd>`)
        .join(' '),
      esc(a),
    ]),
  );
  return `<div class="crumb"><a href="${at('components')}" data-link>${d.group}</a> / ${esc(d.name)}</div>
  <h1>${esc(d.name)}</h1>
  <p class="lede">${esc(d.summary)}</p>
  <div class="chips"><span class="chip"><code>&lt;${esc(d.tag)}&gt;</code></span><span class="chip">Web Component</span><span class="chip">Light · Dark</span>
    <a class="chip link" href="${esc(d.reference.url)}" target="_blank" rel="noopener">Pattern: ${esc(d.reference.name)} ${ICON.ext}</a></div>
  <section class="preview" aria-label="Live preview">
    <div class="pv-bar">
      <div class="seg pv-tabs" role="tablist" aria-label="Examples">${demos}</div>
      <div class="pv-tools">
        <div class="seg" aria-label="Width"><button data-width="desk" aria-pressed="true">Desktop</button><button data-width="mobile" aria-pressed="false">Mobile</button></div>
        <div class="seg" aria-label="Preview theme"><button data-pv-theme="light" aria-pressed="${themeNow() === 'light'}">Light</button><button data-pv-theme="dark" aria-pressed="${themeNow() === 'dark'}">Dark</button><button data-pv-theme="light" data-pv-palette="mono" aria-pressed="false">Light mono</button><button data-pv-theme="dark" data-pv-palette="mono" aria-pressed="false">Dark mono</button>${DESIGNS.map((x) => `<button data-pv-theme="${x.scheme}" data-pv-design="${esc(x.id)}" aria-pressed="false" title="Design: data-design=&quot;${esc(x.id)}&quot;">${esc(x.name)}</button>`).join('')}</div>
        <button class="icon-btn" id="replay" aria-label="Replay example">${ICON.replay}</button>
      </div>
    </div>
    <div class="pv-stage" id="stage" data-theme="${themeNow()}" style="min-height:${d.demos[0]?.height ?? 420}px"><div class="pv-frame${WIDE.has(d.slug) ? ' wide' : ''}" id="frame"></div></div>
    <div class="pv-note" id="note"></div>
  </section>
  <p class="desc" style="margin-top:22px">${esc(d.description)}</p>
  <h2>Usage</h2>
  ${codeBlock(`npm i @2lab.ai/ui\nimport '@2lab.ai/ui/${d.slug}';`, 'inst')}
  <div style="height:12px"></div>
  ${codeBlock(d.usage, 'usage')}
  <h2>Properties</h2>${props}
  <h2>Events</h2>${events}
  <h2>Keyboard</h2>${keys}
  <h2>Accessibility</h2><ul class="plain">${d.a11y.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
  <h2>In soma-work</h2><p class="desc">${esc(d.usedIn)}</p>`;
}

function installPage(): string {
  const lib = `${location.origin}${at('lib/')}`;
  return `<div class="crumb">Getting started</div><h1>Installation</h1>
  <p class="lede">The package is published to npm as <a href="https://www.npmjs.com/package/@2lab.ai/ui"><code>@2lab.ai/ui</code></a>. For a page without a build step, load the same files from this site.</p>
  <h2>npm</h2>
  ${codeBlock(`npm i @2lab.ai/ui`, 'npmi')}
  <h2>Import</h2>
  ${codeBlock(`// everything\nimport '@2lab.ai/ui';\n\n// or one component (registers only that element)\nimport '@2lab.ai/ui/context-window';\n\n// optional page tokens (data-theme="dark" on any ancestor switches)\nimport '@2lab.ai/ui/tokens.css';\n\n// optional light-DOM classes (buttons, chips, status …) and the icon set\nimport '@2lab.ai/ui/ui-kit.css';\nimport { icon } from '@2lab.ai/ui/icons';\n\n// on a server (ESM or CommonJS, no DOM, no element): the auth card as markup\nimport { authCardHtml } from '@2lab.ai/ui/server';`, 'imp')}
  <h2>No build step</h2>
  ${codeBlock(`<script type="module" src="${lib}index.js"></script>\n<link rel="stylesheet" href="${lib}tokens.css">\n<link rel="stylesheet" href="${lib}ui-kit.css">\n\n<ui-context-window lang="en"></ui-context-window>`, 'cdn')}
  <h2>Data in, events out</h2>
  <p class="desc">Every element takes plain data (<code>el.data = {...}</code>) and reports what the person did with a bubbling <code>ui-*</code> event. Elements never fetch — the host app owns the network and passes the result back in.</p>
  ${codeBlock(`const picker = document.querySelector('ui-model-picker');\npicker.addEventListener('ui-change', (e) => save(e.detail));`, 'evt')}
  <h2>Frameworks</h2>
  <p class="desc">Custom elements work in React 19, Vue, Svelte and plain HTML. In React 19 pass objects as properties (<code>&lt;ui-context-window data={data} /&gt;</code>) and listen with <code>onui-compact</code>, or attach listeners in an effect.</p>`;
}

function themingPage(): string {
  const rows = Object.keys(LIGHT)
    .map(
      (k) =>
        `<div class="sw"><i style="background:${esc(LIGHT[k])}"></i><i style="background:${esc(DARK[k])}"></i><code>--ui-${esc(k)}</code><span>${esc(LIGHT[k])}</span></div>`,
    )
    .join('');
  return `<div class="crumb">Getting started</div><h1>Theming</h1>
  <p class="lede">Components follow <code>prefers-color-scheme</code> out of the box. Pin one with <code>theme="light|dark"</code>, or theme the whole page with <code>--ui-*</code> custom properties.</p>
  <h2>Three ways</h2>
  <ul class="plain"><li><b>Nothing</b> — each element follows the OS theme.</li><li><b>Attribute</b> — <code>&lt;ui-agent-inbox theme="dark"&gt;</code>.</li><li><b>Page tokens</b> — load <code>@2lab.ai/ui/tokens.css</code> and set <code>data-theme="dark"</code> on any ancestor, or override single tokens.</li><li><b>Mono</b> — add <code>data-palette="mono"</code> beside <code>data-theme</code> for the restrained pair: decorative hues go grey, and the four task states keep their colour on icons, dots and borders only (no tinted fills). Components scale every status fill by <code>--ui-chroma</code> (1 in colour, 0 in mono).</li><li><b>Design</b> — <code>data-design="modern-mono"</code> on <code>&lt;html&gt;</code> applies a whole look in place of the theme and palette: every colour token, locked to the design's color scheme, with its tone &amp; manner written down beside it. See <a href="${at('docs/designs')}" data-link>Designs</a>.</li></ul>
  ${codeBlock(`:root {\n  --ui-accent: #7c3aed;\n  --ui-st-run: #7c3aed;\n}\n[data-theme="dark"] {\n  --ui-surface: #111113;\n}`, 'ov')}
  <p class="desc">Set <code>--ui-*</code> on an ancestor (<code>:root</code>, a wrapper), not on the element itself. Inside, each element defines <code>--border: var(--ui-border, …)</code> on its host, so a page that maps <code>--ui-border: var(--border)</code> on that same element makes a cycle and every token goes blank. On a wrapper the values arrive already resolved:</p>
  ${codeBlock(`/* the page already has --surface, --border, --text … */\n.tool-calls {\n  --ui-surface: var(--surface);\n  --ui-border: var(--border);\n  --ui-text: var(--text);\n}`, 'map')}
  <div class="callout">Language: every component speaks English by default and Korean with <code>lang="ko"</code>.</div>
  <h2>Tokens <span class="chip">light · dark</span></h2>
  <div class="swatches">${rows}</div>`;
}

let current: { doc: ComponentDoc; demo: DemoDoc } | null = null;

function mountDemo(): void {
  if (!current) return;
  const frame = document.getElementById('frame');
  const note = document.getElementById('note');
  if (!frame) return;
  frame.innerHTML = '';
  const el = current.demo.create();
  const framed = current.demo.frame ?? current.doc.group !== 'Screens';
  if (framed) {
    const card = document.createElement('div');
    card.className = 'pv-card';
    card.append(el);
    frame.append(card);
  } else frame.append(el);
  const stage = document.getElementById('stage');
  if (stage) stage.style.minHeight = `${current.demo.height ?? 420}px`;
  if (note) {
    note.textContent = current.demo.description ?? '';
    note.hidden = !current.demo.description;
  }
}

/**
 * Places one tile's demo by `thumbFit` — the demo's unscaled box against the tile's. `settled`: called a frame
 * after the demo rendered, the one time a too-narrow box means it collapsed rather than not drawn yet.
 */
function frameThumb(box: HTMLElement, settled = false): void {
  const inner = box.firstElementChild as HTMLElement | null;
  if (!inner) return;
  // A part that sizes to its container (inline-size containment) has no width of its own and collapses when
  // it shrink-wraps: give it a card's width instead.
  if (settled && !inner.hasAttribute('data-fixed') && looksCollapsed({ w: inner.offsetWidth, h: inner.offsetHeight })) {
    inner.setAttribute('data-fixed', '');
    inner.style.width = `${THUMB_CARD_W}px`;
  }
  const f = thumbFit({ w: box.clientWidth, h: box.clientHeight }, { w: inner.offsetWidth, h: inner.offsetHeight });
  inner.style.transform = `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px) scale(${f.scale.toFixed(3)})`;
  box.toggleAttribute('data-cropped', f.cropped);
  box.setAttribute('data-framed', '');
}

let thumbObserver: ResizeObserver | null = null;

function mountThumbs(): void {
  thumbObserver?.disconnect();
  // A tile re-frames when it or its demo changes size (the grid's columns, a late render, fonts).
  thumbObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver((entries) => {
          const boxes = new Set<HTMLElement>();
          for (const e of entries) {
            const t = e.target as HTMLElement;
            const box = t.matches('[data-thumb]') ? t : t.closest<HTMLElement>('[data-thumb]');
            if (box) boxes.add(box);
          }
          for (const box of boxes) frameThumb(box);
        })
      : null;
  for (const box of Array.from(document.querySelectorAll<HTMLElement>('[data-thumb]'))) {
    const d = docBySlug(box.dataset.thumb!);
    const inner = box.firstElementChild as HTMLElement;
    if (!d || !d.demos[0] || !inner) continue;
    inner.style.maxWidth = `${THUMB_W}px`;
    // A tile is a picture inside a link: its demo's controls take no focus and no press.
    inner.inert = true;
    box.setAttribute('aria-hidden', 'true');
    try {
      const el = d.demos[0].create();
      if (d.demos[0].frame ?? d.group !== 'Screens') {
        const card = document.createElement('div');
        card.className = 'pv-card';
        card.append(el);
        inner.append(card);
      } else inner.append(el);
    } catch (e) {
      console.error(e);
    }
    frameThumb(box);
    requestAnimationFrame(() => requestAnimationFrame(() => frameThumb(box, true)));
    thumbObserver?.observe(box);
    thumbObserver?.observe(inner);
  }
}

function route(): void {
  // The old page's tiles leave with it: let go of them before the new page renders.
  thumbObserver?.disconnect();
  thumbObserver = null;
  const path = sitePath(location.pathname);
  current = null;
  let body: string;
  let description: string;
  const m = path.match(/^\/components\/([a-z0-9-]+)$/);
  const doc = m ? docBySlug(m[1]) : undefined;
  if (doc) {
    body = componentPage(doc);
    current = { doc, demo: doc.demos[0] };
    document.title = `${doc.name} · ${doc.tag} — 2lab/ui`;
    description = doc.summary;
  } else if (path === '/components') {
    body = componentsPage();
    document.title = 'Components — 2lab/ui';
    description =
      'Browse the Web Components in @2lab.ai/ui. Each reference includes examples, properties, events, keyboard controls and accessibility notes.';
  } else if (path === '/docs/installation') {
    body = installPage();
    document.title = 'Installation — 2lab/ui';
    description =
      'Install @2lab.ai/ui with npm or use a script tag. Import a single Web Component, add the CSS kit and listen for events in plain HTML or a framework.';
  } else if (path === '/docs/theming') {
    body = themingPage();
    document.title = 'Theming — 2lab/ui';
    description =
      'Use light, dark or monochrome themes with @2lab.ai/ui. Set a theme per element or customize colors across a page with CSS variables.';
  } else if (path === '/docs/designs') {
    body = designsPage(codeBlock);
    document.title = 'Designs — 2lab/ui';
    description =
      'Apply a design to all @2lab.ai/ui components and CSS classes. See how the Modern Mono dashboard uses shared tokens for charts, navigation and task lists.';
  } else if (path === '/docs/icons') {
    body = iconsPage(codeBlock);
    document.title = 'Icons — 2lab/ui';
    description =
      'Use icon(name) to add an SVG icon to your interface. Browse the 2lab/ui icon library, set sizes and provide accessible labels.';
  } else if (path === '/docs/kit') {
    body = kitPage(codeBlock);
    document.title = 'UI kit — 2lab/ui';
    description =
      'Style buttons, chips, status indicators, fields and cards with the light DOM classes in @2lab.ai/ui/ui-kit.css. See examples for light and dark themes.';
  } else if (path === '/docs/sound') {
    body = soundPage(codeBlock);
    document.title = 'Sound — 2lab/ui';
    description =
      'Add opt-in interface sounds with @2lab.ai/ui and Web Audio. Choose a cue, save the user’s preference and connect your own controls or player.';
  } else if (path === '/') {
    body = homePage();
    document.title = '2lab/ui — Agent UI components';
    description =
      'Web Components for AI agent dashboards, from approvals and conversations to task plans and context windows. No runtime dependencies.';
  } else {
    document.title = 'Page not found — 2lab/ui';
    body = `<h1>Page not found</h1><p><a href="${at('components')}" data-link>Browse components</a></p>`;
    description = '';
  }
  describePage(path, description);
  setAnalyticsEnabled(Boolean(description), path);
  app.innerHTML = shell(path, body);
  // Pre-render the documentation, leaving live examples and controls to the browser.
  if (import.meta.env.SSR) return;
  document.body.classList.remove('nav-open');
  if (current) mountDemo();
  else if (path === '/docs/kit') wireKit(app);
  else if (path === '/docs/designs') mountDesignExample(document.getElementById('frame')!);
  else if (path === '/docs/sound') wireSoundPage(app, route);
  else mountThumbs();
}

document.addEventListener('click', (e) => {
  const t = e.target as Element;
  const a = t.closest('a[data-link]') as HTMLAnchorElement | null;
  if (a && !(e as MouseEvent).metaKey && !(e as MouseEvent).ctrlKey && a.origin === location.origin) {
    e.preventDefault();
    if (a.pathname !== location.pathname) {
      history.pushState(null, '', a.pathname);
      route();
      window.scrollTo(0, 0);
      (document.getElementById('main') as HTMLElement | null)?.focus({ preventScroll: true });
    }
    return;
  }
  if (t.closest('#theme')) {
    const next = themeNow() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('2lab-ui-theme', next);
    } catch {}
    route();
    return;
  }
  if (t.closest('#sound')) {
    const on = !soundNow();
    void setSiteSound(on).then(() => {
      if (on) playSound('toggle', { direction: 'forward' });
      route();
    });
    return;
  }
  if (t.closest('#menu')) {
    document.body.classList.toggle('nav-open');
    return;
  }
  const demoBtn = t.closest('[data-demo]') as HTMLElement | null;
  if (demoBtn && current) {
    const demo = current.doc.demos.find((x) => x.id === demoBtn.dataset.demo);
    if (demo) {
      current.demo = demo;
      for (const b of Array.from(document.querySelectorAll('[data-demo]')))
        b.setAttribute('aria-selected', String(b === demoBtn));
      mountDemo();
    }
    return;
  }
  const w = t.closest('[data-width]') as HTMLElement | null;
  if (w) {
    for (const b of Array.from(document.querySelectorAll('[data-width]')))
      b.setAttribute('aria-pressed', String(b === w));
    document.getElementById('frame')?.classList.toggle('mobile', w.dataset.width === 'mobile');
    return;
  }
  const th = t.closest('[data-pv-theme]') as HTMLElement | null;
  if (th) {
    for (const b of Array.from(document.querySelectorAll('[data-pv-theme]')))
      b.setAttribute('aria-pressed', String(b === th));
    const stage = document.getElementById('stage');
    stage?.setAttribute('data-theme', th.dataset.pvTheme!);
    // 0.25.0 — the mono pair: data-palette="mono" beside data-theme (status colour on marks only).
    if (th.dataset.pvPalette === 'mono') stage?.setAttribute('data-palette', 'mono');
    else stage?.removeAttribute('data-palette');
    // 0.38.0 — a design replaces the theme and palette: data-design="<id>" (its scheme rides in data-pv-theme).
    if (th.dataset.pvDesign) stage?.setAttribute('data-design', th.dataset.pvDesign);
    else stage?.removeAttribute('data-design');
    return;
  }
  if (t.closest('#replay')) {
    mountDemo();
    return;
  }
  const ct = t.closest('[data-copy-text]') as HTMLElement | null;
  if (ct) {
    void navigator.clipboard?.writeText(ct.dataset.copyText ?? '').then(() => {
      ct.classList.add('is-copied');
      setTimeout(() => ct.classList.remove('is-copied'), 900);
    });
    return;
  }
  const cp = t.closest('[data-copy]') as HTMLElement | null;
  if (cp) {
    const pre = document.getElementById(cp.dataset.copy!);
    if (pre)
      void navigator.clipboard?.writeText(pre.textContent ?? '').then(() => {
        cp.textContent = 'Copied';
        setTimeout(() => (cp.textContent = 'Copy'), 1200);
      });
  }
});
window.addEventListener('popstate', route);
if (!import.meta.env.SSR) startSiteSound();
route();
