// Ported from Greeble Systems (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/, assets/main.js).
// The 32 instrument faces, their telemetry channels, the dial side scales and the size table — kept as upstream
// wrote them; typed strictly and formatted for biome. Each face draws twice: once into the cached plate (`plate`
// true: scales, grids, the unlit parts) and every frame live on top (`plate` false), at `t` seconds of its own clock.

import {
  abs,
  block,
  brackets,
  clamp,
  config,
  cos,
  ctx,
  DPR,
  digits,
  drawKnobBase,
  floor,
  grid,
  guide,
  hot,
  ink,
  label,
  lettering,
  line,
  max,
  min,
  offscreen,
  paper,
  primary,
  rand,
  restoreContext,
  rgba,
  ring,
  round,
  scaleTicks,
  setFillStyle,
  setStrokeStyle,
  sin,
  snap,
  srand,
  TAU,
} from './paint';

/** The inset drawing area of a panel, and the caches its instrument keeps on it. */
export interface GreebleFace {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  r: number;
  seed: number;
  /** Pointer focus, 0 … 1 (eases in over the panel). */
  focus: number;
  value?: number;
  segments?: Path2D;
  peaks?: Float32Array;
  release?: Float64Array;
  drop?: number;
  lastTime?: number;
  rows?: HTMLCanvasElement;
  tile?: HTMLCanvasElement;
  shade?: CanvasGradient;
  cage?: number[][][];
  steps?: number[][];
}

/** An instrument: draws its plate (`plate` true) or its live pass at `t` seconds. */
export type GreebleDraw = (face: GreebleFace, t: number, plate: boolean) => void;

/** A panel of the wall: its box with the bezel, the instrument in it and the state of its reactions. */
export interface GreeblePanel {
  x: number;
  y: number;
  w: number;
  h: number;
  draw: GreebleDraw;
  face: GreebleFace;
  /** Telemetry header height: 0, 13 (a name and reading) or 30 (with a history chart). */
  header: number;
  /** Footer height: 0 or 17 (a step row or a window strip). */
  footer: number;
  clock: number;
  rate: number;
  energy: number;
  burst: number;
  ping: number;
  echo: number;
  amplitude: number;
  hop: number;
  bus: number;
  hero: boolean;
  scanPosition: number;
  revealAt: number;
  revealDuration: number;
  history?: Float32Array;
}

function glassImpl(p: { x: number; y: number; w: number; h: number }): void {
  const { x, y, w, h } = p;
  if (paper || w < 32 || h < 24) return;
  const sheen = ctx.createLinearGradient(x, y, x, y + h);
  sheen.addColorStop(0, rgba(guide, 0.085));
  sheen.addColorStop(0.18, rgba(guide, 0.012));
  sheen.addColorStop(0.68, rgba(config.bgColor, 0));
  sheen.addColorStop(1, rgba(config.bgColor, 0.62));
  setFillStyle(sheen);
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  setFillStyle(rgba(config.textColor, 0.048));
  ctx.beginPath();
  for (let j = 4; j < h - 3; j += 3) ctx.rect(x + 3, y + j, w - 6, 1);
  ctx.fill();
  block(x + 4, y + 2, w - 8, 1, config.accentBright, 0.09);
  if (w >= 62 && h >= 40) {
    for (let i = 0; i < 3; i++) block(x + w - 16 + i * 4, y + h - 3, 2, 1, guide, 0.36);
    block(x + 6, y + h - 3, min(18, w * 0.13), 1, primary, 0.38);
  }
}
/** The glass over a panel: a sheen, scan lines and a few marks along the bottom edge (not on paper). */
export const glass = glassImpl;

// A damped step between successive set points, with residual flutter.
export function needle(t: number): number {
  const i = floor(t / 1.8);
  const phase = t - i * 1.8;
  const next = 0.5 + 0.37 * sin(i * 2.37);
  const last = 0.5 + 0.37 * sin((i - 1) * 2.37);
  return next + (last - next) * Math.exp(-5 * phase) * (cos(7 * phase) + 0.71 * sin(7 * phase)) + 0.004 * sin(t * 31);
}

