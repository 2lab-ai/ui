import { define, prefersReducedMotion, UiElement } from '../../core/element';
import { attrs } from '../../core/html';
import { composedContains, resolveSubstrate } from '../thinking-orb/theme';
import {
  GREEBLE_COLOR_KEYS,
  GREEBLE_THEMES,
  type GreebleColors,
  type GreebleConfig,
  type GreebleInteraction,
  greebleConfigOf,
  greebleThemeOf,
} from './engine/config';
import { type GreebleLayoutFn, GreebleWall } from './engine/wall';
import { styles } from './styles';

/** `system` follows prefers-reduced-motion · `reduce` always the still wall · `full` always moves. */
export type GreebleMotion = 'system' | 'reduce' | 'full';

/**
 * A theme: one of the eight (`Default`, `Phosphor`, `Whiteout`, `Neon Night`, `Sodium`, `Signal Red`, `Lamp Amber`,
 * `Ink and Paper` — any case, or as a slug such as `neon-night`), or `auto`: Whiteout on a dark page, Ink and Paper on
 * a light one, following the page's theme live.
 */
export type GreebleThemeName =
  | 'Default'
  | 'Phosphor'
  | 'Whiteout'
  | 'Neon Night'
  | 'Sodium'
  | 'Signal Red'
  | 'Lamp Amber'
  | 'Ink and Paper'
  | 'auto'
  | (string & {});

/** Everything a wall can be told. Each field has an attribute of the same name (kebab-case); `data` wins. */
export interface GreebleData {
  /** The palette (default `Default`, upstream's amber and cyan); `auto` follows the page. */
  theme?: GreebleThemeName;
  /** Replace single colours of the theme (`#rrggbb`). */
  colors?: Partial<GreebleColors>;
  /** Layout seed, 1 … 9999 (default 123). Same seed, same size → same wall. */
  seed?: number;
  /** Instrument density, 0.35 … 2.5 (0.45 big · 0.75 balanced, the default · 1.2 dense). */
  density?: number;
  /** Gutter between panels in px, 2 … 14 (2 tight · 5 regular, the default · 12 airy). */
  spacing?: number;
  /** Share of large feature panels, 0 … 0.5 (0 none · 0.16 some, the default · 0.48 lots). */
  hero?: number;
  /** Floating detail in the gutters, 0 … 2 (default 1). */
  floating?: number;
  /** Glow on the panel edges, 0 … 3 (0.25 soft · 2 bright, the default · 3 overdrive). */
  glow?: number;
  /** Speed, 0 … 3 (0.35 calm · 1 normal, the default · 2.5 hyper). */
  speed?: number;
  /** How the wall reacts to the pointer and to clicks: `off`, `subtle` (default) or `strong`. */
  interaction?: 'off' | 'subtle' | 'strong' | GreebleInteraction;
  /** The diagonal wave that sweeps the wall while nobody touches it (default on). */
  idleScan?: boolean;
  /**
   * A config exported from the Greeble Systems page (its “Copy Config JSON”, or `__GREEBLES_CONFIG__`), laid under
   * the fields above — upstream's import rules (old theme names, retired palettes) apply.
   */
  config?: unknown;
  /** 'system' (default) · 'reduce' · 'full'. */
  motion?: GreebleMotion;
  /** Freeze on the current frame. */
  paused?: boolean;
  /** An accessible name: the wall becomes an image with this label (default: decorative, hidden from assistive tech). */
  label?: string;
}

/** What the element draws with now: the resolved config, motion and pause. */
export interface GreebleOptions {
  config: GreebleConfig;
  /** The theme was `auto` (the config holds the one the page resolved to). */
  auto: boolean;
  motion: GreebleMotion;
  paused: boolean;
}

/** Attribute names of the knobs, data key → attribute. */
const KNOBS: ReadonlyArray<[keyof GreebleData, string, keyof GreebleConfig]> = [
  ['seed', 'seed', 'seed'],
  ['density', 'density', 'greeblingDensity'],
  ['spacing', 'spacing', 'panelSpacing'],
  ['hero', 'hero', 'heroPanels'],
  ['floating', 'floating', 'floatingDensity'],
  ['glow', 'glow', 'glowIntensity'],
  ['speed', 'speed', 'animationSpeed'],
  ['interaction', 'interaction', 'interaction'],
  ['idleScan', 'idle-scan', 'idleScan'],
];

