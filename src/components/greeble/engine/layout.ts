// Ported from Greeble Systems (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/, assets/main.js).
// The panel layout: kept as upstream wrote it (same seeded draws in the same order, so a seed gives upstream's wall);
// typed strictly and formatted for biome. Pure: no canvas, no DOM.

import type { GreebleConfig } from './config';
import {
  GREEBLE_DIALS,
  GREEBLE_INSTRUMENTS,
  GREEBLE_SIZES,
  type GreebleDraw,
  type GreebleFace,
  type GreeblePanel,
} from './instruments';
import { clamp, floor, max, min, rand, round, srand } from './paint';

const compactDraw: GreebleDraw = GREEBLE_INSTRUMENTS.compact;

export interface GreebleReveal {
  /** When the first panel starts to fade in (performance.now() ms); -500 shows the wall at once. */
  revealStartAt: number;
  revealDurationMs: number;
  revealStepMs: number;
  maxRevealTotalMs: number;
}

export interface GreebleLayout {
  panels: GreeblePanel[];
  /** The gutter between panels, px. */
  gutter: number;
}

/** A panel at x, y (w × h with the bezel) holding `draw`: its face inset by the padding, header and footer. */
export function greebleMakePanel(
  x: number,
  y: number,
  w: number,
  h: number,
  draw: GreebleDraw,
  seed: number,
): GreeblePanel {
  const pad = min(9, floor(min(w, h) / 3), max(5, floor(min(w, h) * 0.085)));
  const header = w >= 128 && h >= 112 ? 30 : w >= 86 && h >= 56 && (!GREEBLE_DIALS.has(draw) || h >= 72) ? 13 : 0;
  const footer = w >= 152 && h >= 124 ? 17 : 0;
  const face: GreebleFace = {
    x: x + pad,
    y: y + pad + header,
    w: w - pad * 2,
    h: h - pad * 2 - header - footer,
    cx: x + w / 2,
    cy: y + (h + header - footer) / 2,
    r: min(w, h - header - footer) / 2 - pad,
    seed,
    focus: 0,
  };
  return {
    x,
    y,
    w,
    h,
    draw,
    face,
    header,
    footer,
    clock: (seed % 317) + (seed % 97) / 97,
    rate: 0.84 + (seed % 37) * 0.009,
    energy: 0,
    burst: 0,
    ping: Number.NEGATIVE_INFINITY,
    echo: Number.NEGATIVE_INFINITY,
    amplitude: 0,
    hop: 0,
    bus: seed,
    hero: false,
    scanPosition: 0,
    revealAt: -500,
    revealDuration: 90,
  };
}

/**
 * Fill W × H with panels: rows of 2–3 tracks, columns per row, hero and tall and wide panels, each given the
 * instrument that fits its size and aspect, has not been seen for longest and is not one of its neighbours'.
 */