// Dial faces
function gauge(face: GreebleFace, t: number, plate: boolean): void {
  const { cx, cy, r } = face;
  const bottom = cy + r - 10;
  const start = 2.3;
  const range = TAU - 1.46;
  if (plate) {
    if (r >= 47) {
      for (let i = 0; i <= 4; i++) {
        const a = start + (range * i) / 4;
        lettering(cx + (r - 14) * cos(a) - 5, cy + (r - 14) * sin(a) + 3, String(i * 60), ink, 0.8);
      }
    }
    if (r >= 34) {
      scaleTicks(cx, cy, r * 0.41, 20, start, range);
      ring(cx, cy, r * 0.68, primary, 0.35, start, start + range * 0.21, 2);
    }
    if (r >= 26) digits(face, cx - 9, bottom, 888, config.accentBright, 0.14);
    scaleTicks(cx, cy, r, r > 32 ? 48 : 24, start, range);
    ring(cx, cy, r - 6, guide, 0.3, start, start + range);
    ring(cx, cy, r - 2, paper ? hot : primary, 0.75, start + range * 0.8, start + range, 2);
    return;
  }
  const value = needle(t);
  const a = start + value * range;
  ring(cx, cy, r * 0.5, primary, 0.65, start, a, 2);
  line(cx - 3 * cos(a), cy - 3 * sin(a), cx + (r - 3) * cos(a), cy + (r - 3) * sin(a), config.accentBright, 1);
  block(cx - 1, cy - 1, 3, 3, config.accentBright);
  if (r >= 26) digits(face, cx - 9, bottom, round(needle(floor(t * 6) / 6) * 240), config.accentBright, 0.9);
}
function radar({ cx, cy, r, seed }: GreebleFace, t: number, plate: boolean): void {
  const d = guide;
  const a = primary;
  const b = config.accentBright;
  if (plate) {
    for (let i = 1; i <= 3; i++) ring(cx, cy, (r * i) / 3, d, i === 3 ? 0.44 : 0.2);
    block(cx - r, cy, 2 * r, 1, d, 0.25);
    block(cx, cy - r, 1, 2 * r, d, 0.25);
    scaleTicks(cx, cy, r, r > 34 ? 48 : 24, 0, TAU);
    if (r >= 30)
      for (let i = 1; i < 8; i += 2) {
        const a = (i * TAU) / 8;
        line(cx, cy, cx + r * cos(a), cy + r * sin(a), d, 0.15);
      }
    return;
  }
  const sweep = t * 1.45;
  if (r > 0)
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, sweep - (i + 1) * 0.24, sweep - i * 0.24);
      setFillStyle(rgba(a, 0.26 - i * 0.06));
      ctx.fill();
    }
  line(cx, cy, cx + cos(sweep) * r, cy + sin(sweep) * r, b, 0.95);
  for (let i = 0; i < 6; i++) {
    const angle = seed + i * 2.4;
    const turn = floor((sweep - angle) / TAU);
    const distance = r * (0.5 + 0.29 * sin(i * 13 + seed + turn * 0.61));
    const x = cx + cos(angle) * distance;
    const y = cy + sin(angle) * distance;
    const age = (((sweep - angle) % TAU) + TAU) % TAU;
    block(x - 1, y - 1, 2, 2, b, 1 - age * 0.13);
    if (age < 0.86 && r >= 30) brackets(x - 5, y - 5, 10, 10, 3, hot, 0.93 - age);
    if (age < 1.5) ring(x, y, 2 + age * 1.5, b, 0.9 - age * 0.55);
  }
}
function horizon({ cx, cy, r }: GreebleFace, t: number, plate: boolean): void {
  const d = guide;
  const b = config.accentBright;
  if (plate) {
    scaleTicks(cx, cy, r, r >= 32 ? 32 : 16, Math.PI, Math.PI);
    if (r >= 26) scaleTicks(cx, cy, r, 12, 0, Math.PI);
    ring(cx, cy, r, d, 0.5);
    return;
  }
  const bank = 0.55 * sin(0.68 * t);
  const pitch = 0.22 * sin(t) * r;
  const radius = r - 5;
  if (radius > 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bank);
    const angle = Math.asin(pitch / radius);
    ctx.beginPath();
    ctx.arc(0, 0, radius, angle, Math.PI - angle);
    setFillStyle(rgba(d, 0.23));
    ctx.fill();
    const span = radius * cos(angle);
    line(-span, pitch, span, pitch, d, 0.9);
    for (let i = -2; i <= 2; i++) {
      if (!i) continue;
      const dx = radius * (i % 2 ? 0.2 : 0.34);
      const y = pitch + i * radius * 0.26;
      if (r >= 44 && abs(i) === 1) lettering(dx + 3, y + 2, i > 0 ? '-5' : '+5', ink, 0.8);
      line(-dx, y, dx, y, d, 0.6);
    }
    restoreContext();
  }
  block(cx - r * 0.75, cy, r * 0.52, 2, b);
  block(cx + r * 0.23, cy, r * 0.52, 2, b);
  block(cx - 1, cy - 1, 3, 3, b);
}
function orbit({ cx, cy, r, seed }: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    if (r > 26) scaleTicks(cx, cy, r, 32, 0, TAU);
    ring(cx, cy, 4, config.accentBright, 0.9, 0, TAU, 2);
    ring(cx, cy, r, guide, 0.2);
  }
  if (!(r > 0)) return;
  for (let i = 0; i < 3; i++) {
    const a = seed + (i * Math.PI) / 3;
    const u = r * 0.92;
    const v = r * (0.28 + i * 0.09);
    if (plate) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, u, v, a, 0, TAU);
      setStrokeStyle(rgba(guide, 0.48));
      ctx.stroke();
    } else {
      const phase = t * (0.75 + i * 0.37) + i * 2;
      if (r >= 26) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, u, v, a, phase - 0.65, phase);
        setStrokeStyle(rgba(primary, 0.65));
        ctx.stroke();
      }
      const x = cx + u * cos(phase) * cos(a) - v * sin(phase) * sin(a);
      const y = cy + u * cos(phase) * sin(a) + v * sin(phase) * cos(a);
      if (!i) {
        line(cx, cy, x, y, ink, 0.5);
        if (r >= 31) lettering(x + (x > cx ? -20 : 5), y + (y > cy ? -4 : 9), 'IX', ink, 1);
      }
      block(x - 1.5, y - 1.5, 3, 3, config.accentBright);
      ring(x, y, 3, primary, 0.58);
    }
  }
}
function rings({ cx, cy, r }: GreebleFace, t: number, plate: boolean): void {
  if (plate && r >= 23) scaleTicks(cx, cy, r * 0.31, 12, 0, TAU);
  if (!plate) block(cx - 1, cy - 1, 2, 2, config.accentBright, 0.6 + 0.38 * sin(t * 4));
  for (let i = 0; i < 3; i++) {
    const radius = r * (0.92 - i * 0.235);
    if (plate && r >= 28) scaleTicks(cx, cy, radius - r * 0.1, 32, 0, TAU);
    const start = -Math.PI / 2;
    const color = i === 1 ? guide : primary;
    const end = start + TAU * (0.53 + 0.4 * sin(t * (0.4 + i * 0.15) + i * 2));
    ring(cx, cy, radius, color, plate ? 0.14 : 0.8, start, plate ? start + TAU : end, max(2, r * 0.12));
    if (!plate) block(cx + radius * cos(end) - 1, cy + radius * sin(end) - 1, 2, 2, config.accentBright);
  }
}
function knobs({ x, y, w, h }: GreebleFace, t: number, plate: boolean): void {
  const nx = max(1, floor(w / 28));
  const ny = max(1, floor(h / 28));
  const radius = min(10, min(w / nx, h / ny) * 0.28);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const u = x + (w * (i + 0.5)) / nx;
      const v = y + (h * (j + 0.5)) / ny;
      if (plate) {
        if (radius > 0) drawKnobBase(u, v, radius);
        scaleTicks(u, v, radius + 3, 16, 2.3, 4.82);
        ring(u, v, radius - 2, primary, 0.48, -2.5, -0.64);
      } else {
        const a = -1.57 + 5 * (needle(t + i * 0.64 + j * 2) - 0.5);
        line(u, v, u + radius * cos(a), v + radius * sin(a), config.accentBright, 0.98);
        block(u - 1, v - 1, 2, 2, primary, 0.83);
      }
    }
}

// Traces and fields
export function wave(u: number, t: number, seed: number): number {
  const phase = TAU * u * (1.5 + (seed % 3)) - t * 2;
  return 0.29 * sin(phase) + 0.11 * sin(phase * 2.2 + t * 0.6) + 0.05 * cos(phase * 4);
}
const impulse = (a: number) => (0.07 + 0.36 * (0.5 + 0.5 * cos(a)) ** 12) * (0.73 * sin(a * 8) + 0.27 * sin(a * 13));
const band = (i: number, t: number) =>
  0.49 + 0.26 * sin(i * 0.38 + t * 1.4) + 0.13 * sin(i * 2 - t * 3) + 0.06 * cos(i * 3.3 + t);
const fader = (t: number, i: number) => 0.5 - 0.31 * sin(t + i * 0.8) - 0.18 * cos(t * 1.7 - i);
const valve = (t: number, j: number) => 0.5 + 0.32 * sin(t + j) + 0.13 * cos(t * 2.2 - j);
const meterLevel = (t: number, i: number) => 0.56 + 0.27 * sin(t * 2 + i * 0.8) + 0.14 * sin(t * 4 - i * 2);

