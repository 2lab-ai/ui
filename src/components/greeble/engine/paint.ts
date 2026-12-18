// Ported from Greeble Systems (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/, assets/main.js).
// The drawing primitives kept as upstream wrote them; typed strictly and formatted for biome.
//
// Upstream draws one wall per page from module state (`ctx`, `DPR`, `config`, the four ink roles). Here every wall
// owns a `GreebleSurface` and binds it before it draws (`bindGreebleSurface`): drawing is synchronous, so the module
// state below is the bound wall's for the whole frame, and the instruments keep upstream's bodies line for line. The
// exports are live bindings — a reader always sees the bound wall's value.

import type { GreebleConfig } from './config';

/** One wall's drawing state: what upstream kept at module level. */
export interface GreebleSurface {
  ctx: CanvasRenderingContext2D;
  dpr: number;
  config: GreebleConfig;
  /** The four ink roles and the paper flag, from `greebleRoles(config)`. */
  roles: GreebleRoles;
  /** rgba() strings per colour, 129 alpha steps — cleared when the palette changes. */
  rgbaCache: Map<string, string[]>;
}

export interface GreebleRoles {
  /** Light theme: black ink on paper, red for the active marks. */
  paper: boolean;
  /** Signal colour. */
  primary: string;
  /** Scales, grids and guides. */
  guide: string;
  /** Lettering and traces. */
  ink: string;
  /** Live marks: cursors, peaks, the current step. */
  hot: string;
}

export let ctx: CanvasRenderingContext2D;
export let DPR = 1;
export let config: GreebleConfig;
export let paper = false;
export let ink = '';
export let hot = '';
export let primary = '';
export let guide = '';
let rgbaCache = new Map<string, string[]>();

export const TAU = Math.PI * 2;
export const { sin, cos, round, floor, min, max, abs } = Math;

/** Make `surface` the one the primitives draw on. */
export function bindGreebleSurface(surface: GreebleSurface): void {
  ctx = surface.ctx;
  DPR = surface.dpr;
  config = surface.config;
  ({ paper, ink, hot, primary, guide } = surface.roles);
  rgbaCache = surface.rgbaCache;
  resetStyles();
}

/** Draw on another context (the cached plate layer) until switched back. */
export function useGreebleContext(next: CanvasRenderingContext2D): void {
  ctx = next;
  resetStyles();
}

// Invalidate after restore and context switches so cached styles never leak.
let lastFillStyle: unknown = null;
let lastStrokeStyle: unknown = null;
export function resetStyles(): void {
  lastFillStyle = lastStrokeStyle = null;
}
export function restoreContext(): void {
  ctx.restore();
  resetStyles();
}
export function setFillStyle(value: string | CanvasGradient): void {
  if (lastFillStyle !== value) {
    ctx.fillStyle = value;
    lastFillStyle = value;
  }
}
export function setStrokeStyle(value: string | CanvasGradient): void {
  if (lastStrokeStyle !== value) {
    ctx.strokeStyle = value;
    lastStrokeStyle = value;
  }
}

// ── Helpers ─────────────────────────────────────────────
const rgbCache = new Map<string, number[]>();
const vividThemes = new Set(['Sodium', 'Signal Red', 'Lamp Amber']);

export function hexToRgb(hex: string): number[] {
  const hit = rgbCache.get(hex);
  if (hit) return hit;
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  const rgb = [r, g, b];
  rgbCache.set(hex, rgb);
  return rgb;
}

/**
 * The four ink roles a palette resolves to (upstream's prepareStaticLayers). Paper uses black for both signal and
 * scale, reserving red for active marks.
 */