export function greebleLayout(
  W: number,
  H: number,
  config: GreebleConfig,
  revealOptions: GreebleReveal,
): GreebleLayout {
  const panels: GreeblePanel[] = [];
  const revealOrder: number[] = [];
  const { revealStartAt, revealDurationMs, revealStepMs, maxRevealTotalMs } = revealOptions;
  const density = clamp(config.greeblingDensity, 0.35, 2.5);
  const gutter = min(max(2, round(config.panelSpacing / density)), floor(W / 12), floor(H / 10));
  srand(clamp(round(config.seed), 1, 9999));
  // Distribute the entire integer extent, including interior gutters.
  function tracks(size: number, target: number, minimum: number): number[] {
    const span = size - gutter;
    const count = max(1, min(round(span / (target + gutter)), floor(span / (minimum + gutter))));
    const ends = [gutter];
    for (let i = 1; i < count; i++) {
      const slack = span / count - minimum - gutter;
      ends.push(gutter + round((i * span) / count + (rand() - 0.5) * slack * 0.92));
    }
    ends.push(size);
    return ends;
  }
  const recent = new Map<GreebleDraw, number>();
  const featured = new Set<GreebleDraw>();
  // Large walls spend their additional pixels on legibility and richer faces.
  const pitch = clamp(Math.sqrt((W * H) / 4900000), 1, 1.18) / density;
  const rows = tracks(H, 72 * pitch, 32);
  const occupants: GreeblePanel[][] = rows.map(() => []);
  for (let j = 0; j < rows.length - 1; ) {
    const depth = min(2 + floor(rand() * 2), rows.length - 1 - j);
    const cols = tracks(W, (94 + rand() * 20) * pitch, 46);
    const busy = new Array(cols.length).fill(0);
    for (let k = 0; k < depth; k++)
      for (let i = 0; i < cols.length - 1; i++) {
        if (busy[i] > k) continue;
        const hero = rand() < config.heroPanels && k + 1 < depth;
        const tall = hero || (k + 1 < depth && rand() < 0.12);
        const wide = i + 2 < cols.length && busy[i + 1] <= k && (hero || (rand() < 0.09 && !tall));
        const end = k + 1 + Number(tall);
        busy[i] = end;
        if (wide) busy[i + 1] = end;
        const x = cols[i];
        const y = rows[j + k];
        const w = cols[i + 1 + Number(wide)] - x - gutter;
        const h = rows[j + end] - y - gutter;
        // Rows can change column tracks. Include spanning panels on either
        // side, and corner contacts when either panel is a hero.
        const neighbours = new Set<GreebleDraw>();
        const row = j + k;
        for (let r = max(0, row - 1); r <= row; r++) {
          for (const other of occupants[r]) {
            const overlap = min(x + w, other.x + other.w) - max(x, other.x);
            if (overlap >= -gutter && (overlap > 0 || r === row || hero || other.hero)) {
              neighbours.add(other.draw);
            }
          }
        }
        // Give large panels first choice of a previously unseen complex plot.
        let draw: GreebleDraw | null = null;
        let bestAllowed = Number.NEGATIVE_INFINITY;
        for (const item of GREEBLE_SIZES) {
          if (w < item.width || h < item.height || w / h < item.lo || w / h > item.hi) continue;
          const age = panels.length - (recent.get(item.draw) ?? -31);
          const bonus = hero && !featured.has(item.draw) && item.width >= 82 ? 24 : 0;
          const score = min(age, 31) + rand() * 15 + bonus;
          if (score > bestAllowed && !neighbours.has(item.draw)) {
            draw = item.draw;
            bestAllowed = score;
          }
        }
        if (!draw) draw = compactDraw;
        recent.set(draw, panels.length);
        if (hero) featured.add(draw);
        revealOrder.push(panels.length);
        const panel = greebleMakePanel(x, y, w, h, draw, 1 + floor(rand() * 99999));
        // Short horizontal runs share a clock. No extra layout RNG draws.
        const prev = panels[panels.length - 1];
        if (
          prev &&
          prev.y === y &&
          prev.x + prev.w + gutter === x &&
          prev.h >= 30 &&
          h >= 30 &&
          gutter >= 3 &&
          prev.hop < 3
        ) {
          panel.hop = prev.hop + 1;
          panel.bus = prev.bus;
        } else {
          panel.hop = 0;
          panel.bus = panel.face.seed;
        }
        panel.hero = hero;
        panel.scanPosition = (x + w / 2 + y + h / 2) / (W + H);
        for (let r = row; r < j + end; r++) occupants[r].push(panel);
        panels.push(panel);
      }
    j += depth;
  }
  for (let i = revealOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const temp = revealOrder[i];
    revealOrder[i] = revealOrder[j];
    revealOrder[j] = temp;
  }

  const maxStaggerSpan = Math.max(0, maxRevealTotalMs - revealDurationMs);
  const effectiveRevealStepMs =
    revealOrder.length > 1 ? Math.min(revealStepMs, maxStaggerSpan / (revealOrder.length - 1)) : 0;

  revealOrder.forEach((panelIndex, orderIndex) => {
    panels[panelIndex].revealAt = revealStartAt + orderIndex * effectiveRevealStepMs;
    panels[panelIndex].revealDuration = revealDurationMs;
  });

  return { panels, gutter };
}