function scope(p: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    grid(p);
    return;
  }
  const { x, y, w, h, cy, seed, focus } = p;
  const n = Math.ceil(w / 2);
  for (let j = 2; j >= 0; j--) {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const signal = wave(u, t - j * 0.13, seed);
      ctx.lineTo(x + u * w, cy + signal * h);
    }
    setStrokeStyle(rgba(j === 2 ? guide : config.accentBright, j ? 0.37 - 0.12 * j : 0.76 + focus * 0.24));
    ctx.stroke();
  }
  const gate = (t * 0.24) % 1;
  const cursor = x + w * gate;
  const v = cy + h * wave(gate, t, seed);
  block(cursor, y, 1, h, hot, 0.58);
  ring(cursor, v, 3, hot, 1);
}
function vector(p: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    grid(p);
    for (let i = 1; i <= 3; i++) ring(p.cx, p.cy, (p.r * i) / 3, ink, 0.19);
    return;
  }
  const { cx, cy, w, h, seed } = p;
  for (let j = 1; j >= 0; j--) {
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const a = (i * TAU) / 100;
      ctx.lineTo(
        cx + w * 0.45 * sin(a * (2 + (seed % 2)) + t * 0.6 - j * 0.25),
        cy + h * 0.46 * sin(a * (3 + (seed % 2))),
      );
    }
    setStrokeStyle(rgba(j ? guide : primary, j ? 0.44 : 0.94));
    ctx.stroke();
  }
}
function seismograph(p: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    grid(p, 10);
    if (p.h >= 38)
      for (const k of [0.22, 0.78]) {
        block(p.x, p.y + p.h * k, 6, 1, primary, 0.75);
        block(p.x + p.w - 6, p.y + p.h * k, 6, 1, primary, 0.75);
      }
    return;
  }
  const { x, w, h, cy } = p;
  const trace = new Path2D();
  const event = (((-t * 2) % TAU) + TAU) % TAU;
  for (let a = event; a < 10; a += TAU) {
    const u = x + (w * a) / 10;
    block(u, p.y, 1, h, hot, 0.37);
    block(u - 2, p.y, 4, 2, hot);
  }
  for (let i = 0; i <= w; i++) {
    const a = (i / w) * 10 + t * 2;
    trace.lineTo(x + i, cy + h * impulse(a));
  }
  if (h >= 38) {
    ctx.translate(2, 0);
    setStrokeStyle(rgba(primary, 0.24));
    ctx.stroke(trace);
    ctx.translate(-2, 0);
  }
  setStrokeStyle(rgba(config.accentBright, 0.85));
  ctx.stroke(trace);
}
function mesh({ x, y, w, h }: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    grid({ x, y, w, h }, 21);
    for (let i = 0; i <= 8; i++) {
      const u = x + (i * w) / 8;
      block(u, y, 1, i % 4 ? 2 : 4, guide, 0.38);
      block(u, y + h - 2, 1, 2, guide, 0.38);
    }
    return;
  }
  const rows = min(15, max(5, floor(h / 5)));
  const cols = 20;
  const ribs = new Path2D();
  for (let j = 0; j < rows; j++) {
    const z = j / (rows - 1);
    ctx.beginPath();
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const peak = Math.exp(-25 * (u - 0.5 - 0.21 * sin(t + z)) ** 2);
      const px = x + w * (0.5 + (u - 0.5) * (0.68 + 0.32 * z));
      const py = y + h * (0.38 + 0.6 * z - peak * (0.24 + 0.12 * cos(z * 6 - t)));
      ctx.lineTo(px, py);
      if (i % 4 === 2) ribs.rect(px, py, 1.5, 1.5);
    }
    setStrokeStyle(rgba(j === 0 ? guide : primary, 0.84 - 0.48 * z));
    ctx.stroke();
  }
  setFillStyle(rgba(ink, 0.72));
  ctx.fill(ribs);
}
// Keep peaks in signal time. A held crest releases at a constant rate.
function meterClock(p: GreebleFace, t: number, n: number): void {
  if (!p.peaks || p.peaks.length !== n) {
    p.peaks = new Float32Array(n);
    p.release = new Float64Array(n);
  }
  p.drop = (t - (p.lastTime ?? t)) * 0.34;
  p.lastTime = t;
}
function peak(p: GreebleFace, i: number, t: number, value: number): number {
  const peaks = p.peaks!;
  const release = p.release!;
  if (value >= peaks[i]) {
    release[i] = t + 0.24;
    peaks[i] = value;
  } else if (t > release[i]) peaks[i] = max(value, peaks[i] - (p.drop ?? 0));
  return peaks[i];
}
function spectrum(p: GreebleFace, t: number, plate: boolean): void {
  const { x, y, w, h } = p;
  const n = min(48, floor(w / 4));
  const step = w / n;
  if (plate) {
    for (let i = 0; i < n; i++) block(x + i * step, y, step - 1, h, primary, 0.07);
    for (let j = 0; j < h; j += 8) block(x, y + j, w, 1, guide, 0.17);
    return;
  }
  meterClock(p, t, n);
  ctx.beginPath();
  setFillStyle(rgba(primary, 0.46));
  for (let i = 0; i < n; i++) {
    const v = band(i, t);
    const top = snap(y + h * (1 - v));
    ctx.fillRect(snap(x + i * step), top, snap(x + (i + 1) * step) - snap(x + i * step) - 1, y + h - top);
    ctx.lineTo(x + (i + 0.5) * step, top);
    peak(p, i, t, v);
  }
  setStrokeStyle(rgba(ink, 0.94));
  ctx.stroke();
  setFillStyle(rgba(hot, 0.87));
  for (let i = 0; i < n; i++)
    ctx.fillRect(snap(x + i * step), snap(max(y, y + h * (1 - p.peaks![i]) - 2)), snap(step - 1), 1);
}
function matrix({ x, y, w, h }: GreebleFace, t: number, plate: boolean): void {
  t = floor(t * 8) / 8;
  const nx = min(28, floor(w / 4));
  const ny = min(18, floor(h / 4));
  if (!nx || !ny) return;
  if (plate && w >= 92) {
    for (let i = 0; i < nx; i += 4) block(x + (w * i) / nx, y - 2, 3, 1, config.accentBright, 0.56);
  }
  const dx = w / nx;
  const dy = h / ny;
  if (!plate) block(x + (floor(t * 8) % nx) * dx, y, dx - 1, h, hot, 0.22);
  ctx.beginPath();
  for (let i = 0; i < nx; i++) {
    const wave = sin(i * 0.49 - t * 1.7);
    for (let j = 0; j < ny; j++) {
      if (plate || wave + cos(j * 0.65 + t) + sin(0.37 * (i + j) + t) > 0.68)
        ctx.rect(snap(x + i * dx), snap(y + j * dy), floor(dx * 0.7), floor(dy * 0.7));
    }
  }
  setFillStyle(rgba(plate ? guide : primary, plate ? 0.17 : 0.81));
  ctx.fill();
}
function scan(p: GreebleFace, t: number, plate: boolean): void {
  const { x, y, w, h, seed } = p;
  const ny = floor(h / 5);
  const step = h / ny;
  if (plate) {
    // Cache the data separately so scrolling does not move the glass.
    const layer = offscreen(round(w * DPR), round(h * DPR));
    p.rows = layer?.canvas;
    if (!layer || !ny) return;
    const data = layer.ctx;
    data.scale(DPR, DPR);
    srand(seed);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < w - 3; ) {
        const span = min(w - i, 2 + floor(rand() * 10));
        data.fillStyle = rgba(i === 0 ? hot : ink, 0.1 + 0.57 * rand());
        data.fillRect(i, snap(j * step), span, snap(step - 2));
        i += span + 2 + floor(rand() * 4);
      }
    }
    return;
  }
  const rows = p.rows;
  if (!rows || !ny) return;
  const shift = snap((floor(t * 2) % ny) * step);
  const cut = round(shift * DPR);
  ctx.drawImage(rows, 0, cut, rows.width, rows.height - cut, x, y, w, h - shift);
  if (cut) ctx.drawImage(rows, 0, 0, rows.width, cut, x, y + h - shift, w, shift);
  const v = y + (floor(t * 3) % ny) * step;
  block(x, v, w, step, guide, 0.19);
  block(x, v, w, 1, guide, 0.92);
  block(x + w * (0.48 + 0.43 * sin(t * 0.73)), y, 1, h, config.accentBright, 0.5);
}

