import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  GREEBLE_DEFAULT_CONFIG,
  GREEBLE_THEME_NAMES,
  GREEBLE_THEMES,
  greebleConfigOf,
  greebleSerializableConfig,
  greebleThemeOf,
} from './engine/config';
import {
  GREEBLE_CHANNELS,
  GREEBLE_DIALS,
  GREEBLE_INSTRUMENT_KINDS,
  GREEBLE_INSTRUMENTS,
  GREEBLE_SIZES,
  greebleInstrumentKindOf,
  telemetry,
} from './engine/instruments';
import { greebleLayout, greebleMakePanel } from './engine/layout';
import { bindGreebleSurface, greebleRoles } from './engine/paint';
import { GreebleWall } from './engine/wall';
import { type FakeContext, fakeContext, installFakeCanvas } from './fixtures';
import './greeble';
import { GREEBLE_AUTO_LIGHT_INKS, greebleAutoTheme, greebleOptions, type UiGreeble } from './greeble';

const NO_REVEAL = { revealStartAt: -500, revealDurationMs: 90, revealStepMs: 6, maxRevealTotalMs: 350 };

// Seed 123 at 1000 × 400 — the layout whose still frame was checked pixel for pixel against upstream's own
// assets/main.js in Chromium (0 of 400 000 pixels differ): kind, x, y, w, h, face seed, header, footer, hop.
const GOLDEN_123 = [
  ['mesh', 7, 7, 170, 64, 24645, 13, 0, 0],
  ['eye', 184, 7, 123, 64, 27886, 13, 0, 1],
  ['seismograph', 314, 7, 112, 64, 8107, 13, 0, 2],
  ['scan', 433, 7, 139, 64, 13267, 13, 0, 3],
  ['vector', 579, 7, 168, 172, 21382, 30, 17, 0],
  ['spectrum', 754, 7, 70, 64, 25020, 0, 0, 1],
  ['armature', 831, 7, 162, 172, 27831, 30, 17, 2],
  ['cellular', 7, 78, 170, 101, 46850, 13, 0, 0],
  ['radar', 184, 78, 123, 101, 96875, 13, 0, 1],
  ['relay', 314, 78, 258, 101, 2401, 13, 0, 2],
  ['scatter', 754, 78, 70, 101, 1885, 0, 0, 0],
  ['sliders', 7, 186, 104, 133, 7319, 13, 0, 0],
  ['echoes', 118, 186, 311, 207, 85800, 30, 17, 1],
  ['vu', 436, 186, 152, 133, 94220, 30, 17, 2],
  ['ladder', 595, 186, 115, 133, 64586, 13, 0, 3],
  ['atlas', 717, 186, 276, 207, 34673, 30, 17, 0],
  ['network', 7, 326, 104, 67, 6264, 13, 0, 0],
  ['scope', 436, 326, 152, 67, 93696, 13, 0, 0],
  ['sequencer', 595, 326, 115, 67, 22412, 13, 0, 1],
];
// Ink and Paper, seed 777, density 1.2, lots of large panels, airy — the second pixel-checked wall (kinds in order).
const GOLDEN_777 =
  'matrix waterfall cellular vortex sorting echoes sequencer atlas armature eye sliders scan tuner gauge cellular ladder rings mesh knobs scope vector seismograph radar spectrum pressure vu network matrix sequencer scan sliders echoes knobs tuner';

let undo: () => void;
beforeAll(() => {
  undo = installFakeCanvas();
});
afterAll(() => undo());
afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

function surfaceFor(config = greebleConfigOf()) {
  const canvas = document.createElement('canvas');
  const ctx = fakeContext(canvas);
  return { ctx, surface: { ctx, dpr: 2, config, roles: greebleRoles(config), rgbaCache: new Map() } };
}