function pick<T extends string>(v: unknown, all: readonly T[], dflt: T): T {
  const s = String(v ?? '')
    .trim()
    .toLowerCase();
  return (all as readonly string[]).includes(s) ? (s as T) : dflt;
}

function flag(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (v === null || v === undefined) return false;
  return !/^(false|0|off|no)$/i.test(String(v).trim());
}

/** The theme a page resolves `auto` to: Whiteout on dark, Ink and Paper on light. */
export function greebleAutoTheme(substrate: 'dark' | 'light'): string {
  return substrate === 'dark' ? 'Whiteout' : 'Ink and Paper';
}

/**
 * `auto` is ink only, for a page whose colour means something (the dashboard's status colours): Whiteout is already
 * grey, and on light Ink and Paper's red live marks and orange hover tint are inked — a mid grey and a pale one.
 */
export const GREEBLE_AUTO_LIGHT_INKS: Readonly<{ accentColor: string; accentDim: string }> = Object.freeze({
  accentColor: '#6b6b6b',
  accentDim: '#b5b1a8',
});

/**
 * Resolve `data` over the attributes into a complete config (see `GreebleData`). `substrate` answers what `auto`
 * means here; a theme given explicitly replaces the colours of an imported `config`, single `colors` win over both.
 */
export function greebleOptions(
  data: GreebleData,
  attr: (name: string) => string | null,
  substrate: () => 'dark' | 'light' = () => 'dark',
): GreebleOptions {
  const d = data ?? {};
  const imported = d.config && typeof d.config === 'object' ? { ...(d.config as Record<string, unknown>) } : {};
  const rawTheme = d.theme ?? attr('theme');
  const auto =
    String(rawTheme ?? '')
      .trim()
      .toLowerCase() === 'auto';
  const theme = auto ? greebleAutoTheme(substrate()) : greebleThemeOf(rawTheme);
  const merged: Record<string, unknown> = imported;
  if (theme) {
    for (const key of GREEBLE_COLOR_KEYS) delete merged[key];
    merged.colorPreset = theme;
    if (auto && theme === 'Ink and Paper') Object.assign(merged, GREEBLE_THEMES[theme], GREEBLE_AUTO_LIGHT_INKS);
  }
  for (const [key, name, target] of KNOBS) {
    const v = d[key] ?? attr(name);
    if (v === null || v === undefined || v === '') continue;
    merged[target] = target === 'idleScan' ? flag(v) : v;
  }
  if (d.colors && typeof d.colors === 'object') {
    const base = GREEBLE_THEMES[greebleThemeOf(merged.colorPreset) ?? 'Default'];
    for (const key of GREEBLE_COLOR_KEYS) {
      merged[key] ??= base[key];
      const c = (d.colors as Record<string, unknown>)[key];
      if (typeof c === 'string') merged[key] = c;
    }
  }
  const paused = d.paused ?? attr('paused');
  return {
    config: greebleConfigOf(merged),
    auto,
    motion: pick(d.motion ?? attr('motion'), ['system', 'reduce', 'full'] as const, 'system'),
    paused: typeof paused === 'boolean' ? paused : flag(paused),
  };
}

/** Whether a wall can draw here: a 2D canvas context is available. Never throws. */
export function greebleCanDraw(): boolean {
  try {
    return typeof document !== 'undefined' && !!document.createElement('canvas').getContext('2d');
  } catch {
    return false;
  }
}

/**
 * The shared shell of `<ui-greeble>` and `<ui-greeble-instrument>`: one canvas, the wall engine, the frame loop and
 * the page signals (size, visibility, theme, reduced motion, pointer). Subclasses say how the wall is laid out.
 */
export abstract class GreebleBase<D extends GreebleData = GreebleData> extends UiElement<D> {
  #box: HTMLElement | null = null;
  #canvas: HTMLCanvasElement | null = null;
  #sheet: HTMLStyleElement | null = null;
  #wall: GreebleWall | null = null;
  #opts: GreebleOptions | null = null;
  #substrate: 'dark' | 'light' | null = null;
  #raf = 0;
  #visible = true;
  #reduced = false;
  #revealed = false;
  #layoutKey = '';
  #ro: ResizeObserver | null = null;
  #io: IntersectionObserver | null = null;
  #mo: MutationObserver | null = null;
  #scheme: MediaQueryList | null = null;
  #motion: MediaQueryList | null = null;

  /** How this element lays its wall out (the default: upstream's wall from the config). */
  protected layout(): GreebleLayoutFn | undefined {
    return undefined;
  }