// Banks and linear scales
function sliders({ x, y, w, h }: GreebleFace, t: number, plate: boolean): void {
  const n = min(14, floor(w / 13));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const u = x + step * (i + 0.5);
    if (plate) {
      block(u, y, 1, h, guide, 0.38);
      for (let j = 0; j <= h; j += 4) block(u - 5, y + j, j % 16 ? 2 : 4, 1, guide, 0.4);
      block(u + 2, y + h * 0.25, 3, 1, config.accentBright, 0.55);
      block(u - 4, y + h * 0.5, 8, 1, ink, 0.46);
    } else {
      const v = y + h * 0.5 + (h - 6) * (0.5 - fader(t, i));
      block(u, v, 2, y + h - v, primary, 0.68);
      block(u - 4, v - 2, 9, 5, primary, 0.78);
      block(u - 3, v, 7, 1, ink);
      block(u + 3, y + 3 + (h - 6) * (1 - fader(t - 0.25, i)), 2, 1, hot);
    }
  }
}
function pressure({ x, y, w, h }: GreebleFace, t: number, plate: boolean): void {
  const n = min(9, floor(h / 8));
  const step = h / n;
  for (let j = 0; j < n; j++) {
    const v = y + step * (j + 0.5);
    const value = valve(t, j);
    if (plate) {
      block(x + w * 0.8, v - 2, w * 0.2, 4, guide, 0.18);
      block(x, v - 2, w, 4, primary, 0.12);
      for (let i = 0; i < 10; i++) block(x + (w * i) / 10, v - 3, 1, 6, guide, 0.32);
    } else {
      block(x, v - 1, w * value, 2, primary, 0.74);
      block(x + w * value, v - 3, 2, 6, ink);
      block(x + w * valve(t - 0.48, j), v - 2, 1, 4, hot, 0.94);
    }
  }
}
function vu(p: GreebleFace, t: number, plate: boolean): void {
  const { x, y, w, h } = p;
  const nx = min(10, floor(w / 11));
  const ny = min(30, floor(h / 5));
  if (!nx || !ny) return;
  const dx = w / nx;
  const dy = h / ny;
  if (plate) {
    for (let i = 0; i < nx; i++) block(x + i * dx, y + h * 0.2, dx - 2, 1, hot, 0.68);
  } else meterClock(p, t, nx);
  ctx.beginPath();
  for (let i = 0; i < nx; i++) {
    const level = meterLevel(t, i);
    if (!plate) peak(p, i, t, level);
    for (let j = 0; j < (plate ? ny : floor(level * ny)); j++)
      ctx.rect(snap(x + i * dx + 1), snap(y + h - (j + 1) * dy), floor(dx - 3), floor(dy - 1));
  }
  setFillStyle(rgba(primary, plate ? 0.14 : 0.69));
  ctx.fill();
  if (!plate)
    for (let i = 0; i < nx; i++) block(x + i * dx + 1, y + max(0, h * (1 - p.peaks![i]) - dy), dx - 3, 2, guide, 0.9);
}
function lamps({ x, w, cy, h, seed }: GreebleFace, t: number, plate: boolean): void {
  const n = min(22, floor(w / 8));
  const step = w / n;
  const r = min(5, step * 0.34, h * 0.28);
  if (plate && h >= 22) {
    block(x, cy - 9, w, 1, guide, 0.24);
    block(x, cy + 9, w, 1, guide, 0.24);
  }
  for (let i = 0; i < n; i++) {
    const u = x + (i + 0.5) * step;
    if (plate) {
      ring(u, cy, r, guide, 0.55);
      if (h >= 38 && i % 4 === 0) label(u - 3, cy - 11, (i / 4).toString(16));
    } else {
      const phase = floor(t * 5) * 0.72;
      const light =
        i === floor(t * 5) % n
          ? 1
          : seed % 2
            ? 0.5 + 0.5 * cos(i * 0.72 - phase)
            : 0.5 + 0.5 * sin(phase + (i % 2) * Math.PI + i * 0.21);
      block(u - r * 0.75, cy - r * 0.75, r * 1.5, r * 1.5, config.accentBright, 0.19 + 0.81 * light ** 2);
      if (h >= 30) block(u - 1, cy + 12, 2, 2, hot, 0.18 + 0.64 * light);
      if (i === floor(t * 5) % n) ring(u, cy, r, hot, 1);
    }
  }
}
function tuner({ x, y, w, h }: GreebleFace, t: number, plate: boolean): void {
  const n = max(10, floor(w / 20) * 5);
  if (plate) {
    for (let i = 0; i <= n; i++) {
      const u = x + (w * i) / n;
      block(u, y, 1, h * (i % 5 ? 0.28 : 0.54), guide, i % 5 ? 0.4 : 0.82);
      if (h >= 24 && i % 5 === 0 && i > 0 && i < n) label(u - 5, y + h - 1, String(round(40 + (60 * i) / n)));
    }
    block(x, y + h * 0.54, w, 1, primary, 0.52);
    if (h > 38) {
      for (let i = 0; i <= n; i++) block(x + (w * i) / n, y + h * 0.6, 1, i % 5 ? 2 : 5, primary, 0.72);
    }
  } else {
    const u = x + w * (0.05 + 0.9 * needle(t * 0.86));
    const length = h >= 24 ? h - 9 : h;
    block(u - 3, y, 7, length, primary, 0.19);
    block(u, y, 1, length, config.accentBright);
    block(u - 2, y, 5, 3, config.accentBright);
    if (h >= 38)
      for (let i = 1; i < 6; i++) {
        const v = y + h * 0.54;
        block(x + (i * w) / 6, v - 3 - 2 * sin(i * 7 + t), 2, 3 + 2 * sin(i * 7 + t), ink, 0.7);
      }
  }
}
function ladder({ x, y, w, h, cy }: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    for (let j = 0; j <= h; j += 4) {
      const len = w * (j % 16 ? 0.14 : 0.3);
      block(x, y + j, len, 1, guide, 0.58);
      block(x + w - len, y + j, len, 1, guide, 0.58);
    }
    block(x, cy, w, 1, primary, 0.38);
    if (w >= 124) for (let j = 16; j <= h - 5; j += 16) label(x + w * 0.3 + 1, y + j + 2, String(j / 16));
    for (let j = 4; j < h; j += 5) block(x + w / 2, y + j, 1, 2, guide, 0.32);
  } else {
    const v = cy + (h - 12) * 0.45 * sin(t * 0.68);
    block(x, v - 4, w, 9, primary, 0.23);
    block(x, v, w * 0.22, 1, config.accentBright);
    block(x + w * 0.78, v, w * 0.22, 1, config.accentBright);
    block(x + w / 2 - 9, v - 4, 18, 9, config.panelBg);
    block(x + w * 0.75, v - 3, 2, 7, hot);
    label(x + w / 2 - 6, v + 2, String(round(500 + (cy - v) * 2)).padStart(3, '0'), 1);
  }
}
function sequencer({ x, y, w, h, seed }: GreebleFace, t: number, plate: boolean): void {
  const nx = min(16, floor(w / 9));
  const ny = min(6, floor(h / 9));
  if (!nx || !ny) return;
  const dx = w / nx;
  const dy = h / ny;
  const pos = (t * 5) % nx;
  if (plate) for (let i = 0; i < nx; i++) block(x + i * dx, y - 3, i % 4 ? 2 : dx - 2, 1, guide, 0.64);
  if (!plate) {
    block(x + floor(pos) * dx, y, dx - 2, h - 2, hot, 0.28);
    block(x + pos * dx, y, 1, h - 2, ink, 0.9);
  }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const on = (i * (j + 1) + seed + j) % 7 < 2;
      if (plate) {
        block(x + i * dx, y + j * dy, dx - 2, dy - 2, on ? primary : guide, on ? 0.53 : 0.11);
        if (on && min(dx, dy) >= 12) block(x + i * dx + 2, y + j * dy + 2, dx - 6, 1, config.accentBright, 0.58);
      } else if (on && i === floor(pos))
        block(x + i * dx, y + j * dy, dx - 2, dy - 2, paper ? hot : config.accentBright, 1 - (pos - i) * 0.5);
    }
}
function network({ x, y, w, h, seed }: GreebleFace, t: number, plate: boolean): void {
  const n = min(10, floor(w / 14));
  if (plate) grid({ x, y, w, h }, 20);
  let u = x + 4;
  let v = y + h * 0.5;
  for (let i = 1; i <= n; i++) {
    const a = x + 4 + ((w - 8) * i) / n;
    const b = y + h * (0.5 + 0.36 * sin(i * 2.2 + seed));
    if (plate) {
      line(u, v, a, b, guide, 0.55);
      if (h >= 45 && i % 2 === 0) {
        line(u, v, u, y + h * 0.84, ink, 0.3);
        line(u, y + h * 0.84, a, y + h * 0.84, ink, 0.3);
        block(u - 1, y + h * 0.84 - 1, 3, 3, ink, 0.69);
      }
      ring(u, v, 3, primary, 0.92);
      if (h > 48 && i % 3 === 1) {
        ring(u, v, 5, primary, 0.46);
        block(u, v + 7, 1, max(1, y + h - v - 7), guide, 0.23);
      }
      if (i === n) ring(a, b, 3, primary, 0.92);
    } else {
      const k = (t * 0.75 + (i - 1) * 0.31) % 1;
      if (h >= 50 && k < 0.24) ring(u, v, 3 + 4 * k, config.accentBright, 0.8 - k * 3);
      block(u + (a - u) * k - 1, v + (b - v) * k - 1, 3, 3, config.accentBright, 0.92);
    }
    u = a;
    v = b;
  }
}