describe('config', () => {
  it('defaults are upstream’s: amber and cyan, seed 123, balanced, some large panels, subtle, idle scan', () => {
    const c = greebleConfigOf();
    expect(c).toEqual({ ...GREEBLE_DEFAULT_CONFIG });
    expect(c.colorPreset).toBe('Default');
    expect(Object.keys(greebleSerializableConfig(c))).toHaveLength(18);
  });

  it('eight themes, in upstream’s order; names, slugs and legacy names resolve', () => {
    expect(GREEBLE_THEME_NAMES).toEqual([
      'Default',
      'Phosphor',
      'Whiteout',
      'Neon Night',
      'Sodium',
      'Signal Red',
      'Lamp Amber',
      'Ink and Paper',
    ]);
    expect(greebleThemeOf('neon-night')).toBe('Neon Night');
    expect(greebleThemeOf(' INK AND PAPER ')).toBe('Ink and Paper');
    expect(greebleThemeOf('Cryo')).toBe('Whiteout');
    expect(greebleThemeOf('Synthwave')).toBe('Neon Night');
    expect(greebleThemeOf('nope')).toBeNull();
  });

  it('upstream import rules: a retired palette’s untouched swatches move to the successor, edits stay', () => {
    // Cryo's retired swatches, with one edited (accentColor).
    const c = greebleConfigOf({
      colorPreset: 'Cryo',
      bgColor: '#03132a',
      panelBg: '#050d19',
      borderColor: '#157197',
      accentColor: '#123456',
    });
    expect(c.colorPreset).toBe('Whiteout');
    expect(c.bgColor).toBe(GREEBLE_THEMES.Whiteout.bgColor);
    expect(c.borderColor).toBe(GREEBLE_THEMES.Whiteout.borderColor);
    expect(c.accentColor).toBe('#123456');
  });

  it('every value is checked: no colour that is not #rrggbb, numbers clamped to the sliders’ ranges', () => {
    const c = greebleConfigOf({
      bgColor: 'red;}</style><script>alert(1)</script>',
      textColor: 'url(javascript:x)',
      glowIntensity: 99,
      animationSpeed: -4,
      greeblingDensity: '0.01',
      panelSpacing: 'wide',
      seed: 123456,
      heroPanels: 2,
      interaction: 'STRONG',
      idleScan: 'off',
    });
    expect(c.bgColor).toBe(GREEBLE_DEFAULT_CONFIG.bgColor);
    expect(c.textColor).toBe(GREEBLE_DEFAULT_CONFIG.textColor);
    expect(c.glowIntensity).toBe(3);
    expect(c.animationSpeed).toBe(0);
    expect(c.greeblingDensity).toBe(0.35);
    expect(c.panelSpacing).toBe(5);
    expect(c.seed).toBe(9999);
    expect(c.heroPanels).toBe(0.5);
    expect(c.interaction).toBe('Strong');
    expect(c.idleScan).toBe(false);
  });
});

describe('options (attributes and data)', () => {
  const attr = (map: Record<string, string>) => (n: string) => map[n] ?? null;

  it('attributes map onto upstream’s keys; data wins', () => {
    const o = greebleOptions(
      { density: 1.2 },
      attr({ theme: 'sodium', seed: '42', density: '0.45', spacing: '12', hero: '0', glow: '0.25', speed: '0.35' }),
    );
    expect(o.config).toMatchObject({
      colorPreset: 'Sodium',
      seed: 42,
      greeblingDensity: 1.2,
      panelSpacing: 12,
      heroPanels: 0,
      glowIntensity: 0.25,
      animationSpeed: 0.35,
      bgColor: GREEBLE_THEMES.Sodium.bgColor,
    });
  });

  it('`auto` is Whiteout on a dark page and Ink and Paper on a light one', () => {
    expect(greebleOptions({ theme: 'auto' }, attr({}), () => 'dark').config.colorPreset).toBe('Whiteout');
    expect(greebleOptions({}, attr({ theme: 'AUTO' }), () => 'light').config.colorPreset).toBe('Ink and Paper');
    expect(greebleOptions({ theme: 'auto' }, attr({})).auto).toBe(true);
    expect(greebleAutoTheme('light')).toBe('Ink and Paper');
  });

  it('`auto` is ink only: on light the paper’s red and orange marks are inked grey; a single colour still wins', () => {
    const light = greebleOptions({ theme: 'auto' }, attr({}), () => 'light').config;
    expect(light).toMatchObject({ ...GREEBLE_AUTO_LIGHT_INKS, bgColor: GREEBLE_THEMES['Ink and Paper'].bgColor });
    for (const k of ['accentColor', 'accentDim'] as const) {
      const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(light[k].slice(i, i + 2), 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b), k).toBeLessThan(16);
    }
    expect(greebleOptions({ theme: 'Ink and Paper' }, attr({})).config.accentColor).toBe('#cd4d4c');
    expect(
      greebleOptions({ theme: 'auto', colors: { accentColor: '#112233' } }, attr({}), () => 'light').config.accentColor,
    ).toBe('#112233');
    const dark = greebleOptions({ theme: 'auto' }, attr({}), () => 'dark').config;
    expect(dark.accentColor).toBe(GREEBLE_THEMES.Whiteout.accentColor);
  });

  it('an imported config keeps its colours unless a theme is given; single colours win over both', () => {
    const imported = { colorPreset: 'Default', bgColor: '#111111', seed: 5 };
    expect(greebleOptions({ config: imported }, attr({})).config.bgColor).toBe('#111111');
    expect(greebleOptions({ config: imported, theme: 'Phosphor' }, attr({})).config).toMatchObject({
      bgColor: GREEBLE_THEMES.Phosphor.bgColor,
      seed: 5,
    });
    const c = greebleOptions({ theme: 'Phosphor', colors: { accentColor: '#abcdef', glowColor: 'nope' } }, attr({}));
    expect(c.config.accentColor).toBe('#abcdef');
    expect(c.config.glowColor).toBe(GREEBLE_THEMES.Phosphor.glowColor);
  });

  it('idle-scan="false" and interaction="off" turn them off; motion and paused parse', () => {
    const o = greebleOptions({}, attr({ 'idle-scan': 'false', interaction: 'off', motion: 'reduce', paused: '' }));
    expect(o.config.idleScan).toBe(false);
    expect(o.config.interaction).toBe('Off');
    expect(o.motion).toBe('reduce');
    expect(o.paused).toBe(true);
  });
});