  /** What the layout depends on besides the config: a change lays the wall out again (default: nothing). */
  protected layoutKey(): string {
    return '';
  }

  /** The wall engine, once rendered (null before, or where the page has no 2D canvas). */
  get wall(): GreebleWall | null {
    return this.#wall?.ok ? this.#wall : null;
  }

  /** What it draws with now, from `data` first, then the attributes. */
  get options(): GreebleOptions {
    return greebleOptions(
      this.data ?? ({} as D),
      (n) => this.getAttribute(n),
      () => this.#theme(),
    );
  }

  /** The resolved config — upstream's export shape (its “Copy Config JSON”). */
  get config(): GreebleConfig {
    return { ...this.options.config };
  }

  /** True while the frame loop is scheduled. */
  get running(): boolean {
    return this.#raf !== 0;
  }

  #theme(): 'dark' | 'light' {
    this.#substrate ??= resolveSubstrate(this, null);
    return this.#substrate;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#reduced = prefersReducedMotion();
    this.#visible = true;
    this.#substrate = null;
    if (typeof ResizeObserver === 'function') {
      this.#ro = new ResizeObserver((entries) => {
        const box = entries[entries.length - 1]?.contentRect;
        if (box) this.#scheduleResize(box.width, box.height);
      });
      // The wall's own box (the host's padding box — what the canvas fills); before the first render, after it.
      if (this.#box) this.#ro.observe(this.#box);
    }
    if (typeof IntersectionObserver === 'function') {
      this.#io = new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1];
        if (!e) return;
        this.#visible = e.isIntersecting;
        if (this.#visible) {
          this.#wall?.resume();
          this.#start();
        } else this.#stop();
      });
      this.#io.observe(this);
    }
    if (typeof MutationObserver === 'function') {
      this.#mo = new MutationObserver(this.#onTree);
      const watch = {
        attributes: true,
        subtree: true,
        attributeFilter: ['data-theme', 'data-palette', 'data-design', 'class'],
      };
      this.#mo.observe(document.documentElement, watch);
      const root = this.getRootNode();
      if (root !== document && root instanceof ShadowRoot) this.#mo.observe(root, watch);
    }
    if (typeof matchMedia === 'function') {
      this.#scheme = matchMedia('(prefers-color-scheme: dark)');
      this.#scheme.addEventListener?.('change', this.#onScheme);
      this.#motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.#motion.addEventListener?.('change', this.#onMotion);
    }
    document.addEventListener('visibilitychange', this.#onVisibility);
    this.addEventListener('pointermove', this.#onPointer, { passive: true });
    this.addEventListener('pointerdown', this.#onPointer, { passive: true });
    this.addEventListener('pointerup', this.#onPointerUp, { passive: true });
    this.addEventListener('pointerleave', this.#onRelease);
    this.addEventListener('pointercancel', this.#onRelease);
    this.addEventListener('click', this.#onClick);
    window.addEventListener('blur', this.#onRelease);
  }

  override disconnectedCallback(): void {
    this.#stop();
    this.#cancelResize();
    this.#ro?.disconnect();
    this.#io?.disconnect();
    this.#mo?.disconnect();
    this.#scheme?.removeEventListener?.('change', this.#onScheme);
    this.#motion?.removeEventListener?.('change', this.#onMotion);
    this.#ro = null;
    this.#io = null;
    this.#mo = null;
    this.#scheme = null;
    this.#motion = null;
    document.removeEventListener('visibilitychange', this.#onVisibility);
    this.removeEventListener('pointermove', this.#onPointer);
    this.removeEventListener('pointerdown', this.#onPointer);
    this.removeEventListener('pointerup', this.#onPointerUp);
    this.removeEventListener('pointerleave', this.#onRelease);
    this.removeEventListener('pointercancel', this.#onRelease);
    this.removeEventListener('click', this.#onClick);
    window.removeEventListener('blur', this.#onRelease);
    super.disconnectedCallback();
  }

  #a11y(): Record<string, string | null> {
    const label = String(this.data?.label ?? this.getAttribute('label') ?? '').trim();
    if (!label) return { role: null, 'aria-label': null, 'aria-hidden': 'true' };
    return { role: 'img', 'aria-label': label, 'aria-hidden': null };
  }

  protected render(): string {
    return `<style></style><div class="wall" part="wall"${attrs(this.#a11y())}><canvas class="canvas" part="canvas" aria-hidden="true"></canvas></div><div class="content" part="content"><slot></slot></div>`;
  }

  /** The canvas is made once and kept: later renders patch the label, the background and the config. */
  protected override update(): void {
    if (!this.#box) {
      this.content.innerHTML = this.render();
      this.#sheet = this.content.querySelector('style');
      this.#box = this.content.querySelector<HTMLElement>('.wall');
      this.#canvas = this.content.querySelector('canvas');
      if (this.#canvas) this.#wall = new GreebleWall(this.#canvas, { layout: this.layout() });
      if (this.#box) this.#ro?.observe(this.#box);
    } else {
      for (const [k, v] of Object.entries(this.#a11y())) {
        if (v === null) this.#box.removeAttribute(k);
        else if (this.#box.getAttribute(k) !== v) this.#box.setAttribute(k, v);
      }
    }
    const o = this.options;
    this.#opts = o;
    // Not escaped: both are validated #rrggbb (greebleConfigOf).
    const css = `:host { --greeble-bg: ${o.config.bgColor}; --greeble-ink: ${o.config.textColor}; }`;
    if (this.#sheet && this.#sheet.textContent !== css) this.#sheet.textContent = css;
    const wall = this.#wall;
    if (wall) {
      wall.setConfig(o.config);
      const key = this.layoutKey();
      if (key !== this.#layoutKey) {
        this.#layoutKey = key;
        if (wall.sized) wall.regenerate(false);
      }
      if (!this.#ro) this.#resize(this.clientWidth || 300, this.clientHeight || 150);
    }
    if (this.#isStill() || o.paused) this.#stop();
    else this.#start();
    // The plate is redrawn only when what it shows changed (the wall's own key); an unrelated render costs a frame.
    this.#draw();
    this.updated();
  }

  /** Lay the wall out again with a new seed (and a random theme when `theme` is true). Returns the new seed. */
  shuffle(options: { theme?: boolean } = {}): number {
    const o = this.options.config;
    const seed = 1 + ((o.seed + Math.floor(Math.random() * 9998)) % 9999);
    this.setAttribute('seed', String(seed));
    if (this.data && 'seed' in this.data) this.data = { ...this.data, seed };
    if (options.theme) {
      const names = Object.keys(GREEBLE_THEMES);
      const theme = names[Math.floor(Math.random() * names.length)];
      this.setAttribute('theme', theme);
      if (this.data && 'theme' in this.data) this.data = { ...this.data, theme };
    }
    return seed;
  }

  #isStill(): boolean {
    const m = this.#opts?.motion ?? 'system';
    return m === 'reduce' || (m === 'system' && this.#reduced);
  }

  #resizeTimer: ReturnType<typeof setTimeout> | 0 = 0;
  #resizeFrame = 0;
  #pending: [number, number] | null = null;

  /**
   * Size the wall to w × h. The first size applies at once; later ones wait for the box to settle (upstream: 120 ms,
   * then a frame — a sidebar's transition rebuilds once, not every frame), the canvas stretching meanwhile.
   */
  #scheduleResize(w: number, h: number): void {
    if (!this.#wall?.sized) {
      this.#cancelResize();
      this.#resize(w, h);
      return;
    }
    this.#pending = [w, h];
    this.#cancelResize(true);
    this.#resizeTimer = setTimeout(() => {
      this.#resizeTimer = 0;
      const apply = () => {
        this.#resizeFrame = 0;
        const next = this.#pending;
        this.#pending = null;
        if (next) this.#resize(next[0], next[1]);
      };
      if (typeof requestAnimationFrame === 'function') this.#resizeFrame = requestAnimationFrame(apply);
      else apply();
    }, 120);
  }

  #cancelResize(keepPending = false): void {
    if (this.#resizeTimer) clearTimeout(this.#resizeTimer);
    if (this.#resizeFrame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.#resizeFrame);
    this.#resizeTimer = 0;
    this.#resizeFrame = 0;
    if (!keepPending) this.#pending = null;
  }

  #resize(w: number, h: number): void {
    const wall = this.#wall;
    if (!wall) return;
    // The first layout fades in panel by panel (upstream's reveal); a resize lays out at once.
    const reveal = !this.#revealed && !this.#isStill();
    if (wall.resize(Math.round(w), Math.round(h), reveal)) {
      if (wall.panels.length) this.#revealed = true;
      this.#draw();
    }
  }

  #draw(force = false): void {
    const wall = this.#wall;
    if (!wall?.ok || !wall.sized) return;
    if (force) wall.invalidate();
    const still = this.#isStill() || !!this.#opts?.paused;
    try {
      wall.frame(typeof performance !== 'undefined' ? performance.now() : 0, still);
    } catch {
      // A frame that throws draws nothing rather than taking the page down.
    }
  }

  #canRun(): boolean {
    return (
      this.isConnected &&
      this.#visible &&
      !!this.#wall?.ok &&
      !this.#isStill() &&
      !this.#opts?.paused &&
      !(typeof document !== 'undefined' && document.hidden) &&
      typeof requestAnimationFrame === 'function'
    );
  }

  #start(): void {
    if (this.#raf || !this.#canRun()) return;
    this.#raf = requestAnimationFrame(this.#frame);
  }

  #stop(): void {
    if (this.#raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.#raf);
    this.#raf = 0;
  }

  #frame = (): void => {
    this.#raf = 0;
    this.#draw();
    if (this.#canRun()) this.#raf = requestAnimationFrame(this.#frame);
  };

  // ── Pointer ────────────────────────────────────────────────────────────────

  // Pointer coordinates stay in layout pixels even during a debounced resize.
  #locate(event: { clientX: number; clientY: number }): { x: number; y: number } | null {
    const wall = this.#wall;
    const c = this.#canvas;
    if (!wall?.sized || !c) return null;
    const box = c.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    return {
      x: ((event.clientX - box.left) * wall.W) / box.width,
      y: ((event.clientY - box.top) * wall.H) / box.height,
    };
  }

  #onPointer = (event: PointerEvent): void => {
    if (event.isPrimary === false) return;
    this.#wall?.pointer(this.#locate(event));
  };

  #onPointerUp = (event: PointerEvent): void => {
    this.#wall?.pauseScan();
    if (event.pointerType === 'touch') this.#wall?.pointer(null);
  };

  #onRelease = (): void => {
    this.#wall?.pointer(null);
  };

  // Use the browser's click gesture so a touch scroll never fires a calibration. Only a click on the wall itself:
  // a click on the page's own content above it is the page's.
  #onClick = (event: MouseEvent): void => {
    if (!this.#canvas || event.composedPath()[0] !== this.#canvas) return;
    const point = this.#locate(event);
    if (point) this.#wall?.click(point, this.#isStill());
  };

  // ── Page signals ───────────────────────────────────────────────────────────

  #onTree = (records: MutationRecord[]): void => {
    if (!this.#opts?.auto) return;
    if (!records.some((r) => composedContains(r.target, this))) return;
    this.#substrate = null;
    this.requestRender();
  };

  #onScheme = (): void => {
    this.#substrate = null;
    if (this.#opts?.auto) this.requestRender();
  };

  #onMotion = (): void => {
    this.#reduced = prefersReducedMotion();
    this.requestRender();
  };

  #onVisibility = (): void => {
    if (document.hidden) this.#stop();
    else {
      this.#wall?.resume();
      this.#draw();
      this.#start();
    }
  };
}

/**
 * `<ui-greeble>` — a living sci-fi instrument wall that fills its box: panels of gauges, radar, scopes, spectra,
 * waterfalls, a network and 25 more instruments, laid out from a seed, in one of eight themes. The page's own content
 * goes inside and sits above it. Hover lights the panels near the pointer; a click on a panel runs a calibration line
 * that its neighbours echo; while nobody touches it a wave sweeps across.
 *
 * One 2D canvas (the plate cached once, the live signals drawn over it each frame), at devicePixelRatio 2 at most and
 * never more than 12 MP, lowered under sustained frame pressure. No frame runs off screen, in a hidden tab or while
 * paused; reduced motion is one still wall. Decorative unless it is given a `label`.
 *
 * Ported from Greeble Systems (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/).
 */
export class UiGreeble extends GreebleBase<GreebleData> {
  static override styles = [styles];
  static get observedAttributes(): string[] {
    return [
      'theme',
      'seed',
      'density',
      'spacing',
      'hero',
      'floating',
      'glow',
      'speed',
      'interaction',
      'idle-scan',
      'motion',
      'paused',
      'label',
    ];
  }

  attributeChangedCallback(_name: string, old: string | null, value: string | null): void {
    if (old === value) return;
    this.requestRender();
  }
}

define('ui-greeble', UiGreeble);

declare global {
  interface HTMLElementTagNameMap {
    'ui-greeble': UiGreeble;
  }
}