// Periodic textures carry data history without redrawing thousands of bins.
// The period is doubled so a scrolling viewport is one contiguous blit.
function raster(p: GreebleFace, cols: number, rows: number, paint: (c: CanvasRenderingContext2D) => void): void {
  const layer = offscreen(cols, rows * 2);
  p.tile = layer?.canvas;
  if (!layer) return;
  const brush = layer.ctx;
  paint(brush);
  brush.drawImage(layer.canvas, 0, 0, cols, rows, 0, rows, cols, rows);
}
function chirp(t: number): number {
  return 0.48 + 0.23 * sin((t * TAU) / 8) + 0.11 * cos((t * TAU) / 2);
}
function waterfall(p: GreebleFace, t: number, plate: boolean): void {
  const { x, y, w, h, seed } = p;
  if (plate) {
    srand(seed);
    raster(p, 96, 128, (c) => {
      for (let j = 0; j < 128; j++) {
        const f = chirp(-j / 16);
        const power = 0.54 + 0.46 * rand();
        for (let i = 0; i < 96; i++) {
          const u = i / 96;
          const strength =
            Math.exp(-420 * (u - f) ** 2) +
            0.5 * Math.exp(-160 * (u - f * 0.41) ** 2) +
            0.31 * Math.exp(-900 * (u - 0.82) ** 2);
          c.fillStyle = rgba(ink, power * (0.13 * rand() + strength * (0.48 + 0.56 * rand())));
          c.fillRect(i, j, 1, 1);
        }
      }
    });
    return;
  }
  const inset = h >= 55 ? h * 0.27 : 0;
  if (p.tile) ctx.drawImage(p.tile, 0, 128 - (floor(t * 16) % 128), 96, 128, x, y + inset, w, h - inset);
  const u = x + w * chirp(t);
  // The top row and the live spectrum share the same instantaneous ridge.
  if (h >= 55) {
    block(x, y, w, h * 0.27, config.panelBg, 0.89);
    ctx.beginPath();
    const f = chirp(t);
    for (let j = 0; j <= 64; j++) {
      const k = j / 64;
      const energy =
        Math.exp(-420 * (k - f) ** 2) +
        0.5 * Math.exp(-160 * (k - f * 0.41) ** 2) +
        0.31 * Math.exp(-900 * (k - 0.82) ** 2);
      ctx.lineTo(x + w * k, y + h * (0.225 - 0.16 * energy - 0.034 * cos(j * 7 + t * 17)));
    }
    setStrokeStyle(rgba(ink, 0.85));
    ctx.stroke();
  }
  block(u, y, 1, h, hot, 0.77);
  block(u - 2, y, 5, 3, hot);
  for (let i = 1; i < 6; i++) block(x + (w * i) / 6, y + h - 5, 1, 5, ink, 0.65);
}

// Advect a ribbon past alternating vortices. Adjacent contours share
// the displacement field. Local rotation winds each contour into a curl.
function vortex(p: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    grid(p, 26);
    return;
  }
  const { x, w, h, cy } = p;
  const n = min(112, round(w * 0.66));
  const lanes = h < 60 ? 7 : 13;
  const drift = t * 0.92 - 0.22 * cos(t * 2);
  const span = 0.32;
  ctx.lineWidth = 0.8;
  for (let j = 0; j < lanes; j++) {
    ctx.beginPath();
    const v = (j / (lanes - 1) - 0.5) * 0.76;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const phase = u / span - drift;
      const id = round(phase);
      const sign = id % 2 ? -1 : 1;
      const dx = phase - id;
      const dy = v - sign * 0.09;
      const gain = min(1, u * 4, (1 - u) * 4);
      const angle = sign * 5.1 * gain * Math.exp(-22 * (dx * dx + dy * dy));
      const a = cos(angle);
      const b = sin(angle);
      ctx.lineTo(
        x + w * clamp(u + span * (dx * (a - 1) - dy * b), 0, 1),
        cy + h * clamp(v + dy * (a - 1) + dx * b, -0.48, 0.48),
      );
    }
    setStrokeStyle(rgba(j === lanes >> 1 ? hot : ink, j % 2 ? 0.4 : 0.8));
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const k = i - floor(drift);
    const u = (drift + k) * span;
    if (u > 0.03 && u < 0.97) ring(x + w * u, cy + h * (k % 2 ? -0.09 : 0.09), 2, hot, 0.86);
  }
}

function armature(p: GreebleFace, t: number, plate: boolean): void {
  const { cx, cy, r, w, x, y, h } = p;
  if (plate) {
    brackets(x, y, w, h, 5, ink, 0.54);
    ring(cx, cy, r * 0.95, ink, 0.22);
    // Sample the surface once. Only its orientation changes on the live pass.
    const n = r > 40 ? 16 : 12;
    p.cage = [[], [], []];
    for (let k = 0; k < 3; k++) {
      const rows = k === 0 ? 6 : k === 1 ? n : 1;
      const cols = k === 1 ? 8 : n * 2;
      const points = p.cage[k];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = TAU * (k === 1 ? j / rows : i / cols);
          const v = TAU * (k === 1 ? i / cols : j / rows);
          const d = r * (0.62 + 0.2 * cos(v) + 0.08 * cos(3 * u));
          points.push([d * cos(u), d * sin(u), r * (0.2 * sin(v) + 0.19 * sin(3 * u)), i]);
        }
    }
    return;
  }
  if (!p.cage) return;
  const a = t * 0.64;
  const tilt = 0.47 + 0.36 * sin(t * 0.72);
  const c = cos(a);
  const s = sin(a);
  const ct = cos(tilt);
  const st = sin(tilt);
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (const [X, Y, Z, i] of p.cage[k]) {
      const px = cx + X * c - Y * s;
      const py = cy + (X * s + Y * c) * st + Z * ct;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    setStrokeStyle(rgba(k === 2 ? hot : ink, k === 2 ? 0.92 : k ? 0.31 : 0.49));
    ctx.stroke();
  }
}

// Orthographic relief. Cache a seamless cylindrical albedo map, then
// sample the visible hemisphere and project survey points with it.
function atlas(p: GreebleFace, t: number, plate: boolean): void {
  const { cx, cy, r, seed } = p;
  const radius = r * 0.91;
  if (plate) {
    srand(seed);
    raster(p, 128, 256, (c) => {
      for (let i = 0; i < 128; i++)
        for (let j = 0; j < 256; j++) {
          const a = (j * TAU) / 256;
          const tone = 0.34 + 0.09 * sin(4 * a + i * 0.14) + 0.09 * cos(7 * a + sin(i * 0.08) * 4) + 0.12 * rand();
          c.fillStyle = rgba(ink, tone);
          c.fillRect(i, j, 1, 1);
        }
      for (let i = 0; i < 230; i++) {
        const u = rand() * 128;
        const v = rand() * 256;
        const d = 1 + rand() ** 5 * 10;
        for (const j of [v, v - 256, v + 256]) {
          if (j < -12 || j > 268) continue;
          c.beginPath();
          c.arc(u, j, d, 0, TAU);
          c.fillStyle = rgba(config.panelBg, 0.58);
          c.fill();
          c.beginPath();
          c.arc(u, j, d, 2.4, 5.4);
          c.strokeStyle = rgba(ink, 0.58);
          c.stroke();
        }
      }
    });
    if (radius > 1) {
      p.shade = ctx.createRadialGradient(cx - radius * 0.32, cy - radius * 0.3, 1, cx, cy, radius);
      p.shade.addColorStop(0, rgba(config.panelBg, 0));
      p.shade.addColorStop(0.68, rgba(config.panelBg, 0.23));
      p.shade.addColorStop(1, rgba(config.panelBg, 0.91));
    }
    scaleTicks(cx, cy, r, 40, 0, TAU);
    return;
  }
  if (!(radius > 0)) return;
  const a = t * 0.22;
  ctx.save();
  ctx.translate(snap(cx), snap(cy));
  ctx.rotate(-Math.PI / 2);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.clip();
  const start = ((a / TAU) * 256 + 192) % 256;
  const slices = r > 45 ? 24 : 14;
  if (p.tile)
    for (let i = 0; i < slices; i++) {
      const v = snap(-cos((i * Math.PI) / slices) * radius);
      const end = snap(-cos(((i + 1) * Math.PI) / slices) * radius);
      if (end > v)
        ctx.drawImage(p.tile, 0, start + (i * 128) / slices, 128, 128 / slices, -radius, v, 2 * radius, end - v);
    }
  restoreContext();
  if (p.shade) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    setFillStyle(p.shade);
    ctx.fill();
  }
  ring(cx, cy, radius, ink, 0.55);
  for (let i = 0; i < 8; i++) {
    const phase = (i * TAU) / 8 - a;
    if (cos(phase) < 0) continue;
    const lat = 0.72 * sin(i * 2.4);
    const u = cx + radius * sin(phase) * cos(lat);
    const v = cy + radius * sin(lat);
    ring(u, v, i % 2 ? 2 : 3, i % 2 ? ink : hot, 0.98);
    if (r > 36 && i % 4 === 0) lettering(u + (u > cx ? -17 : 5), v + 2, `P${i}`, hot, 1);
  }
}

