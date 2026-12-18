import { copyText } from '../../core/clipboard';
import { define, UiElement } from '../../core/element';
import { attrs, esc } from '../../core/html';
import { rovingIndex } from '../../core/roving';
import {
  GREEBLE_COLOR_KEYS,
  GREEBLE_DEFAULT_CONFIG,
  GREEBLE_THEME_NAMES,
  GREEBLE_THEMES,
  type GreebleConfig,
  greebleConfigOf,
} from '../greeble/engine/config';
import { styles } from './styles';

export type GreebleStudioLang = 'en' | 'ko';
export type GreebleStudioTab = 'theme' | 'look' | 'motion';

/** A setting the studio offers as a few named steps (upstream's “friendly choices”). */
export type GreebleStudioChoiceKey =
  | 'glowIntensity'
  | 'greeblingDensity'
  | 'heroPanels'
  | 'panelSpacing'
  | 'animationSpeed';

export interface GreebleStudioData {
  /** The settings it starts from when it drives no wall (or before the wall is found). Any config `ui-greeble` takes. */
  config?: unknown;
  /** The page it opens on (default `theme`). */
  tab?: GreebleStudioTab;
}

export interface GreebleStudioChangeDetail {
  /** The settings after the change (upstream's config shape). */
  config: GreebleConfig;
  /** The keys that changed. */
  changed: (keyof GreebleConfig)[];
  /** What did it: a choice, a toggle, shuffle or undo. */
  cause: 'choice' | 'theme' | 'toggle' | 'shuffle' | 'undo';
}

/** Upstream's steps, in display order: [value per step]. */
export const GREEBLE_STUDIO_CHOICES: Readonly<Record<GreebleStudioChoiceKey, readonly number[]>> = Object.freeze({
  glowIntensity: Object.freeze([0.25, 2, 3]),
  greeblingDensity: Object.freeze([0.45, 0.75, 1.2]),
  heroPanels: Object.freeze([0, 0.16, 0.48]),
  panelSpacing: Object.freeze([2, 5, 12]),
  animationSpeed: Object.freeze([0.35, 1, 2.5]),
});

const TAB_OF: Record<GreebleStudioTab, readonly GreebleStudioChoiceKey[]> = {
  theme: ['glowIntensity'],
  look: ['greeblingDensity', 'heroPanels', 'panelSpacing'],
  motion: ['animationSpeed'],
};
const TABS: readonly GreebleStudioTab[] = ['theme', 'look', 'motion'];

export const STRINGS = Object.freeze({
  en: Object.freeze({
    label: 'Customize',
    tabs: { theme: 'Theme', look: 'Look', motion: 'Motion' },
    themes: 'Theme',
    choices: {
      glowIntensity: ['Glow', 'Soft', 'Bright', 'Overdrive'],
      greeblingDensity: ['Instrument size', 'Big', 'Balanced', 'Dense'],
      heroPanels: ['Large feature panels', 'None', 'Some', 'Lots'],
      panelSpacing: ['Spacing', 'Tight', 'Regular', 'Airy'],
      animationSpeed: ['Speed', 'Calm', 'Normal', 'Hyper'],
    },
    interaction: 'React to the mouse',
    idleScan: 'Idle wave',
    shuffle: 'Shuffle',
    undo: 'Undo',
    copy: 'Copy code',
    copied: 'Code copied',
    copyFailed: 'Could not copy — select the code below',
    license: 'MIT License',
  }),
  ko: Object.freeze({
    label: '꾸미기',
    tabs: { theme: '테마', look: '모양', motion: '움직임' },
    themes: '테마',
    choices: {
      glowIntensity: ['빛', '은은하게', '밝게', '최대'],
      greeblingDensity: ['계기 크기', '크게', '보통', '촘촘하게'],
      heroPanels: ['큰 패널', '없음', '조금', '많이'],
      panelSpacing: ['간격', '좁게', '보통', '넓게'],
      animationSpeed: ['속도', '느리게', '보통', '빠르게'],
    },
    interaction: '마우스에 반응',
    idleScan: '대기 물결',
    shuffle: '섞기',
    undo: '되돌리기',
    copy: '코드 복사',
    copied: '코드를 복사했습니다',
    copyFailed: '복사하지 못했습니다 — 아래 코드를 선택하세요',
    license: 'MIT 라이선스',
  }),
});

