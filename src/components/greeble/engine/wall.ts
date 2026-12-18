// Ported from Greeble Systems (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/, assets/main.js).
// The wall: the cached plate layer, the frame, the reactions (pointer focus, the calibration ping and its echo, the
// idle scan), the gutter trim and the adaptive backing scale — upstream's maths kept as written, its module state
// moved onto an instance so a page can hold any number of walls. The element owns the loop and the observers.

import { GREEBLE_COLOR_KEYS, type GreebleConfig, greebleConfigOf } from './config';
import { dialTrim, drawCalibration, GREEBLE_DIALS, type GreeblePanel, glass, telemetry } from './instruments';
import { type GreebleLayout, type GreebleReveal, greebleLayout } from './layout';
import {
  abs,
  bindGreebleSurface,
  block,
  brackets,
  clamp,
  ctx,
  DPR,
  drawPanelBorder,
  drawPanelGlow,
  drawTicksH,
  drawTicksV,
  floor,
  type GreebleSurface,
  greebleRoles,
  guide,
  hot,
  max,
  min,
  paper,
  primary,
  resetStyles,
  round,
  setFillStyle,
  sin,
  useGreebleContext,
} from './paint';

/** Lays out a wall of W × H css px. The default is upstream's `greebleLayout`. */
export type GreebleLayoutFn = (W: number, H: number, config: GreebleConfig, reveal: GreebleReveal) => GreebleLayout;

/** The most backing pixels a wall allocates (two surfaces of this size: the plate cache and the screen). */
export const GREEBLE_PIXEL_BUDGET = 12000000;
const scanRadius = 0.12;

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  try {
    return canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D | null;
  } catch {
    return null;
  }
}

/**
 * One wall on one canvas. `resize(W, H)` sizes it, `frame(now, still)` draws it, `pointer` / `click` feed its
 * reactions. Nothing here schedules frames or listens to the page: the caller does, and stops when it is idle.
 */
export class GreebleWall {
  readonly canvas: HTMLCanvasElement;
  /** False when the page has no 2D canvas: nothing draws, nothing throws. */
  readonly ok: boolean;
  config: GreebleConfig = greebleConfigOf();
  panels: GreeblePanel[] = [];
  gutter = 0;
  W = 0;
  H = 0;
  #surface: GreebleSurface | null = null;
  #plate: HTMLCanvasElement;
  #plateCtx: CanvasRenderingContext2D | null;
  #layoutFn: GreebleLayoutFn;
  #maxDpr: number;
  #scaleSteps: number[];
  #staticKey = '';
  #paletteKey = '';
  #scanStart = 0;
  #pointer: { x: number; y: number } | null = null;
  #elapsed = 0;
  #previous = 0;
  #wasStill = false;
  #frameAverage = 16;
  #pressureMs = 0;
  #headroomMs = 0;
  #lastFrameAt = 0;
  #lastScaleAt = 0;