const opening = (t: number) => 0.61 + 0.19 * cos(t * 1.4);
function eye(p: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    grid(p, 22);
    return;
  }
  const { x, w, h, cy } = p;
  const aperture = opening(t);
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let j = 0; j < (k ? 2 : 9); j++) {
      const jitter = (k ? 0.06 : 0.33) * sin(j * 4.7 + t * 2);
      for (let i = 0; i <= 36; i++) {
        const u = i / 36;
        const f = TAU * u + jitter;
        const level = j % 6 < 4 ? cos(f) : 1;
        const signal = Math.tanh(level * (1 + aperture)) * (j % 2 ? 1 : -1) + 0.09 * sin(f * 3 + j + t);
        const v = cy + h * signal * aperture * 0.52;
        if (i) ctx.lineTo(x + w * u, v);
        else ctx.moveTo(x, v);
      }
    }
    setStrokeStyle(rgba(ink, k ? 0.78 : 0.29));
    ctx.stroke();
  }
  const d = h * 0.4 * aperture;
  block(p.cx, cy - d, 1, 2 * d, hot);
  for (const v of [cy - d, cy + d]) block(p.cx - 3, v, 7, 1, hot);
}

function relay({ x, y, w, h, seed }: GreebleFace, t: number, plate: boolean): void {
  const rows = min(7, floor(h / 11));
  if (!rows) return;
  const dy = h / rows;
  const dx = (w - 18) / 6;
  const step = floor(t * 5) % 12;
  for (let j = 0; j < rows; j++) {
    const v = y + dy * (j + 0.5);
    const live = (step + seed + j * 5) % 12 < 4;
    if (plate) {
      block(x, v, w - 10, 1, ink, 0.28);
      ring(x + w - 6, v, 3, ink, 0.67);
      if (j % 2 === 0) {
        const u = x + dx * 2;
        block(u, v, 1, 4, ink, 0.56);
        block(u, v + 4, 2 * dx, 1, ink, 0.56);
        block(u + 2 * dx, v, 1, 4, ink, 0.56);
      }
    } else if (live) {
      block(x, v, w - 10, 1, ink, 0.94);
      block(x + w - 8, v - 2, 4, 4, hot);
    }
    for (let i = 0; i < 6; i++) {
      const u = x + dx * (i + 0.5);
      if ((seed + i * 7 + j * 3) % 5 === 0) continue;
      if (plate) {
        block(u - 2, v - 3, 1, 7, ink, 0.76);
        block(u + 2, v - 3, 1, 7, ink, 0.76);
        if ((seed + j + i) % 3 === 0) line(u - 4, v + 3, u + 4, v - 3, ink, 0.7);
      } else if ((step + i * 3 + j) % 5 < 2) block(u - 1, v - 2, 3, 5, live ? hot : ink, 0.83);
    }
  }
  if (!plate) block(x + ((step + 0.5) * dx) / 2, y, 1, h, hot, 0.62);
}

function cellular(p: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    raster(p, 96, 128, (c) => {
      const cells = new Uint8Array(80);
      for (let j = 0; j < 128; j++) {
        if (j % 32 === 0) {
          cells.fill(0);
          cells[20 + (j % 64) / 2] = 1;
          cells[60 - (j % 64) / 2] = 1;
        }
        const prev = cells.slice();
        let total = 0;
        for (let i = 0; i < 80; i++) {
          if (cells[i]) {
            total++;
            c.fillStyle = rgba(ink, 0.4 + (0.47 * (j % 4)) / 3);
            c.fillRect(i, j, 1, 1);
          }
          const left = prev[(i + 79) % 80];
          const right = prev[(i + 1) % 80];
          cells[i] = j % 64 < 32 ? left ^ right : left ^ (prev[i] | right);
        }
        c.fillStyle = rgba(ink, 0.7);
        c.fillRect(82, j, round(total * 0.23), 1);
      }
    });
    return;
  }
  const { x, y, w, h } = p;
  if (p.tile) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(p.tile, 0, floor(t * 7) % 128, 96, 40, x, y, w, h);
    ctx.imageSmoothingEnabled = true;
  }
  block(x + (w * 81) / 96, y, 1, h, ink, 0.36);
  block(x, y + h * 0.72, w, 1, hot);
  block(x + ((floor(t * 3) % 20) * w) / 20, y, 1, h, hot, 0.69);
}

function sorting(p: GreebleFace, t: number, plate: boolean): void {
  const { x, y, w, h, seed } = p;
  if (plate) {
    srand(seed);
    const items = Array.from({ length: 32 }, (_, i) => i + 1);
    for (let i = 31; i > 0; i--) {
      const k = floor(rand() * (i + 1));
      [items[k], items[i]] = [items[i], items[k]];
    }
    p.steps = [];
    for (let i = 0; i < 32; i++) {
      const k = items.indexOf(i + 1);
      [items[k], items[i]] = [items[i], items[k]];
      p.steps.push(items.slice());
    }
    grid(p, 24);
    return;
  }
  if (!p.steps) return;
  const step = floor(t * 12) % 32;
  const dx = w / 32;
  for (let i = 0; i < 32; i++) {
    const a = (p.steps[step][i] / 32) * (h - 5);
    block(x + i * dx, y + h - a, dx * 0.66, a, i === step ? hot : ink, i < step ? 0.72 : 0.34);
    block(x + i * dx, y + h - a - 2, dx * 0.66, 1, ink, 0.94);
  }
  block(x + dx * step, y, dx, 2, hot);
}

function scatter({ cx, cy, r, seed }: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    scaleTicks(cx, cy, r, 48, 0, TAU);
    for (let j = 1; j <= 4; j++) ring(cx, cy, (r * j) / 4, ink, 0.22);
    for (let i = 0; i < 8; i++) line(cx, cy, cx + r * cos((i * TAU) / 8), cy + r * sin((i * TAU) / 8), ink, 0.2);
    return;
  }
  const a = t * 0.85;
  ctx.beginPath();
  for (let i = 0; i < 96; i++) {
    const b = a + 0.26 * sin(i * seed + t) - 0.007 * i + (i % 2) * Math.PI;
    const d = r * (0.46 + 0.26 * cos(i * 17 + t) + 0.14 * sin(i * 1.4));
    ctx.rect(cx + cos(b) * d, cy + sin(b) * d, 1.3, 1.3);
  }
  setFillStyle(rgba(ink, 0.74));
  ctx.fill();
  line(cx, cy, cx + r * cos(a), cy + r * sin(a), hot, 0.9);
  ring(cx + 0.68 * r * cos(a), cy + 0.68 * r * sin(a), 3, hot, 1);
}