/** The upstream license this panel links to. */
export const GREEBLE_LICENSE_URL = 'https://labs.sntx.co/greeble-systems/LICENSE.txt';

/** The step of `key` nearest to `value` (upstream's refresh: an imported value between steps shows its nearest). */
export function greebleStudioStep(key: GreebleStudioChoiceKey, value: number): number {
  const values = GREEBLE_STUDIO_CHOICES[key];
  return values.reduce((best, v, i) => (Math.abs(v - value) < Math.abs(values[best] - value) ? i : best), 0);
}

const ATTR_DEFAULTS: Record<string, string> = {
  seed: String(GREEBLE_DEFAULT_CONFIG.seed),
  density: String(GREEBLE_DEFAULT_CONFIG.greeblingDensity),
  spacing: String(GREEBLE_DEFAULT_CONFIG.panelSpacing),
  hero: String(GREEBLE_DEFAULT_CONFIG.heroPanels),
  floating: String(GREEBLE_DEFAULT_CONFIG.floatingDensity),
  glow: String(GREEBLE_DEFAULT_CONFIG.glowIntensity),
  speed: String(GREEBLE_DEFAULT_CONFIG.animationSpeed),
  interaction: 'subtle',
  'idle-scan': 'true',
};

/** The `<ui-greeble>` attributes for `config` (theme and every knob), as strings. */
export function greebleAttributes(config: GreebleConfig): Record<string, string> {
  const c = greebleConfigOf(config);
  return {
    theme: c.colorPreset,
    seed: String(c.seed),
    density: String(c.greeblingDensity),
    spacing: String(c.panelSpacing),
    hero: String(c.heroPanels),
    floating: String(c.floatingDensity),
    glow: String(c.glowIntensity),
    speed: String(c.animationSpeed),
    interaction: c.interaction.toLowerCase(),
    'idle-scan': String(c.idleScan),
  };
}

/**
 * The markup of a `<ui-greeble>` with these settings — the theme and every knob that differs from the default (colours
 * that differ from the theme's are not attributes: they go in `data.colors`).
 */
export function greebleMarkup(config: GreebleConfig, tag = 'ui-greeble'): string {
  const all = greebleAttributes(config);
  const keep: Record<string, string> = { theme: all.theme };
  for (const [k, v] of Object.entries(all)) if (k !== 'theme' && ATTR_DEFAULTS[k] !== v) keep[k] = v;
  return `<${tag}${attrs(keep)}></${tag}>`;
}

const PATHS: Record<string, string> = {
  theme: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  look: 'M3 4h10v16H3zM17 4h4v6h-4zM17 14h4v6h-4z',
  motion: 'M1 13h5l4-9 4 16 4-7h5',
  undo: 'M9 4L3 10l6 6M4 10h10q7 0 7 9',
  copy: 'M3 15V3h12M9 9h12v12H9z',
};
function glyph(name: string): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${PATHS[name]}"/></svg>`;
}
const SHUFFLE =
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M2 2h20v20H2zM5 5v3h3V5zM16 5v3h3V5zM10.5 10.5v3h3v-3zM5 16v3h3v-3zM16 16v3h3v-3z"/></svg>';

// Upstream's little diagrams: arrows for speed, a panel grid for size, large panels and spacing.
function diagram(key: GreebleStudioChoiceKey, i: number): string {
  if (key === 'animationSpeed') {
    return `<svg aria-hidden="true" viewBox="0 0 48 24">${Array.from(
      { length: i + 1 },
      (_, j) => `<path fill="currentColor" transform="translate(${18 - 6 * i + 12 * j} 0)" d="M1 3l12 9-12 9z"/>`,
    ).join('')}</svg>`;
  }
  if (key !== 'greeblingDensity' && key !== 'heroPanels' && key !== 'panelSpacing') return '';
  const columns = key === 'greeblingDensity' ? 3 + 2 * i : 5;
  const gap = key === 'panelSpacing' ? 1 + i * 2 : 2;
  const rows = key === 'greeblingDensity' ? i + 2 : 3;
  const width = (64 + gap) / columns;
  const height = (30 + gap) / rows;
  let cells = '';
  for (let x = 0; x < columns; x++)
    for (let y = 0; y < rows; y++) {
      const hero = key === 'heroPanels' && x < 2 * i && y < 2;
      if (hero && (x % 2 || y)) continue;
      const scale = hero ? 2 : 1;
      cells += `<rect x="${x * width}" y="${y * height}" width="${scale * width - gap}" height="${scale * height - gap}" opacity="${hero ? 1 : 0.65}"/>`;
    }
  return `<svg aria-hidden="true" viewBox="0 0 64 30" fill="currentColor">${cells}</svg>`;
}

