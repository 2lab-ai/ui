import type { ComponentDoc } from '../../docs/types';
import { GREEBLE_THEME_NAMES } from './engine/config';
import './greeble';
import type { GreebleData, UiGreeble } from './greeble';

function wall(attrs: Record<string, string> = {}, data?: GreebleData, height = ''): UiGreeble {
  const el = document.createElement('ui-greeble');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (data) el.data = data;
  el.style.height = height;
  return el;
}

/** The preview stage has a min-height, not a height: the wall gets its own. */
function fill(el: HTMLElement, height: number): HTMLElement {
  el.style.height = `${height}px`;
  el.style.width = '100%';
  return el;
}

/** The eight themes side by side, each a small wall with its name under it. */
function themes(): HTMLElement {
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;padding:4px 0';
  GREEBLE_THEME_NAMES.forEach((name, i) => {
    const f = document.createElement('figure');
    f.style.cssText = 'margin:0;display:flex;flex-direction:column;gap:6px;min-width:0';
    const el = wall({ theme: name, seed: String(101 + i * 37), density: '1.2' }, undefined, '150px');
    el.style.minHeight = '0';
    el.style.borderRadius = '10px';
    const cap = document.createElement('figcaption');
    cap.style.cssText = 'font-size:12px;color:var(--ui-text-tertiary)';
    cap.textContent = name;
    f.append(el, cap);
    grid.append(f);
  });
  return grid;
}

/** A hero section: the wall behind the page's own heading and button. */
function hero(): HTMLElement {
  const el = wall({ theme: 'auto', glow: '0.25', speed: '0.35' });
  el.style.borderRadius = '12px';
  const inner = document.createElement('div');
  inner.style.cssText =
    'height:100%;display:grid;place-items:center;padding:24px;box-sizing:border-box;pointer-events:none';
  const card = document.createElement('div');
  card.style.cssText =
    'pointer-events:auto;max-width:340px;padding:20px 22px;border-radius:14px;background:var(--ui-ib-card);box-shadow:0 0 0 1px var(--ui-ib-card-border),var(--ui-ib-shadow-raised);color:var(--ui-ib-text);font-size:13.5px;line-height:1.5';
  card.innerHTML =
    '<strong style="display:block;font-size:17px;margin-bottom:6px">Mission control</strong>Your own content sits above the wall. Hover the empty space around this card, or click a panel.';
  inner.append(card);
  el.append(inner);
  return fill(el, 360);
}