const gate = (t: number) => 0.26 + 0.12 * sin(t * 0.74);
function echoes(p: GreebleFace, t: number, plate: boolean): void {
  if (plate) {
    grid(p, 22);
    return;
  }
  const { x, y, w, h, cy } = p;
  const n = min(112, floor(w / 2.3));
  const dx = w / n;
  const pos = gate(t);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const a = u * 6 + t * 2;
    const env = 0.13 + 0.33 * Math.exp(-2.8 * (a % 1)) * (0.72 + 0.28 * sin(a * 2));
    const d = h * env * (0.9 + 0.1 * cos(13 * a));
    block(x + i * dx, cy - d, dx * 0.68, 2 * d, ink, u < pos ? 0.93 : 0.41);
  }
  const u = x + w * pos;
  block(u, y, 1, h, hot);
  for (let i = 0; i < 4; i++) block(u - 3 + i, y + i, 7 - i * 2, 1, hot);
}

/** The filler for a panel no instrument fits: a stack of bars. */
function compact({ cx, cy, w, h }: GreebleFace, t: number, plate: boolean): void {
  if (w <= 0 || h <= 0) return;
  const n = max(1, floor(h / 6));
  for (let i = 0; i < n; i++) {
    const v = floor(cy) + (i - (n - 1) / 2) * 6;
    block(
      cx - w * 0.5,
      v,
      plate ? w : w * (0.5 + 0.43 * sin(t + i * 0.6)),
      min(2, h),
      plate ? guide : primary,
      plate ? 0.2 : 0.74,
    );
  }
}

/** Every instrument by name, in upstream's size-table order, with the filler last. */
export const GREEBLE_INSTRUMENTS = Object.freeze({
  gauge,
  radar,
  orbit,
  horizon,
  rings,
  knobs,
  scope,
  seismograph,
  vector,
  mesh,
  spectrum,
  matrix,
  scan,
  sliders,
  pressure,
  vu,
  lamps,
  tuner,
  ladder,
  sequencer,
  waterfall,
  vortex,
  armature,
  atlas,
  eye,
  relay,
  cellular,
  sorting,
  scatter,
  echoes,
  network,
  compact,
} satisfies Record<string, GreebleDraw>);

export type GreebleInstrumentKind = keyof typeof GREEBLE_INSTRUMENTS;

/** The instrument names, in display order. */
export const GREEBLE_INSTRUMENT_KINDS = Object.freeze(
  Object.keys(GREEBLE_INSTRUMENTS),
) as readonly GreebleInstrumentKind[];

/** The name of an instrument, or null for a draw function that is not one of them. */
export function greebleInstrumentKindOf(draw: GreebleDraw): GreebleInstrumentKind | null {
  for (const [k, v] of Object.entries(GREEBLE_INSTRUMENTS)) if (v === draw) return k as GreebleInstrumentKind;
  return null;
}

// Each channel supplies the same sample to its register and history strip.
// Values are sampled in signal time so an idle sweep also advances the chart.
export interface GreebleChannel {
  /** The reading's name on the telemetry header (`TORQUE`). */
  name: string;
  /** Its unit (`Nm`). */
  unit: string;
  /** The reading at `t` seconds of the panel's clock. */
  sample: (t: number, face: GreebleFace) => number;
}

export const GREEBLE_CHANNELS: ReadonlyMap<GreebleDraw, GreebleChannel> = new Map(
  (
    [
      [gauge, 'TORQUE Nm', (t) => needle(t) * 240],
      [radar, 'AZIMUTH °', (t) => (((t * 1.45) / TAU) % 1) * 360],
      [orbit, 'TRANSIT °', (t) => (((t * 0.75) / TAU) % 1) * 360],
      [horizon, 'ROLL °', (t) => 31.51 * sin(0.68 * t)],
      [rings, 'RESERVE %', (t) => 53 + 40 * sin(t * 0.4)],
      [knobs, 'TRIM dB', (t) => 24 * (needle(t) - 0.5)],
      [scope, 'CARRIER V', (t, p) => wave(0, t, p.seed) * 10],
      [vector, 'PHASE °', (t) => (((t * 0.6) / TAU) % 1) * 360],
      [seismograph, 'SHOCK mg', (t) => 100 * impulse(t * 2 + 10)],
      [mesh, 'RIDGE m', (t) => 240 + 120 * cos(t)],
      [spectrum, 'BAND I dB', (t) => 20 * Math.log10(band(0, t))],
      [matrix, 'PACKET bit', (t) => floor(t * 8) % 256],
      [scan, 'ARCHIVE ln', (t, p) => floor(t * 2) % max(1, floor(p.h / 5))],
      [sliders, 'FADER %', (t) => 100 * fader(t, 0)],
      [pressure, 'MANIFOLD kPa', (t) => 100 * valve(t, 0)],
      [vu, 'LEVEL dB', (t) => 20 * Math.log10(meterLevel(t, 0))],
      [lamps, 'RELAY ch', (t, p) => (floor(t * 5) % max(1, min(22, floor(p.w / 8)))) + 1],
      [tuner, 'DIAL MHz', (t) => 40 + 60 * (0.05 + 0.9 * needle(t * 0.86))],
      [ladder, 'ALTITUDE m', (t, p) => 500 - (p.h - 12) * 0.9 * sin(t * 0.68)],
      [sequencer, 'PULSE st', (t, p) => 1 + (floor(t * 5) % max(1, min(16, floor(p.w / 9))))],
      [network, 'ROUTE %', (t) => 100 * ((t * 0.75) % 1)],
      [waterfall, 'CHIRP kHz', (t) => 24 * chirp(t)],
      [vortex, 'SHEAR m/s', (t) => 12 + 4 * sin(t * 2)],
      [armature, 'SPINDLE °', (t) => (((t * 0.64) / TAU) % 1) * 360],
      [atlas, 'CALDERA °', (t) => (((t * 0.22) / TAU) % 1) * 360],
      [eye, 'APERTURE mV', (t) => 140 * opening(t)],
      [relay, 'CONTACT st', (t) => 1 + (floor(t * 5) % 12)],
      [cellular, 'COLONY gen', (t) => floor(t * 7) % 128],
      [sorting, 'RANK idx', (t) => 1 + (floor(t * 12) % 32)],
      [scatter, 'BEARING °', (t) => (((t * 0.85) / TAU) % 1) * 360],
      [echoes, 'REFLECT ms', (t) => 100 * gate(t)],
      [compact, 'BUS %', (t) => 50 + 43 * sin(t)],
    ] as [GreebleDraw, string, GreebleChannel['sample']][]
  ).map(([draw, title, sample]) => {
    const split = title.lastIndexOf(' ');
    return [draw, { name: title.slice(0, split), unit: title.slice(split + 1), sample }];
  }),
);