/** The wall attributes the studio writes, by the config key each one carries. */
const ATTR_OF: Partial<Record<keyof GreebleConfig, [attr: string, dataKey: string]>> = {
  colorPreset: ['theme', 'theme'],
  seed: ['seed', 'seed'],
  greeblingDensity: ['density', 'density'],
  panelSpacing: ['spacing', 'spacing'],
  heroPanels: ['hero', 'hero'],
  floatingDensity: ['floating', 'floating'],
  glowIntensity: ['glow', 'glow'],
  animationSpeed: ['speed', 'speed'],
  interaction: ['interaction', 'interaction'],
  idleScan: ['idle-scan', 'idleScan'],
};
const WALL_ATTRS = Object.values(ATTR_OF).map(([a]) => a);

function diff(a: GreebleConfig, b: GreebleConfig): (keyof GreebleConfig)[] {
  return (Object.keys(b) as (keyof GreebleConfig)[]).filter((k) => a[k] !== b[k]);
}

/**
 * Write a change to a wall: only the attributes of the keys that changed (a `theme="auto"` wall keeps `auto` while
 * its speed changes), the same keys in its `data` where it set them (data wins over attributes), and its single
 * colours — the ones that differ from the theme's — in `data.colors`, so custom colours survive a step and come back
 * on undo.
 */
export function applyGreebleChange(
  target: HTMLElement & { data?: Record<string, unknown> },
  config: GreebleConfig,
  changed: readonly (keyof GreebleConfig)[],
): void {
  const values = greebleAttributes(config);
  const dataValues: Record<string, unknown> = {
    theme: config.colorPreset,
    seed: config.seed,
    density: config.greeblingDensity,
    spacing: config.panelSpacing,
    hero: config.heroPanels,
    floating: config.floatingDensity,
    glow: config.glowIntensity,
    speed: config.animationSpeed,
    interaction: config.interaction.toLowerCase(),
    idleScan: config.idleScan,
  };
  const data = target.data && typeof target.data === 'object' ? target.data : undefined;
  const nextData: Record<string, unknown> = { ...(data ?? {}) };
  let touched = false;
  for (const key of changed) {
    const pair = ATTR_OF[key];
    if (!pair) continue;
    const [attr, dataKey] = pair;
    if (target.getAttribute(attr) !== values[attr]) target.setAttribute(attr, values[attr]);
    if (data && dataKey in data) {
      nextData[dataKey] = dataValues[dataKey];
      touched = true;
    }
  }
  if (changed.some((k) => k === 'colorPreset' || (GREEBLE_COLOR_KEYS as readonly string[]).includes(k))) {
    const base = GREEBLE_THEMES[config.colorPreset] ?? GREEBLE_THEMES.Default;
    const custom: Record<string, string> = {};
    for (const k of GREEBLE_COLOR_KEYS) if (config[k] !== base[k]) custom[k] = config[k];
    if (Object.keys(custom).length) {
      nextData.colors = custom;
      touched = true;
    } else if ('colors' in nextData) {
      delete nextData.colors;
      touched = true;
    }
  }
  if (touched) target.data = nextData;
}

/** Anything with a `config` and a `data` — a `<ui-greeble>` (or an instrument). */
type GreebleTarget = HTMLElement & { config?: GreebleConfig; data?: Record<string, unknown> };

/**
 * `<ui-greeble-studio>` — Greeble Systems' Customize panel for a wall on the page: Theme (the eight themes and the
 * glow), Look (instrument size, large feature panels, spacing), Motion (speed, react to the mouse, idle wave), and
 * Shuffle (a new layout in a random theme), Undo and Copy code (the `<ui-greeble …>` markup of what you see).
 *
 * Point it at a wall with `for="<id>"` (or the `target` property); every change sets the wall's attributes after a
 * cancelable `ui-change`. Without a wall it keeps its own settings and only reports them.
 *
 * Ported from Greeble Systems' studio (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/).
 */