describe('layout', () => {
  it('seed 123 at 1000 × 400 lays out upstream’s wall exactly (pixel-checked golden)', () => {
    const { panels, gutter } = greebleLayout(1000, 400, greebleConfigOf({ seed: 123 }), NO_REVEAL);
    expect(gutter).toBe(7);
    expect(
      panels.map((p) => [greebleInstrumentKindOf(p.draw), p.x, p.y, p.w, p.h, p.face.seed, p.header, p.footer, p.hop]),
    ).toEqual(GOLDEN_123);
    const paper = greebleLayout(
      1000,
      400,
      greebleConfigOf({
        colorPreset: 'Ink and Paper',
        seed: 777,
        greeblingDensity: 1.2,
        heroPanels: 0.48,
        panelSpacing: 12,
      }),
      NO_REVEAL,
    );
    expect(paper.gutter).toBe(10);
    expect(paper.panels.map((p) => greebleInstrumentKindOf(p.draw)).join(' ')).toBe(GOLDEN_777);
  });

  it('same seed and size → the same wall; another seed → another', () => {
    const a = greebleLayout(1280, 720, greebleConfigOf({ seed: 9 }), NO_REVEAL).panels.map((p) => [p.x, p.y, p.w, p.h]);
    const b = greebleLayout(1280, 720, greebleConfigOf({ seed: 9 }), NO_REVEAL).panels.map((p) => [p.x, p.y, p.w, p.h]);
    const c = greebleLayout(1280, 720, greebleConfigOf({ seed: 10 }), NO_REVEAL).panels.map((p) => [
      p.x,
      p.y,
      p.w,
      p.h,
    ]);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('panels stay inside the wall, never overlap, and each instrument fits its size table (or is the filler)', () => {
    for (const seed of [1, 77, 123, 4242, 9999])
      for (const [W, H] of [
        [1920, 1080],
        [640, 360],
        [390, 844],
      ]) {
        const { panels, gutter } = greebleLayout(W, H, greebleConfigOf({ seed, heroPanels: 0.48 }), NO_REVEAL);
        expect(panels.length).toBeGreaterThan(0);
        for (const p of panels) {
          expect(p.x).toBeGreaterThanOrEqual(gutter);
          expect(p.y).toBeGreaterThanOrEqual(gutter);
          expect(p.x + p.w).toBeLessThanOrEqual(W);
          expect(p.y + p.h).toBeLessThanOrEqual(H);
          const size = GREEBLE_SIZES.find((s) => s.draw === p.draw);
          if (size) {
            expect(p.w).toBeGreaterThanOrEqual(size.width);
            expect(p.h).toBeGreaterThanOrEqual(size.height);
          } else expect(p.draw).toBe(GREEBLE_INSTRUMENTS.compact);
        }
        for (let i = 0; i < panels.length; i++)
          for (let j = i + 1; j < panels.length; j++) {
            const a = panels[i];
            const b = panels[j];
            const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
            expect(overlap, `${seed} ${W}×${H} panels ${i} and ${j}`).toBe(false);
          }
      }
  });

  it('the first layout fades in within 350 ms, panel by panel', () => {
    const { panels } = greebleLayout(1280, 720, greebleConfigOf(), {
      revealStartAt: 1000,
      revealDurationMs: 90,
      revealStepMs: 6,
      maxRevealTotalMs: 350,
    });
    const ends = panels.map((p) => p.revealAt + p.revealDuration);
    expect(Math.min(...panels.map((p) => p.revealAt))).toBe(1000);
    expect(Math.max(...ends)).toBeLessThanOrEqual(1350 + 1e-9);
  });
});

describe('instruments', () => {
  it('32 kinds, each with a telemetry channel; 31 in the size table, the filler last', () => {
    expect(GREEBLE_INSTRUMENT_KINDS).toHaveLength(32);
    expect(GREEBLE_INSTRUMENT_KINDS.at(-1)).toBe('compact');
    expect(GREEBLE_SIZES).toHaveLength(31);
    for (const kind of GREEBLE_INSTRUMENT_KINDS) expect(GREEBLE_CHANNELS.get(GREEBLE_INSTRUMENTS[kind])).toBeTruthy();
    expect(GREEBLE_CHANNELS.get(GREEBLE_INSTRUMENTS.gauge)).toMatchObject({ name: 'TORQUE', unit: 'Nm' });
    expect(GREEBLE_DIALS.size).toBe(8);
  });

  it('every instrument draws its plate and a run of live frames in every theme, from its smallest box to a big one', () => {
    for (const theme of GREEBLE_THEME_NAMES) {
      const { ctx, surface } = surfaceFor(greebleConfigOf({ colorPreset: theme }));
      bindGreebleSurface(surface);
      for (const kind of GREEBLE_INSTRUMENT_KINDS) {
        const size = GREEBLE_SIZES.find((s) => s.draw === GREEBLE_INSTRUMENTS[kind]);
        for (const [w, h] of [
          [size?.width ?? 24, size?.height ?? 24],
          [300, 240],
        ]) {
          const p = greebleMakePanel(4, 4, w, h, GREEBLE_INSTRUMENTS[kind], 4242);
          expect(() => {
            if (p.header) telemetry(p, 0, true);
            p.draw(p.face, 0, true);
            for (const t of [0, 0.4, 3.7, 61.2, 1234.5]) {
              if (p.header) telemetry(p, t, false);
              p.draw(p.face, t, false);
            }
          }, `${theme} ${kind} ${w}×${h}`).not.toThrow();
        }
      }
      expect((ctx as unknown as FakeContext).calls.length).toBeGreaterThan(1000);
    }
  });

  it('drawn smaller than the wall would ever make it (a 24 px mark), no instrument hands the canvas a negative radius', () => {
    const { surface } = surfaceFor();
    bindGreebleSurface(surface);
    for (const kind of GREEBLE_INSTRUMENT_KINDS)
      for (const [w, h] of [
        [24, 24],
        [12, 40],
        [40, 12],
      ]) {
        const p = greebleMakePanel(0, 0, w, h, GREEBLE_INSTRUMENTS[kind], 7);
        expect(() => {
          p.draw(p.face, 0, true);
          p.draw(p.face, 2.5, false);
        }, `${kind} ${w}×${h}`).not.toThrow();
      }
  });
});

describe('wall engine', () => {
  function wall(W = 800, H = 400, config = greebleConfigOf()) {
    const canvas = document.createElement('canvas');
    const w = new GreebleWall(canvas, { devicePixelRatio: 2 });
    w.setConfig(config);
    w.resize(W, H);
    return { w, canvas, ctx: canvas.getContext('2d') as unknown as FakeContext };
  }

  it('sizes the backing store at devicePixelRatio and lays the wall out', () => {
    const { w, canvas } = wall();
    expect(w.ok).toBe(true);
    expect([canvas.width, canvas.height]).toEqual([1600, 800]);
    expect(w.panels.length).toBeGreaterThan(5);
  });

  it('never allocates more than 12 MP: a big wall at ratio 2 drops to the largest scale that fits', () => {
    const square = wall(2000, 2000);
    expect(square.w.dpr).toBe(1.5);
    const uhd = wall(3840, 2160);
    expect(uhd.w.dpr).toBe(1);
    for (const { canvas } of [square, uhd]) expect(canvas.width * canvas.height).toBeLessThanOrEqual(12000000);
  });

  it('draws a frame; a still frame with nothing changed draws nothing again', () => {
    const { w, ctx } = wall();
    expect(w.frame(1000)).toBe(true);
    expect(ctx.calls).toContain('drawImage');
    expect(w.frame(2000, true)).toBe(true);
    expect(w.frame(3000, true)).toBe(false);
    w.invalidate();
    expect(w.frame(4000, true)).toBe(true);
  });

  it('elapsed signal time follows speed; still holds it', () => {
    const { w } = wall(800, 400, greebleConfigOf({ animationSpeed: 2 }));
    w.frame(1000);
    w.frame(1050);
    expect(w.elapsed).toBeCloseTo(0.1, 5);
    w.frame(1100, true);
    expect(w.elapsed).toBeCloseTo(0.1, 5);
  });

  it('a click pings the panel under it and echoes its neighbours; interaction off ignores it', () => {
    const { w } = wall();
    const target = w.panels[3];
    const hit = w.click({ x: target.x + 2, y: target.y + 2 });
    expect(hit).toBe(target);
    expect(Number.isFinite(target.ping)).toBe(true);
    expect(w.panels.some((p) => p !== target && Number.isFinite(p.echo))).toBe(true);
    const off = wall(800, 400, greebleConfigOf({ interaction: 'Off' })).w;
    expect(off.click({ x: off.panels[0].x + 1, y: off.panels[0].y + 1 })).toBeNull();
    // Reduced motion: the panel pings, no echo travels.
    const still = wall().w;
    still.click({ x: still.panels[0].x + 1, y: still.panels[0].y + 1 }, true);
    expect(still.panels.some((p) => Number.isFinite(p.echo))).toBe(false);
  });

  it('a new seed lays the wall out again; a new colour only redraws the plate', () => {
    const { w } = wall();
    const before = w.panels;
    w.setConfig(greebleConfigOf({ colorPreset: 'Phosphor' }));
    expect(w.panels).toBe(before);
    w.setConfig(greebleConfigOf({ colorPreset: 'Phosphor', seed: 5 }));
    expect(w.panels).not.toBe(before);
  });

  it('without a 2D canvas it is inert, never throwing', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getContext').mockReturnValue(null);
    const w = new GreebleWall(canvas);
    expect(w.ok).toBe(false);
    w.resize(400, 300);
    expect(w.frame(1)).toBe(false);
  });
});

describe('<ui-greeble>', () => {
  function mount(attrs: Record<string, string> = {}, html = ''): UiGreeble {
    const el = document.createElement('ui-greeble');
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.innerHTML = html;
    document.body.append(el);
    el.renderNow();
    return el;
  }

  it('is a decorative canvas behind a slot: aria-hidden, the page’s content above', () => {
    const el = mount({}, '<h1>Hi</h1>');
    const root = el.shadowRoot!;
    const wallBox = root.querySelector('.wall')!;
    expect(wallBox.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('canvas')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.content slot')).toBeTruthy();
    expect(el.querySelector('h1')!.textContent).toBe('Hi');
  });

  it('a label makes it an image with that name, escaped', () => {
    const el = mount({ label: '<img src=x onerror=alert(1)> Ops' });
    const wallBox = el.shadowRoot!.querySelector('.wall')!;
    expect(wallBox.getAttribute('role')).toBe('img');
    expect(wallBox.getAttribute('aria-label')).toBe('<img src=x onerror=alert(1)> Ops');
    expect(el.shadowRoot!.querySelector('img')).toBeNull();
  });

  it('paints the theme’s background before the first frame; a hostile colour never reaches the sheet', () => {
    const el = mount({ theme: 'neon-night' });
    const sheet = () => el.shadowRoot!.querySelectorAll('style')[1]?.textContent ?? '';
    expect(sheet()).toContain(`--greeble-bg: ${GREEBLE_THEMES['Neon Night'].bgColor}`);
    el.data = { colors: { bgColor: 'red;}</style><script>alert(1)</script>' } };
    el.renderNow();
    expect(sheet()).toContain(`--greeble-bg: ${GREEBLE_THEMES['Neon Night'].bgColor}`);
    expect(sheet()).not.toContain('<');
  });

  it('config reads back upstream’s shape; shuffle gives a new seed', () => {
    const el = mount({ theme: 'Whiteout', seed: '42', density: '1.2' });
    expect(el.config).toMatchObject({ colorPreset: 'Whiteout', seed: 42, greeblingDensity: 1.2 });
    const seed = el.shuffle();
    expect(seed).not.toBe(42);
    expect(el.getAttribute('seed')).toBe(String(seed));
    el.shuffle({ theme: true });
    expect(GREEBLE_THEME_NAMES).toContain(el.getAttribute('theme'));
  });

  it('reduced motion and pause stop the loop; full motion runs it; disconnect stops it', () => {
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 7);
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
    const el = mount({ motion: 'full' });
    expect(el.running).toBe(true);
    el.setAttribute('paused', '');
    el.renderNow();
    expect(el.running).toBe(false);
    el.removeAttribute('paused');
    el.setAttribute('motion', 'reduce');
    el.renderNow();
    expect(el.running).toBe(false);
    el.setAttribute('motion', 'full');
    el.renderNow();
    expect(el.running).toBe(true);
    el.remove();
    expect(el.running).toBe(false);
    expect(raf).toHaveBeenCalled();
  });

  it('a click on the page’s own content is not a calibration; a click on the wall is', () => {
    const el = mount({ motion: 'full' }, '<button>Go</button>');
    const w = el.wall!;
    w.resize(600, 300);
    const spy = vi.spyOn(w, 'click');
    el.querySelector('button')!.click();
    expect(spy).not.toHaveBeenCalled();
    const canvas = el.shadowRoot!.querySelector('canvas')!;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 600,
      height: 300,
      right: 600,
      bottom: 300,
      x: 0,
      y: 0,
      toJSON() {},
    } as DOMRect);
    canvas.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, clientX: 20, clientY: 20 }));
    expect(spy).toHaveBeenCalledWith({ x: 20, y: 20 }, false);
  });

  it('theme="auto" follows the page’s data-theme', async () => {
    document.documentElement.setAttribute('data-theme', 'light');
    const el = mount({ theme: 'auto' });
    expect(el.config.colorPreset).toBe('Ink and Paper');
    document.documentElement.setAttribute('data-theme', 'dark');
    await new Promise((r) => setTimeout(r, 0));
    el.renderNow();
    expect(el.config.colorPreset).toBe('Whiteout');
    document.documentElement.removeAttribute('data-theme');
  });
});