  constructor(canvas: HTMLCanvasElement, options: { layout?: GreebleLayoutFn; devicePixelRatio?: number } = {}) {
    this.canvas = canvas;
    this.#layoutFn = options.layout ?? greebleLayout;
    const dpr = options.devicePixelRatio ?? (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
    this.#maxDpr = Math.max(1, Math.min(2, dpr || 1));
    // Reduce backing resolution only after sustained pressure; never change CSS layout.
    this.#scaleSteps = [1, 1.25, 1.5, 2].filter((scale) => scale <= this.#maxDpr);
    if (!this.#scaleSteps.includes(this.#maxDpr)) this.#scaleSteps.push(this.#maxDpr);
    const main = context2d(canvas);
    this.#plate = (canvas.ownerDocument ?? document).createElement('canvas');
    this.#plateCtx = main ? context2d(this.#plate) : null;
    this.ok = !!(main && this.#plateCtx);
    if (main)
      this.#surface = {
        ctx: main,
        dpr: this.#maxDpr,
        config: this.config,
        roles: greebleRoles(this.config),
        rgbaCache: new Map(),
      };
  }

  /** The backing scale now (devicePixelRatio, 2 at most, lowered under pressure or for a huge wall). */
  get dpr(): number {
    return this.#surface?.dpr ?? 1;
  }

  /** Seconds of signal time the wall has run (frozen while still). */
  get elapsed(): number {
    return this.#elapsed;
  }

  /** True when W and H are set and positive. */
  get sized(): boolean {
    return Number.isFinite(this.W) && Number.isFinite(this.H) && this.W > 0 && this.H > 0;
  }

  /**
   * Draw with `config` from now on. A change of seed, density, large panels or spacing lays the wall out again; a
   * colour, glow or floating change redraws the plate; the rest applies on the next frame.
   */
  setConfig(config: GreebleConfig, reveal = false): void {
    const before = this.config;
    this.config = config;
    if (this.#surface) this.#surface.config = config;
    const relayout =
      before.seed !== config.seed ||
      before.greeblingDensity !== config.greeblingDensity ||
      before.heroPanels !== config.heroPanels ||
      before.panelSpacing !== config.panelSpacing;
    if (relayout && this.sized) this.regenerate(reveal);
  }

  /** Use another layout (the single-instrument element lays out one panel) and lay the wall out again. */
  setLayout(layout: GreebleLayoutFn): void {
    this.#layoutFn = layout;
    if (this.sized) this.regenerate(false);
  }

  /** Size the wall in css px. Returns true when the size changed (the canvas was cleared and laid out again). */
  resize(nextWidth: number, nextHeight: number, reveal = false): boolean {
    if (!nextWidth || !nextHeight || !Number.isFinite(nextWidth) || !Number.isFinite(nextHeight)) return false;
    if (this.W === nextWidth && this.H === nextHeight) return false;
    this.W = nextWidth;
    this.H = nextHeight;
    // Avoid allocating two 33 MP surfaces on a 4K high-DPI display.
    const budgetScale = Math.sqrt(GREEBLE_PIXEL_BUDGET / (this.W * this.H));
    const dpr = this.#scaleSteps.filter((scale) => scale <= budgetScale).pop() || 1;
    if (this.#surface) this.#surface.dpr = dpr;
    resetStyles();
    this.canvas.width = Math.max(1, Math.round(this.W * dpr));
    this.canvas.height = Math.max(1, Math.round(this.H * dpr));
    this.regenerate(reveal);
    return true;
  }

  /** Lay the panels out again from the config (and fade them in when `reveal`). */
  regenerate(reveal: boolean): void {
    this.#staticKey = '';
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const revealStart = now + 20;
    const duration = 350;
    if (reveal) this.#scanStart = max(this.#scanStart, revealStart + duration);
    const { panels, gutter } = this.#layoutFn(this.W, this.H, this.config, {
      revealStartAt: reveal ? revealStart : -500,
      revealStepMs: 6,
      revealDurationMs: 90,
      maxRevealTotalMs: duration,
    });
    this.panels = panels;
    this.gutter = gutter;
  }

  /** Pointer coordinates in layout px (or null when it left): feeds the hover focus and pauses the idle scan. */
  pointer(point: { x: number; y: number } | null): void {
    this.pauseScan();
    this.#pointer = point && this.sized ? point : null;
  }

  /** The idle scan waits four seconds after the last touch. */
  pauseScan(): void {
    this.#scanStart = (typeof performance !== 'undefined' ? performance.now() : 0) + 4000;
  }

  /**
   * A click at `point`: the panel under it runs a calibration line, its neighbours within 245 px echo it (not under
   * reduced motion). Returns the panel hit, or null.
   */
  click(point: { x: number; y: number }, reduced = false): GreeblePanel | null {
    if (this.config.interaction === 'Off') return null;
    const hit = this.panels.find((p) => contains(p, point));
    if (!hit) return null;
    const now = performance.now();
    hit.ping = now;
    if (reduced) return hit;
    for (const p of this.panels) {
      const distance = Math.hypot(p.face.cx - hit.face.cx, p.face.cy - hit.face.cy);
      if (p !== hit && distance < 245) {
        p.echo = now + distance * 1.5;
        p.amplitude = 1 - distance / 245;
      }
    }
    return hit;
  }

  /** After a pause (hidden tab, off screen): restart the frame clock so no jump is integrated. */
  resume(): void {
    this.#previous = 0;
    this.#lastFrameAt = 0;
    this.#pressureMs = this.#headroomMs = 0;
  }

  /** Forget the cached plate, so the next frame redraws it (a canvas that was cleared). */
  invalidate(): void {
    this.#staticKey = '';
  }

  #updateQuality(now: number): void {
    const surface = this.#surface!;
    const elapsed = this.#lastFrameAt ? now - this.#lastFrameAt : 16;
    this.#lastFrameAt = now;
    if (elapsed > 250) return;
    this.#frameAverage += (elapsed - this.#frameAverage) * 0.08;
    this.#pressureMs = this.#frameAverage > 18 ? this.#pressureMs + elapsed : 0;
    this.#headroomMs = this.#frameAverage < 12 ? this.#headroomMs + elapsed : 0;
    const steps = this.#scaleSteps;
    const index = steps.indexOf(surface.dpr);
    let nextScale = surface.dpr;
    if (this.#pressureMs > 1000 && index > 0) nextScale = steps[index - 1];
    else if (
      this.#headroomMs > 10000 &&
      index + 1 < steps.length &&
      this.W * this.H * steps[index + 1] ** 2 <= GREEBLE_PIXEL_BUDGET
    )
      nextScale = steps[index + 1];
    if (nextScale !== surface.dpr && now - this.#lastScaleAt > 1000) {
      surface.dpr = nextScale;
      this.canvas.width = Math.max(1, Math.round(this.W * nextScale));
      this.canvas.height = Math.max(1, Math.round(this.H * nextScale));
      resetStyles();
      this.#staticKey = '';
      this.#lastScaleAt = now;
      this.#pressureMs = this.#headroomMs = 0;
      this.#frameAverage = 16;
    }
  }

  #prepareStaticLayers(): boolean {
    const surface = this.#surface!;
    const config = this.config;
    const palette = [config.colorPreset, ...GREEBLE_COLOR_KEYS.map((k) => config[k])].join('|');
    const key = [this.W, this.H, surface.dpr, !!config.floatingDensity, config.glowIntensity, palette].join('|');
    if (this.#staticKey === key) return false;
    if (palette !== this.#paletteKey) {
      surface.rgbaCache.clear(); // Opacity now depends on the active palette and colour role.
      surface.roles = greebleRoles(config);
      this.#paletteKey = palette;
    }
    bindGreebleSurface(surface);
    const mainContext = ctx;
    const plate = this.#plateCtx!;
    this.#plate.width = this.canvas.width;
    this.#plate.height = this.canvas.height;
    useGreebleContext(plate);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    setFillStyle(config.bgColor);
    ctx.fillRect(0, 0, this.W, this.H);
    for (const p of this.panels) {
      if (p.w < 10 || p.h < 10) continue;
      drawPanelBorder(p.x, p.y, p.w, p.h);
      glass(p);
      if (p.hop && config.floatingDensity) {
        block(p.x - this.gutter, p.y + 14, this.gutter, 1, guide, 0.38);
        block(p.x - 1, p.y + 13, 2, 3, primary, 0.55);
      }
      if (p.header) telemetry(p, 0, true);
      if (GREEBLE_DIALS.has(p.draw)) dialTrim(p.face, 0, true);
      p.draw(p.face, 0, true);
    }
    // Composite the glow once, underneath the live signals.
    drawPanelGlow(this.panels);
    useGreebleContext(mainContext);
    this.#staticKey = key;
    return true;
  }

  #react(p: GreeblePanel, now: number, dt: number, strength: number, scanFront: number): void {
    const config = this.config;
    const pointer = this.#pointer;
    const { x, y, w, h, face } = p;
    const distance = (p.scanPosition - scanFront) / scanRadius;
    const scanning = distance > -1 && distance < 1;
    if (!scanning && !pointer && now - p.ping > 900 && now - p.echo > 480 && p.energy < 0.001 && face.focus < 0.001)
      return;
    const over = pointer && strength && contains(p, pointer);
    let target = scanning ? 0.52 * (1 - distance * distance) ** 2 : 0;
    if (pointer && strength) {
      const dx = max(x - pointer.x, 0, pointer.x - x - w);
      const dy = max(y - pointer.y, 0, pointer.y - y - h);
      target = max(target, strength * max(0, 1 - (dx * dx + dy * dy) / 30000) ** 2);
    }
    const age = (now - p.ping) / 900;
    const echo = (now - p.echo) / 480;
    const pulse = age < 1 ? strength * sin(age * Math.PI) : 0;
    if (echo > 0 && echo < 1) target += strength * sin(echo * Math.PI) * p.amplitude;
    const blend = 1 - Math.exp(-dt * (target > p.energy ? 10 : 4));
    p.energy += (target - p.energy) * blend;
    face.focus += ((over ? 1 : 0) - face.focus) * (1 - Math.exp(-dt * 10));
    const energy = p.energy + pulse * 0.55;
    // Integrate extra travel instead of scaling absolute time on hover.
    p.clock += dt * (p.energy * 1.05 * config.animationSpeed + pulse * 5);
    if (energy > 0.005 && w > 2 && h > 2)
      block(x + 1, y + 1, w - 2, h - 2, paper ? config.accentDim : config.glowColor, energy * (paper ? 0.23 : 0.13));
    const focus = max(face.focus * strength, pulse);
    if (focus > 0.005 && w >= 16 && h >= 16) {
      brackets(x + 1, y + 1, w - 2, h - 2, 10, paper ? hot : config.accentBright, focus * 1.2);
    }
  }

  #drawTrim(t: number): void {
    const config = this.config;
    const { W, H, gutter } = this;
    if (gutter >= 5) {
      const step = max(4, round(4 / config.greeblingDensity));
      if (W >= 20 && H >= 20) {
        const u = (W - 9) * (0.5 + 0.5 * sin(t * 0.00065));
        const v = (H - 9) * (0.5 + 0.5 * Math.cos(t * 0.00081));
        block(u, 1, 8, 1, config.accentBright, 0.82);
        block(W - 8 - u, H - 2, 8, 1, config.accentBright, 0.82);
        block(1, v, 1, 8, config.accentBright, 0.82);
        block(W - 2, H - 8 - v, 1, 8, config.accentBright, 0.82);
      }
      drawTicksH(0, 0, W - 1, step, t);
      drawTicksH(0, H - 4, W - 1, step, t + 100);
      drawTicksV(0, 0, H - 1, step, t + 200);
      drawTicksV(W - 4, 0, H - 1, step, t + 300);
    }
    if (gutter < 3 || !config.floatingDensity) return;
    const panels = this.panels;
    for (let i = 0; i < panels.length; i++) {
      const { x, y, w, h } = panels[i];
      if (x > gutter && i % 5 < config.floatingDensity && h >= 20) {
        const v = y + floor(h * 0.5);
        block(x - gutter, v, gutter, 1, guide, 0.38 + 0.24 * sin(t * 0.002 + i));
        const q = (t * 0.0007 + i * 0.37) % 1;
        block(x - gutter + (gutter - 2) * q, v - 1, 2, 3, config.accentBright, 0.26 + 0.64 * sin(q * Math.PI));
      }
      if (y === gutter || w < 24 || i % 7 >= config.floatingDensity * 2) continue;
      const v = y - floor(gutter / 2) - 1;
      const u = x + floor((w - 20) * (0.5 + 0.48 * sin(i * 23)));
      for (let j = 0; j < 5; j++)
        block(u + j * 4, v, 2, 1, j === 0 ? guide : config.accentBright, 0.29 + 0.26 * sin(t * 0.003 - j + i));
    }
  }