export const doc: ComponentDoc = {
  slug: 'greeble',
  name: 'Greeble',
  tag: 'ui-greeble',
  summary:
    'Is this the operations room? — a living wall of sci-fi instrument panels that fills its box and sits behind your content.',
  description:
    'A wall of panels laid out from a seed: rows of two or three tracks, columns per row, a few large feature panels, each panel given the instrument that fits its size and aspect and that its neighbours do not show — gauges, radar, an artificial horizon, orbits, reserve rings, knobs, an oscilloscope, a seismograph, a vectorscope, a mesh, a spectrum with held peaks, a packet matrix, a scrolling archive, faders, manifold pressures, VU bars, relay lamps, a tuner, an altitude ladder, a step sequencer, a waterfall, a vortex street, a spinning armature, a cratered globe, an aperture eye, a relay board, a cellular automaton, a sorting run, a scatter scope, echoes and a routed network (31 instruments and a filler, see `<ui-greeble-instrument>`). Large panels carry a telemetry header with a live reading and its last three seconds; the gutters carry floating detail. Hovering lights the panels near the pointer and speeds them up; a click runs a calibration line across a panel that its neighbours echo; while nobody touches it, a wave sweeps the wall every ten seconds. Eight themes (`Default` amber and cyan, `Phosphor`, `Whiteout`, `Neon Night`, `Sodium`, `Signal Red`, `Lamp Amber`, `Ink and Paper`), or `auto`: Whiteout on a dark page, Ink and Paper on a light one. One 2D canvas: the plate is drawn once into a cache and the live signals over it each frame, at devicePixelRatio 2 at most, never more than 12 MP, lowered after a second of dropped frames. No frame off screen, in a hidden tab or while paused; reduced motion is one still wall. Ported from Greeble Systems by Syntax Labs (MIT).',
  usedIn:
    'soma-work dashboard: the sign-in and account-switch pages — a dim `theme="auto"` wall behind the auth card (Whiteout on the dark theme, Ink and Paper on the light one).',
  reference: { name: 'Syntax Labs — Greeble Systems', url: 'https://labs.sntx.co/greeble-systems/' },
  group: 'Effects',
  props: [
    {
      name: 'theme',
      type: 'attribute / data.theme: "Default" | "Phosphor" | "Whiteout" | "Neon Night" | "Sodium" | "Signal Red" | "Lamp Amber" | "Ink and Paper" | "auto"',
      default: '"Default"',
      description:
        'The palette. Any case or a slug (`neon-night`); upstream’s older names (`Cryo`, `Synthwave`, `Meltdown` …) map to their successors. `auto` is ink only and follows the page (data-theme, data-design, the OS) live: Whiteout on dark, Ink and Paper on light with its red and orange marks inked grey (`GREEBLE_AUTO_LIGHT_INKS`).',
    },
    {
      name: 'data.colors',
      type: 'Partial<{ bgColor, panelBg, borderColor, accentColor, accentDim, accentBright, glowColor, textColor }>',
      description: 'Replace single colours of the theme (`#rrggbb`; anything else keeps the theme’s).',
    },
    {
      name: 'seed',
      type: 'attribute / data.seed: 1 … 9999',
      default: '123',
      description: 'Same seed and size, same wall.',
    },
    {
      name: 'density',
      type: 'attribute / data.density: 0.35 … 2.5',
      default: '0.75',
      description: 'Instrument size: 0.45 big, 0.75 balanced, 1.2 dense.',
    },
    {
      name: 'spacing',
      type: 'attribute / data.spacing: 2 … 14 (px)',
      default: '5',
      description: 'Gutter between panels: 2 tight, 5 regular, 12 airy. Gutters of 5 px or more get the edge trim.',
    },
    {
      name: 'hero',
      type: 'attribute / data.hero: 0 … 0.5',
      default: '0.16',
      description: 'Share of large feature panels: 0 none, 0.16 some, 0.48 lots.',
    },
    {
      name: 'floating',
      type: 'attribute / data.floating: 0 … 2',
      default: '1',
      description: 'Floating detail in the gutters (0 none).',
    },
    {
      name: 'glow',
      type: 'attribute / data.glow: 0 … 3',
      default: '2',
      description: 'Glow on the panel edges: 0.25 soft, 2 bright, 3 overdrive. None on Ink and Paper.',
    },
    {
      name: 'speed',
      type: 'attribute / data.speed: 0 … 3',
      default: '1',
      description: 'Animation speed: 0.35 calm, 1 normal, 2.5 hyper; 0 holds the signals still.',
    },
    {
      name: 'interaction',
      type: 'attribute / data.interaction: "off" | "subtle" | "strong"',
      default: '"subtle"',
      description: 'How hover and clicks light the panels.',
    },
    {
      name: 'idle-scan',
      type: 'attribute / data.idleScan: boolean',
      default: 'true',
      description:
        'The diagonal wave that sweeps the wall every ten seconds, four seconds after the last touch. `idle-scan="false"` turns it off.',
    },
    {
      name: 'data.config',
      type: 'object',
      description:
        'A config exported from the Greeble Systems page (“Copy Config JSON”, or `__GREEBLES_CONFIG__`), laid under the fields above with upstream’s import rules. A `theme` given as well replaces its colours.',
    },
    {
      name: 'motion',
      type: 'attribute / data.motion: "system" | "reduce" | "full"',
      default: '"system"',
      description: 'system follows prefers-reduced-motion; reduce is always the still wall; full always moves.',
    },
    { name: 'paused', type: 'boolean attribute / data.paused', description: 'Hold the current frame.' },
    {
      name: 'label',
      type: 'attribute / data.label: string',
      description: 'An accessible name: the wall becomes an image with this label. Without it the wall is decorative.',
    },
    {
      name: 'config (read-only) · shuffle({ theme? }) · wall · running',
      type: 'GreebleConfig · () => number · GreebleWall | null · boolean',
      description:
        'The resolved config (upstream’s export shape); a new seed (and a random theme) like the page’s Shuffle; the engine; whether a frame is scheduled.',
    },
  ],
  events: [],
  keyboard: [],
  a11y: [
    'Decorative by default: the wall is aria-hidden and takes no focus; the slotted content keeps its own roles, focus and events.',
    'With `label`, the wall is `role="img"` with that name.',
    'The content layer lets the pointer through only where the page put nothing; a click on the page’s own elements never runs a calibration.',
    'Reduced motion (or `motion="reduce"`): one still frame — no travel, no reveal, no reactions.',
    'No frames while off screen, in a hidden tab or paused.',
  ],
  usage: `<ui-greeble theme="auto" glow="0.25" speed="0.35" style="height: 100dvh">
  <main>…your content above the wall…</main>
</ui-greeble>

<script type="module">
  import '@2lab.ai/ui/greeble';
  const wall = document.querySelector('ui-greeble');
  wall.data = { theme: 'Neon Night', density: 1.2, hero: 0.48 };
  wall.shuffle({ theme: true });       // a new layout in a random theme
  console.log(wall.config);            // upstream's config shape
</script>`,
  demos: [
    {
      id: 'wall',
      title: 'The wall',
      description:
        'Upstream’s default wall: amber and cyan, balanced instruments, some large panels. Hover it, click a panel.',
      height: 460,
      frame: false,
      create: () => fill(wall({ seed: '123' }), 400),
    },
    {
      id: 'themes',
      title: 'Eight themes',
      description: 'The same engine in each palette, dense.',
      height: 720,
      frame: false,
      create: themes,
    },
    {
      id: 'behind',
      title: 'Behind your content',
      description:
        '`theme="auto"`, soft glow, calm speed: Whiteout on the dark theme, Ink and Paper on the light one — the sign-in page’s wall.',
      height: 420,
      frame: false,
      create: hero,
    },
    {
      id: 'look',
      title: 'Big instruments, lots of feature panels, airy',
      description: '`density="0.45" hero="0.48" spacing="12"` in Neon Night.',
      height: 460,
      frame: false,
      create: () =>
        fill(wall({ theme: 'neon-night', density: '0.45', hero: '0.48', spacing: '12', seed: '2024' }), 400),
    },
    {
      id: 'still',
      title: 'Still',
      description: '`motion="reduce"`: what a reader who asked for less motion sees — one frame, no reactions.',
      height: 320,
      frame: false,
      create: () => fill(wall({ theme: 'Lamp Amber', motion: 'reduce', seed: '77' }), 260),
    },
  ],
};