describe('resize (review findings, PR #116)', () => {
  it('watches the wall’s own box, sizes at once the first time, then waits for the box to settle', () => {
    vi.useFakeTimers();
    const seen: Element[] = [];
    let fire: (w: number, h: number) => void = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: (e: { contentRect: { width: number; height: number } }[]) => void) {
          fire = (width, height) => cb([{ contentRect: { width, height } }]);
        }
        observe(el: Element) {
          seen.push(el);
        }
        disconnect() {}
      },
    );
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    try {
      const el = document.createElement('ui-greeble');
      el.setAttribute('motion', 'reduce');
      el.style.padding = '48px 24px';
      document.body.append(el);
      el.renderNow();
      expect(seen).toContain(el.shadowRoot!.querySelector('.wall'));
      expect(seen).not.toContain(el);
      fire(600, 300);
      expect(el.wall!.W).toBe(600);
      fire(700, 300);
      fire(800, 320);
      expect(el.wall!.W).toBe(600);
      vi.advanceTimersByTime(119);
      expect(el.wall!.W).toBe(600);
      vi.advanceTimersByTime(1);
      expect([el.wall!.W, el.wall!.H]).toEqual([800, 320]);
      fire(900, 320);
      el.remove();
      vi.advanceTimersByTime(500);
      expect(el.wall!.W).toBe(800);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });
});