/** The telemetry header (a name, a unit, a reading, a history chart when tall) and footer (a step row or a window strip). */
export function telemetry(p: GreeblePanel, t: number, plate: boolean): void {
  const { x, y, w, h, seed } = p.face;
  const channel = GREEBLE_CHANNELS.get(p.draw);
  if (!channel) return;
  const { name, unit, sample } = channel;
  const top = y - p.header;
  const big = p.header >= 26;
  const stepped = unit === 'ln' || unit === 'gen' || unit === 'st' || unit === 'idx' || unit === 'ch' || unit === 'bit';
  const tick = stepped ? t : floor(t * 6) / 6;
  const value = sample(tick, p.face);
  const data = stepped ? String(value).padStart(2, '0') : value.toFixed(1);
  const active = floor(t * 0.65) % 6;
  const stats = w >= 205;
  const chart = stats ? 169 : 70;
  if (plate) {
    lettering(x, top + 7, name, ink, 0.84, big ? 9 : 8);
    if (big) {
      lettering(x + 47, top + 21, unit, ink, 0.7);
      if (stats) {
        for (let i = 0; i < 2; i++) {
          block(x + 65 + 49 * i, top, 1, 22, ink, 0.18);
          lettering(x + 71 + 49 * i, top + 7, i ? 'HIGH' : 'LOW', ink, 0.7);
        }
      }
      const count = floor((w - chart) / 5);
      for (let i = 0; i < count; i++) block(x + chart + i * 5, top + 20, 1, i % 4 ? 2 : 4, ink, 0.44);
      block(x, top + 25, w, 1, ink, 0.18);
      if (w >= 156) {
        if (w - chart >= 86) lettering(x + chart, top + 7, 'LAST 3s', ink, 0.63);
        lettering(x + w - 29, top + 7, `R-${String(seed % 1000).padStart(3, '0')}`, hot);
      }
    } else if (w >= 106) {
      lettering(x + w - 15, top + 7, unit, ink, 0.64);
      block(x, top + 9, w, 1, ink, 0.19);
    }
  } else if (big) {
    lettering(x, top + 22, data, ink, 1, 14);
    if (!p.history) p.history = new Float32Array(19);
    const history = p.history;
    let lo = value;
    let hi = value;
    for (let i = 0; i <= 18; i++) {
      const v = sample(tick - i / 6, p.face);
      history[i] = v;
      lo = min(lo, v);
      hi = max(hi, v);
    }
    if (stats) {
      lettering(x + 71, top + 21, lo.toFixed(1), ink, 0.8, 11);
      lettering(x + 120, top + 21, hi.toFixed(1), ink, 0.88, 11);
    }
    const range = max(0.01, hi - lo);
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      ctx.lineTo(x + w - 2 - ((w - chart - 3) * i) / 18, top + 19 - (9 * (history[i] - lo)) / range);
    }
    setStrokeStyle(rgba(ink, 0.62));
    ctx.stroke();
    block(x + w - 3, top + 18 - (9 * (value - lo)) / range, 3, 3, hot);
  } else {
    lettering(x + w - (w >= 106 ? 20 : 0) - data.length * 5, top + 7, data, ink, 1);
  }
  if (!p.footer) return;
  const bottom = y + h + 5;
  const dx = floor((w * 0.56) / 6);
  if (seed % 3 === 1) {
    const spacing = (w - 38) / 24;
    if (plate) {
      lettering(x, bottom + 8, 'WINDOW', ink, 0.78);
      for (let i = 0; i < 24; i++) block(x + 37 + spacing * i, bottom + 3, spacing - 1, 4, ink, 0.17);
    } else {
      const pos = floor(t * 4) % 24;
      for (let i = 0; i <= pos; i++)
        block(x + 37 + spacing * i, bottom + 3, spacing - 1, 4, i === pos ? hot : ink, 0.8);
    }
    return;
  }
  if (plate) {
    for (let i = 0; i < 6; i++) {
      block(x + i * dx, bottom, dx - 2, 10, ink, 0.11);
      lettering(x + (i + 0.5) * dx - 3, bottom + 8, String(i + 1), ink, 0.69);
    }
    lettering(x + 6 * dx + 6, bottom + 8, 'REF', ink, 0.68);
    block(x + 6 * dx + 25, bottom + 5, w - 6 * dx - 25, 1, ink, 0.34);
  } else {
    block(x + active * dx, bottom, dx - 2, 10, hot, 0.94);
    lettering(x + (active + 0.5) * dx - 3, bottom + 8, String(active + 1), config.panelBg, 1);
    const len = (w - 6 * dx - 26) * (0.5 + 0.46 * sin(t + seed));
    block(x + 6 * dx + 25, bottom + 5, len, 1, ink, 0.83);
    block(x + 6 * dx + 25 + len, bottom + 2, 1, 7, ink);
  }
}

// Side scales occupy only free space outside the dial.
export const GREEBLE_DIALS: ReadonlySet<GreebleDraw> = new Set<GreebleDraw>([
  radar,
  gauge,
  rings,
  horizon,
  orbit,
  armature,
  atlas,
  scatter,
]);
export function dialTrim({ x, y, cy, r, w, h }: GreebleFace, t: number, plate: boolean): void {
  const gap = w / 2 - r;
  if (gap < 10) return;
  for (let i = 0; i < 2; i++) {
    const u = i ? x + w : x;
    const dir = i ? -1 : 1;
    if (plate) {
      const count = max(4, floor(h / 6));
      for (let j = 0; j <= count; j++) {
        const len = j % 4 ? 2 : 5;
        block(u - (i ? len : 0), y + (h * j) / count, len, 1, guide, 0.45);
      }
      if (gap >= 27) {
        const col = i ? u - 21 : u + 8;
        label(col, y + 6, i ? 'MAX' : 'MIN');
        for (let j = 16; j < h - 9; j += 4) block(col, y + j, 11, 2, guide, 0.19);
        if (gap >= 38) for (let j = 0; j < h - 4; j += 5) block(u + dir * 29 - (i ? 3 : 0), y + j, 3, 1, primary, 0.46);
        block(col, y + 10, 12, 1, primary, 0.5);
        block(col, y + h - 3, 12, 2, primary, 0.42);
      }
    } else {
      const v = cy + sin(t * 0.83 + i * 2) * h * 0.35;
      block(u - (i ? 6 : 0), v, 6, 2, config.accentBright, 0.9);
      if (gap >= 27) {
        const col = i ? u - 21 : u + 8;
        setFillStyle(rgba(guide, 0.6));
        for (let j = 16; j < h - 9; j += 4) if (y + j > v) ctx.fillRect(col, y + j, 11, 2);
      }
    }
  }
}

/** The size an instrument needs in a wall: width and height with the bezel, and the aspect range (w / h). */
export interface GreebleInstrumentSize {
  draw: GreebleDraw;
  width: number;
  height: number;
  lo: number;
  hi: number;
}

// Width and height include the bezel. Restrict faces to suitable aspects.
export const GREEBLE_SIZES: readonly GreebleInstrumentSize[] = Object.freeze(
  (
    [
      [gauge, 48, 46, 0.72, 1.68],
      [radar, 48, 48, 0.75, 1.65],
      [orbit, 54, 50, 0.74, 1.6],
      [horizon, 52, 50, 0.75, 1.6],
      [rings, 42, 42, 0.72, 1.54],
      [knobs, 60, 36, 0.55, 3],
      [scope, 62, 38, 1.2, 5],
      [seismograph, 72, 34, 1.5, 6],
      [vector, 50, 46, 0.75, 1.84],
      [mesh, 68, 46, 1.1, 3],
      [spectrum, 52, 34, 1, 4],
      [matrix, 40, 32, 0.5, 3],
      [scan, 52, 36, 0.75, 3],
      [sliders, 52, 42, 0.65, 2.5],
      [pressure, 60, 32, 1.5, 6],
      [vu, 36, 42, 0.4, 1.75],
      [lamps, 48, 18, 2.75, 12],
      [tuner, 64, 30, 1.8, 7],
      [ladder, 42, 54, 0.32, 0.87],
      [sequencer, 66, 38, 1.2, 3],
      [waterfall, 94, 62, 1.1, 3.6],
      [vortex, 114, 66, 1.26, 3.4],
      [armature, 82, 80, 0.72, 1.68],
      [atlas, 88, 86, 0.72, 1.7],
      [eye, 86, 52, 1.1, 3],
      [relay, 106, 66, 1.25, 3],
      [cellular, 88, 58, 0.8, 2.6],
      [sorting, 99, 56, 1.12, 3],
      [scatter, 68, 66, 0.68, 1.6],
      [echoes, 91, 44, 1.5, 4.5],
      [network, 78, 44, 1.25, 3],
    ] as [GreebleDraw, number, number, number, number][]
  ).map(([draw, width, height, lo, hi]) => Object.freeze({ draw, width, height, lo, hi })),
);

/** The calibration line a click sends across a face (kept visible over dense dot and bar instruments). */
export function drawCalibration({ face, ping }: { face: GreebleFace; ping: number }, now: number): void {
  if (face.w <= 0 || face.h <= 0) return;
  const phase = ((now - ping) * Math.PI) / 900;
  const u = face.x + (face.w - 1) * (0.5 - 0.5 * cos(phase));
  const trail = min(3, u - face.x);
  block(u - trail, face.y, trail, face.h, primary, sin(phase) * 0.21);
  block(u, face.y, 1, face.h, paper ? hot : config.accentBright, sin(phase) * 0.9);
}