  /**
   * Draw one frame at `now` (performance.now() ms). `still` (reduced motion, paused) draws the current instant with no
   * travel and no reactions — and returns false without drawing when nothing changed since the last still frame.
   */
  frame(now: number, still = false): boolean {
    const surface = this.#surface;
    if (!surface || !this.ok || !this.sized) return false;
    const config = this.config;
    const t = now;
    const delta = this.#previous ? min(80, t - this.#previous) * 0.001 : 0;
    this.#previous = t;
    if (!still) this.#updateQuality(t);
    if (!this.#prepareStaticLayers() && still && this.#wasStill) return false;
    this.#wasStill = still;
    bindGreebleSurface(surface);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.#plate, 0, 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const speed = still ? 0 : config.animationSpeed;
    const strength = config.interaction === 'Off' ? 0 : config.interaction === 'Strong' ? 1.3 : 0.95;
    // Sweep diagonally for eight seconds with a quiet tail before repeating.
    const scanFront =
      config.idleScan && speed > 0 && t >= this.#scanStart ? ((t - this.#scanStart) % 10000) / 6400 - scanRadius : -1;
    this.#elapsed += delta * speed;
    const elapsed = this.#elapsed;
    const gutter = this.gutter;
    for (const p of this.panels) {
      const progress = still ? 1 : clamp((t - p.revealAt) / p.revealDuration, 0, 1);
      if (progress < 1) block(p.x, p.y, p.w, p.h, config.bgColor, (1 - progress) ** 3);
      if (!progress) continue;
      if (!still) this.#react(p, t, delta, strength, scanFront);
      const local = p.clock + elapsed * p.rate;
      const packet = ((elapsed + p.bus * 0.13) % (9 + (p.bus % 8))) - p.hop * 0.21;
      p.burst = speed ? max(0, strength ? 1 - (t - p.ping) / 320 : 0, 1 - abs(packet - 0.18) * 5) : 0;
      if (speed && p.hop && config.floatingDensity && packet >= 0 && packet < 0.2)
        block(p.x - gutter + (gutter - 2) * packet * 5, p.y + 13, 2, 3, config.accentBright);
      if (p.burst > 0 && p.w >= 28 && p.h >= 24) brackets(p.x + 2, p.y + 2, p.w - 4, p.h - 4, 6, guide, 0.76 * p.burst);
      if (p.header) telemetry(p, local, false);
      const refresh = local % (11 + (p.face.seed % 13));
      if (refresh < 0.42 && p.w >= 36 && p.h >= 30 && speed) {
        block(p.x + 3, p.y + 3 + ((p.h - 7) * refresh) / 0.42, p.w - 6, 1, guide, 0.22 * sin(refresh * 7.48));
      }
      if (GREEBLE_DIALS.has(p.draw)) dialTrim(p.face, local, false);
      p.draw(p.face, local, false);
      if (t - p.ping < 900 && strength && !still) drawCalibration(p, t);
    }
    this.#drawTrim(elapsed * 1000);
    return true;
  }
}

function contains(p: { x: number; y: number; w: number; h: number }, { x, y }: { x: number; y: number }): boolean {
  return x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h;
}