export class UiGreebleStudio extends UiElement<GreebleStudioData> {
  static override styles = [styles];
  static get observedAttributes(): string[] {
    return ['for', 'lang', 'tab'];
  }

  #config: GreebleConfig | null = null;
  #previous: {
    config: GreebleConfig;
    target: GreebleTarget | null;
    attrs: Record<string, string | null> | null;
    data: Record<string, unknown> | undefined;
  } | null = null;
  #tab: GreebleStudioTab | null = null;
  #status = '';
  #fallback = '';
  #target: GreebleTarget | null = null;

  attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    if (old === value) return;
    if (name === 'for') this.#config = null;
    if (name === 'tab') this.#tab = null;
    this.requestRender();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.content.addEventListener('click', this.#onClick);
    this.content.addEventListener('keydown', this.#onKey);
  }

  override disconnectedCallback(): void {
    this.content.removeEventListener('click', this.#onClick);
    this.content.removeEventListener('keydown', this.#onKey);
    this.#watch(null);
    super.disconnectedCallback();
  }

  #watched: Element | null = null;
  #mo: MutationObserver | null = null;

  /** Follow the wall's attributes, so a change the page makes to it shows here too. */
  #watch(target: Element | null): void {
    if (target === this.#watched) return;
    this.#mo?.disconnect();
    this.#mo = null;
    this.#watched = target;
    if (!target || typeof MutationObserver !== 'function') return;
    this.#mo = new MutationObserver(() => this.requestRender());
    this.#mo.observe(target, { attributes: true });
  }

  protected override updated(): void {
    this.#watch(this.isConnected ? this.target : null);
  }

  /** The wall it drives: the `target` set, else the element `for` names in the same root, else null. */
  get target(): GreebleTarget | null {
    if (this.#target) return this.#target;
    const id = this.getAttribute('for');
    if (!id) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    return (root.getElementById?.(id) as GreebleTarget | null) ?? null;
  }

  set target(el: GreebleTarget | null) {
    this.#target = el;
    this.#config = null;
    this.requestRender();
  }

  /** The settings it shows now. */
  get config(): GreebleConfig {
    // A wall is read live (the page may change it directly); without one, the panel keeps its own settings.
    const from = this.target?.config;
    if (from) return greebleConfigOf(from);
    this.#config ??= greebleConfigOf(this.data?.config);
    return { ...this.#config };
  }

  /** The page it shows. */
  get tab(): GreebleStudioTab {
    const want = this.#tab ?? this.data?.tab ?? this.getAttribute('tab');
    return (TABS as readonly string[]).includes(String(want)) ? (want as GreebleStudioTab) : 'theme';
  }

  get #lang(): GreebleStudioLang {
    return this.getAttribute('lang') === 'ko' ? 'ko' : 'en';
  }

  protected render(): string {
    const s = STRINGS[this.#lang];
    const c = this.config;
    const tab = this.tab;
    const id = (k: string) => `gs-${k}`;
    const tabs = TABS.map((t) => {
      const on = t === tab;
      return `<button type="button" class="tab" role="tab" id="${id(`t-${t}`)}" aria-controls="${id(`p-${t}`)}" aria-selected="${on}" tabindex="${on ? 0 : -1}" data-tab="${t}" data-key="tab-${t}">${glyph(t)}<span>${esc(s.tabs[t])}</span></button>`;
    }).join('');
    const choice = (key: GreebleStudioChoiceKey) => {
      const [title, ...labels] = s.choices[key];
      const active = greebleStudioStep(key, c[key]);
      const buttons = labels
        .map(
          (text, i) =>
            `<button type="button" class="step" aria-pressed="${i === active}" data-choice="${key}" data-step="${i}" data-key="${key}-${i}">${diagram(key, i)}<span>${esc(text)}</span></button>`,
        )
        .join('');
      return `<section class="group"><h3 id="${id(`h-${key}`)}">${esc(title)}</h3><div class="steps" role="group" aria-labelledby="${id(`h-${key}`)}">${buttons}</div></section>`;
    };
    const themes = GREEBLE_THEME_NAMES.map((name) => {
      const p = GREEBLE_THEMES[name];
      // Swatch colours are the eight built-in palettes' own #rrggbb constants.
      const swatch = `<span class="swatch" aria-hidden="true" style="background:${p.bgColor}"><i style="background:${p.accentColor}"></i><i style="background:${p.accentDim}"></i><i style="background:${p.accentBright}"></i></span>`;
      return `<button type="button" class="theme" aria-pressed="${name === c.colorPreset}" data-theme-name="${esc(name)}" data-key="theme-${esc(name)}">${swatch}<span>${esc(name)}</span></button>`;
    }).join('');
    const page = (t: GreebleStudioTab, body: string) =>
      `<div class="page" role="tabpanel" id="${id(`p-${t}`)}" aria-labelledby="${id(`t-${t}`)}"${t === tab ? '' : ' hidden'}>${body}</div>`;
    const toggle = (key: 'interaction' | 'idleScan', on: boolean) =>
      `<button type="button" class="toggle" aria-pressed="${on}" data-toggle="${key}" data-key="toggle-${key}"><span class="dot" aria-hidden="true"></span><span>${esc(s[key])}</span></button>`;
    return `<div class="studio" part="studio" role="region" aria-label="${esc(s.label)}">
<div class="tabs" role="tablist" aria-label="${esc(s.label)}">${tabs}</div>
<div class="pages">
${page('theme', `<div class="themes" role="group" aria-label="${esc(s.themes)}">${themes}</div>${TAB_OF.theme.map(choice).join('')}`)}
${page('look', TAB_OF.look.map(choice).join(''))}
${page('motion', `${TAB_OF.motion.map(choice).join('')}<div class="toggles">${toggle('interaction', c.interaction !== 'Off')}${toggle('idleScan', c.idleScan)}</div>`)}
</div>
<footer class="foot">
<button type="button" class="act" data-act="shuffle" data-key="act-shuffle">${SHUFFLE}<span>${esc(s.shuffle)}</span></button>
<button type="button" class="act" data-act="undo" data-key="act-undo"${this.#previous ? '' : ' disabled'}>${glyph('undo')}<span>${esc(s.undo)}</span></button>
<button type="button" class="act is-primary" data-act="copy" data-key="act-copy">${glyph('copy')}<span>${esc(s.copy)}</span></button>
</footer>
<p class="status" role="status">${esc(this.#status)}</p>
${this.#fallback ? `<textarea class="fallback" readonly aria-label="${esc(s.copy)}">${esc(this.#fallback)}</textarea>` : ''}
<p class="license">Greeble Systems · <a href="${GREEBLE_LICENSE_URL}" target="_blank" rel="noopener">${esc(s.license)}</a></p>
</div>`;
  }

  /** Apply `mutate` to the settings: emit `ui-change`, then (unless prevented) write what changed to the wall. */
  #change(mutate: (c: GreebleConfig) => void, cause: GreebleStudioChangeDetail['cause'], event?: Event): boolean {
    const before = this.config;
    const next = { ...before };
    mutate(next);
    const config = greebleConfigOf(next);
    const changed = diff(before, config);
    if (!changed.length) return false;
    if (!this.emit<GreebleStudioChangeDetail>('ui-change', { config, changed, cause })) return false;
    const target = this.target;
    // Undo puts the wall back as it was (its attributes and data — a `theme="auto"` wall is auto again), not as the
    // settings it resolved to.
    this.#previous = {
      config: before,
      target,
      attrs: target ? Object.fromEntries(WALL_ATTRS.map((a) => [a, target.getAttribute(a)])) : null,
      data: target?.data,
    };
    this.#config = config;
    this.#done(cause, event);
    if (target) applyGreebleChange(target, config, changed);
    return true;
  }

  #done(cause: GreebleStudioChangeDetail['cause'], event?: Event): void {
    this.#status = '';
    this.#fallback = '';
    // A cue only for what the person did — never for shuffle() or undo() called by the page.
    if (event) this.sound(cause === 'toggle' ? 'toggle' : 'select', {}, event);
    this.requestRender();
  }

  /** A new layout in a random theme (upstream's Shuffle). Returns whether anything changed. */
  shuffle(event?: Event): boolean {
    return this.#change(
      (c) => {
        c.seed = 1 + ((c.seed + Math.floor(Math.random() * 9998)) % 9999);
        const name = GREEBLE_THEME_NAMES[Math.floor(Math.random() * GREEBLE_THEME_NAMES.length)];
        Object.assign(c, GREEBLE_THEMES[name], { colorPreset: name });
      },
      'shuffle',
      event,
    );
  }

  /** Back to the settings before the last change (one step). */
  undo(event?: Event): boolean {
    const prev = this.#previous;
    if (!prev) return false;
    const changed = diff(this.config, prev.config);
    if (!this.emit<GreebleStudioChangeDetail>('ui-change', { config: prev.config, changed, cause: 'undo' }))
      return false;
    this.#previous = null;
    this.#config = prev.config;
    const target = prev.target;
    if (target && target === this.target && prev.attrs) {
      for (const [a, v] of Object.entries(prev.attrs)) {
        if (v === null) target.removeAttribute(a);
        else if (target.getAttribute(a) !== v) target.setAttribute(a, v);
      }
      if (target.data !== prev.data) target.data = prev.data;
    }
    this.#done('undo', event);
    return true;
  }

  /** Copy the `<ui-greeble …>` markup of the current settings. Resolves true when it reached the clipboard. */
  async copy(event?: Event): Promise<boolean> {
    const s = STRINGS[this.#lang];
    const code = greebleMarkup(this.config);
    const ok = await copyText(code, this.root);
    this.#status = ok ? s.copied : s.copyFailed;
    this.#fallback = ok ? '' : code;
    if (event) this.sound(ok ? 'success' : 'error', { emphasis: 'subtle' }, event);
    this.requestRender();
    return ok;
  }

  #select(tab: GreebleStudioTab, focus: boolean, event?: Event): void {
    if (tab === this.tab) return;
    const from = TABS.indexOf(this.tab);
    this.#tab = tab;
    this.sound('select', { direction: TABS.indexOf(tab) > from ? 'forward' : 'back' }, event);
    this.renderNow();
    if (focus) this.content.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus();
  }

  #onClick = (e: Event): void => {
    const el = (e.target as Element | null)?.closest?.('button');
    if (!el || (el as HTMLButtonElement).disabled) return;
    const tab = el.getAttribute('data-tab');
    if (tab) {
      this.#select(tab as GreebleStudioTab, false, e);
      return;
    }
    const name = el.getAttribute('data-theme-name');
    if (name && name in GREEBLE_THEMES) {
      this.#change((c) => Object.assign(c, GREEBLE_THEMES[name], { colorPreset: name }), 'theme', e);
      return;
    }
    const key = el.getAttribute('data-choice') as GreebleStudioChoiceKey | null;
    if (key && key in GREEBLE_STUDIO_CHOICES) {
      const value = GREEBLE_STUDIO_CHOICES[key][Number(el.getAttribute('data-step'))];
      if (value !== undefined) this.#change((c) => (c[key] = value), 'choice', e);
      return;
    }
    const toggle = el.getAttribute('data-toggle');
    if (toggle === 'interaction')
      this.#change((c) => (c.interaction = c.interaction === 'Off' ? 'Subtle' : 'Off'), 'toggle', e);
    else if (toggle === 'idleScan') this.#change((c) => (c.idleScan = !c.idleScan), 'toggle', e);
    const act = el.getAttribute('data-act');
    if (act === 'shuffle') this.shuffle(e);
    else if (act === 'undo') this.undo(e);
    else if (act === 'copy') void this.copy(e);
  };

  #onKey = (e: KeyboardEvent): void => {
    const el = e.target as HTMLElement | null;
    if (el?.getAttribute('role') !== 'tab') return;
    const from = TABS.indexOf(this.tab);
    let to = -1;
    if (e.key === 'ArrowRight') to = rovingIndex([false, false, false], from, 1);
    else if (e.key === 'ArrowLeft') to = rovingIndex([false, false, false], from, -1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = TABS.length - 1;
    if (to < 0) return;
    e.preventDefault();
    this.#select(TABS[to], true, e);
  };
}

define('ui-greeble-studio', UiGreebleStudio);

declare global {
  interface HTMLElementTagNameMap {
    'ui-greeble-studio': UiGreebleStudio;
  }
}