export function greebleRoles(c: GreebleConfig): GreebleRoles {
  const isPaper = c.colorPreset === 'Ink and Paper';
  const p = isPaper ? c.textColor : c.accentColor;
  const g = isPaper ? c.textColor : c.accentDim;
  const i =
    isPaper || c.colorPreset === 'Signal Red' || c.colorPreset === 'Lamp Amber' || c.colorPreset === 'Phosphor'
      ? c.textColor
      : `#${hexToRgb(p)
          .map((v, k) =>
            round(90 + 0.4 * v + 0.24 * hexToRgb(c.accentBright)[k])
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')}`;
  return { paper: isPaper, primary: p, guide: g, ink: i, hot: isPaper ? c.accentColor : g };
}

export function rgba(hex: string, a: number): string {
  let colors = rgbaCache.get(hex);
  if (!colors) {
    colors = new Array(129);
    rgbaCache.set(hex, colors);
  }
  const alpha = Math.max(0, Math.min(128, Math.round(a * 128)));
  if (!colors[alpha]) {
    const rgb = hexToRgb(hex);
    // Lift dim segments and compress the top end so live peaks stay distinct.
    // Only adjust instrument inks, and only on a cache miss.
    let opacity = alpha / 128;
    if (
      vividThemes.has(config.colorPreset) &&
      (hex === config.accentColor || hex === config.accentDim || hex === config.accentBright)
    ) {
      opacity = Math.min(opacity * (1.3 + 1.05 * opacity), 0.79 + 0.21 * opacity);
    }
    if (paper && hex === ink) {
      // Keep screens pale, with solid ink for the strongest traces.
      opacity = opacity < 0.4 ? opacity * 0.82 : Math.min(1, 0.328 + (opacity - 0.4) * 1.68);
    }
    colors[alpha] = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${opacity})`;
  }
  return colors[alpha];
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

// Seeded pseudo-random for deterministic panel layout
let seed = 42;
export function srand(s: number): void {
  seed = s;
}
export function rand(): number {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

export const snap = (n: number): number => round(n * DPR) / DPR;

// Align both sides independently at fractional backing scales.
export function bezel(x: number, y: number, w: number, h: number): void {
  const left = snap(x);
  const top = snap(y);
  const stroke = round(DPR) / DPR;
  ctx.lineWidth = stroke;
  ctx.strokeRect(left + stroke / 2, top + stroke / 2, snap(x + w) - left - stroke, snap(y + h) - top - stroke);
  ctx.lineWidth = 1;
}

export function drawPanelBorder(x: number, y: number, w: number, h: number): void {
  setStrokeStyle(rgba(config.borderColor, paper ? 1 : 0.5));
  ctx.lineWidth = 1;
  bezel(x, y, w, h);
  setFillStyle(rgba(config.panelBg, 0.6));
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

  // Corner greeblings
  const cs = 4;
  const cc = rgba(config.textColor, 0.47);
  setFillStyle(cc);
  // TL
  ctx.fillRect(x, y, cs, 1);
  ctx.fillRect(x, y, 1, cs);
  // TR
  ctx.fillRect(x + w - cs, y, cs, 1);
  ctx.fillRect(x + w - 1, y, 1, cs);
  // BL
  ctx.fillRect(x, y + h - 1, cs, 1);
  ctx.fillRect(x, y + h - cs, 1, cs);
  // BR
  ctx.fillRect(x + w - cs, y + h - 1, cs, 1);
  ctx.fillRect(x + w - 1, y + h - cs, 1, cs);
}

export function drawPanelGlow(panels: readonly { x: number; y: number; w: number; h: number }[]): void {
  if (paper || config.glowIntensity <= 0) return;

  const intensity = config.glowIntensity * (config.colorPreset === 'Default' ? 1 : 1.3);
  // Concentrate the extra light at the edges above Bright. Keep the
  // original radius and opacity for the default wall.
  const boost = Math.max(0, config.glowIntensity - 2);
  const blur = (8 + intensity * 12) / (1 + boost * 3);
  const alpha = Math.min(0.42, 0.04 + intensity * 0.06 + boost * 0.16);

  ctx.save();
  ctx.shadowColor = rgba(config.glowColor, 0.95);
  ctx.shadowBlur = blur;
  setStrokeStyle(rgba(config.glowColor, alpha));
  ctx.lineWidth = 1;

  for (const { x, y, w, h } of panels) {
    if (w >= 10 && h >= 10) bezel(x, y, w, h);
  }

  restoreContext();
}

export function drawTicksH(x: number, y: number, w: number, spacing: number, t: number): void {
  const count = Math.floor(w / spacing);
  for (let level = 0; level < 2; level++) {
    ctx.beginPath();
    for (let i = 0; i <= count; i++) {
      if (Number(Math.sin(t * 0.003 + i * 0.8) > 0.3) === level) ctx.rect(x + i * spacing, y, 1, i % 4 === 0 ? 4 : 2);
    }
    setFillStyle(rgba(guide, 0.4 * (level ? 1 : 0.3)));
    ctx.fill();
  }
}

export function drawTicksV(x: number, y: number, h: number, spacing: number, t: number): void {
  const count = Math.floor(h / spacing);
  for (let level = 0; level < 2; level++) {
    ctx.beginPath();
    for (let i = 0; i <= count; i++) {
      if (Number(Math.sin(t * 0.002 + i * 1.1) > 0.2) === level) ctx.rect(x, y + i * spacing, i % 4 === 0 ? 4 : 2, 1);
    }
    setFillStyle(rgba(guide, 0.4 * (level ? 1 : 0.4)));
    ctx.fill();
  }
}

export function drawKnobBase(kx: number, ky: number, kr: number): void {
  const plateW = kr * 3.2;
  const plateH = kr * 3.2;
  setStrokeStyle(rgba(config.borderColor, 0.28));
  ctx.lineWidth = 1;
  ctx.strokeRect(kx - plateW / 2, ky - plateH / 2, plateW, plateH);

  setStrokeStyle(rgba(guide, 0.18));
  ctx.beginPath();
  ctx.moveTo(kx - plateW / 2, ky);
  ctx.lineTo(kx + plateW / 2, ky);
  ctx.moveTo(kx, ky - plateH / 2);
  ctx.lineTo(kx, ky + plateH / 2);
  ctx.stroke();

  setStrokeStyle(rgba(guide, 0.42));
  ctx.beginPath();
  ctx.arc(kx, ky, kr + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(kx, ky, kr, 0, Math.PI * 2);
  ctx.stroke();

  for (let ti = 0; ti < 12; ti++) {
    const ta = (ti / 12) * Math.PI * 2;
    const tr = kr + (ti % 3 === 0 ? 4 : 2);
    setFillStyle(rgba(guide, ti % 3 === 0 ? 0.35 : 0.2));
    ctx.fillRect(kx + Math.cos(ta) * tr - 0.5, ky + Math.sin(ta) * tr - 0.5, 1, 1);
  }
}

// Instruments share an inset drawing area. The plate pass runs only when
// rebuilding the cache. The live pass uses seconds on a local signal clock.
export function block(x: number, y: number, w: number, h: number, color: string, alpha = 1): void {
  setFillStyle(rgba(color, alpha));
  const left = snap(x);
  const top = snap(y);
  ctx.fillRect(left, top, max(1 / DPR, snap(x + w) - left), max(1 / DPR, snap(y + h) - top));
}
export function line(x: number, y: number, u: number, v: number, color: string, alpha: number): void {
  setStrokeStyle(rgba(color, alpha));
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.stroke();
}
export function ring(
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
  start = 0,
  end = TAU,
  weight = 1,
): void {
  // A negative radius throws in canvas: an instrument drawn smaller than it was made for draws no ring instead.
  if (!(r > 0)) return;
  setStrokeStyle(rgba(color, alpha));
  ctx.lineWidth = weight;
  ctx.beginPath();
  ctx.arc(x, y, r, start, end);
  ctx.stroke();
  ctx.lineWidth = 1;
}
export function label(x: number, y: number, text: string, alpha = 0.85): void {
  setFillStyle(rgba(ink, paper ? 1 : alpha));
  ctx.font = '8px monospace';
  ctx.fillText(text, snap(x), snap(y));
}
export function brackets(
  x: number,
  y: number,
  w: number,
  h: number,
  length: number,
  color: string,
  alpha: number,
): void {
  setFillStyle(rgba(color, alpha));
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const dx = i & 1 ? -1 : 1;
    const dy = i & 2 ? -1 : 1;
    const u = snap(dx > 0 ? x : x + w);
    const v = snap(dy > 0 ? y : y + h);
    ctx.rect(u, v, length * dx, dy);
    ctx.rect(u, v, dx, length * dy);
  }
  ctx.fill();
}
export function grid({ x, y, w, h }: { x: number; y: number; w: number; h: number }, spacing = 13): void {
  if (h >= 36 && w >= 58) {
    for (let i = 3; i < w; i += 4) block(x + i, y + h / 2 - 1, 1, 3, guide, 0.32);
    for (let j = 3; j < h; j += 4) block(x + w / 2 - 1, y + j, 3, 1, guide, 0.32);
  }
  brackets(x, y, w, h, 4, guide, 0.48);
  const nx = max(2, round(w / spacing));
  const ny = max(2, round(h / spacing));
  ctx.beginPath();
  for (let i = 0; i <= nx; i++) ctx.rect(snap(x + (w * i) / nx), y, 1, h);
  for (let i = 0; i <= ny; i++) ctx.rect(x, snap(y + (h * i) / ny), w, 1);
  setFillStyle(rgba(guide, 0.09));
  ctx.fill();
}
export function scaleTicks(cx: number, cy: number, r: number, n: number, start: number, range: number): void {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = start + (range * i) / n;
    const d = r - (i % 4 ? 2 : 5);
    ctx.moveTo(cx + cos(a) * d, cy + sin(a) * d);
    ctx.lineTo(cx + cos(a) * r, cy + sin(a) * r);
  }
  setStrokeStyle(rgba(guide, 0.62));
  ctx.stroke();
}

// Seven-segment registers. Build the lit path only when a digit changes.
// The unlit electrodes live on the plate, including on the dial itself.
const electrodes = [
  [1, 0, 3, 1],
  [4, 1, 1, 3],
  [4, 5, 1, 3],
  [1, 8, 3, 1],
  [0, 5, 1, 3],
  [0, 1, 1, 3],
  [1, 4, 3, 1],
];
const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
export function digits(
  owner: { value?: number; segments?: Path2D },
  x: number,
  y: number,
  value: number,
  color: string,
  alpha: number,
): void {
  if (owner.value !== value || !owner.segments) {
    owner.value = value;
    const path = new Path2D();
    owner.segments = path;
    for (let i = 2; i >= 0; i--) {
      const mask = masks[value % 10];
      value = floor(value / 10);
      for (let j = 0; j < 7; j++)
        if (mask & (1 << j)) {
          const [u, v, w, h] = electrodes[j];
          path.rect(round(x) + 7 * i + u, round(y) + v, w, h);
        }
    }
  }
  setFillStyle(rgba(color, alpha));
  ctx.fill(owner.segments);
}

export function lettering(x: number, y: number, text: string, color = ink, alpha = 0.8, size = 8): void {
  setFillStyle(rgba(paper && color !== config.panelBg ? ink : color, paper ? 1 : alpha));
  ctx.font = `${size}px monospace`;
  ctx.fillText(text, snap(x), snap(y));
}

/** A cached bitmap: a canvas and its 2D context, or null where the page cannot make one. */
export function offscreen(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  let c: CanvasRenderingContext2D | null = null;
  try {
    c = canvas.getContext('2d');
  } catch {
    c = null;
  }
  return c ? { canvas, ctx: c } : null;
}
