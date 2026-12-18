import type { ComponentDoc } from '../../docs/types';
import { GREEBLE_THEME_NAMES } from '../greeble/engine/config';
import { GREEBLE_CHANNELS, GREEBLE_INSTRUMENT_KINDS, GREEBLE_INSTRUMENTS } from '../greeble/engine/instruments';
import './greeble-instrument';
import type { GreebleInstrumentData, UiGreebleInstrument } from './greeble-instrument';

function instrument(
  attrs: Record<string, string>,
  w: number,
  h: number,
  data?: GreebleInstrumentData,
): UiGreebleInstrument {
  const el = document.createElement('ui-greeble-instrument');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (data) el.data = data;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  return el;
}

function figure(el: HTMLElement, title: string, note = ''): HTMLElement {
  const f = document.createElement('figure');
  f.style.cssText = 'margin:0;display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0';
  const cap = document.createElement('figcaption');
  cap.style.cssText = 'font-size:12px;color:var(--ui-text-tertiary);line-height:1.35';
  const b = document.createElement('code');
  b.textContent = title;
  cap.append(b);
  if (note) cap.append(document.createTextNode(` · ${note}`));
  f.append(el, cap);
  return f;
}

function grid(min: number, ...kids: HTMLElement[]): HTMLElement {
  const box = document.createElement('div');
  box.style.cssText = `display:grid;grid-template-columns:repeat(auto-fill,minmax(${min}px,1fr));gap:16px;padding:4px 0`;
  box.append(...kids);
  return box;
}

/** Every instrument, at a size the wall would give it, with its telemetry name. */
function all(): HTMLElement {
  return grid(
    190,
    ...GREEBLE_INSTRUMENT_KINDS.map((kind, i) => {
      const ch = GREEBLE_CHANNELS.get(GREEBLE_INSTRUMENTS[kind]);
      return figure(
        instrument({ kind, seed: String(17 + i * 113), theme: 'Default' }, 190, 140),
        kind,
        ch ? `${ch.name} ${ch.unit}` : '',
      );
    }),
  );
}

function sizes(): HTMLElement {
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:flex-end;gap:18px;padding:4px 0';
  row.append(
    figure(instrument({ kind: 'radar', theme: 'auto' }, 28, 28), '28 × 28'),
    figure(
      instrument({ kind: 'radar', theme: 'auto', glow: '0.25', interaction: 'off', 'idle-scan': 'false' }, 56, 56),
      '56 × 56',
      'the dashboard’s empty node tile',
    ),
    figure(instrument({ kind: 'radar', theme: 'auto' }, 72, 72), '72 × 72'),
    figure(instrument({ kind: 'radar', theme: 'auto' }, 160, 160), '160 × 160'),
    figure(instrument({ kind: 'radar', theme: 'auto' }, 300, 240), '300 × 240', 'telemetry header and footer'),
  );
  return row;
}

function themes(): HTMLElement {
  return grid(
    170,
    ...GREEBLE_THEME_NAMES.map((theme, i) =>
      figure(instrument({ kind: i % 2 ? 'spectrum' : 'gauge', theme, seed: '9' }, 170, 120), theme),
    ),
  );
}

/** A status line with a 28 px radar: the dashboard's “no node connected yet” mark. */
function mark(): HTMLElement {
  const row = document.createElement('div');
  row.style.cssText =
    'display:inline-flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:var(--ui-ib-card);box-shadow:0 0 0 1px var(--ui-ib-card-border);font-size:13px;color:var(--ui-ib-text-2)';
  const radar = instrument(
    { kind: 'radar', theme: 'auto', glow: '0', interaction: 'off', 'idle-scan': 'false' },
    28,
    28,
  );
  const text = document.createElement('span');
  text.textContent = '연결된 노드 없음';
  row.append(radar, text);
  return row;
}

export const doc: ComponentDoc = {
  slug: 'greeble-instrument',
  name: 'Greeble Instrument',
  tag: 'ui-greeble-instrument',
  summary:
    'One instrument from the Greeble wall, on its own — a radar, a gauge, a scope, a spectrum … — in a box of any size.',
  description:
    'Each of the wall’s 32 instrument faces as an element: `gauge`, `radar`, `orbit`, `horizon`, `rings`, `knobs`, `scope`, `seismograph`, `vector`, `mesh`, `spectrum`, `matrix`, `scan`, `sliders`, `pressure`, `vu`, `lamps`, `tuner`, `ladder`, `sequencer`, `waterfall`, `vortex`, `armature`, `atlas`, `eye`, `relay`, `cellular`, `sorting`, `scatter`, `echoes`, `network` and `compact` (the wall’s filler). It is drawn the way the wall draws a panel of that size — bezel, glass, the dial’s side scales, and from 86 × 56 a telemetry header (from 128 × 112 with the reading’s last three seconds, from 152 × 124 a footer). The signals are the instrument’s own, not data. Theme, colours, glow, speed, interaction, idle wave, motion and pause work as on `<ui-greeble>`; `seed` picks its variation. Ported from Greeble Systems by Syntax Labs (MIT).',
  usedIn:
    'soma-work dashboard: the capacity row’s other-nodes tile while no remote node is connected — a 56 px ink radar (`theme="auto"`, no glow, no reactions) above “연결된 노드 없음”, its module loaded only when the tile is empty.',
  reference: { name: 'Syntax Labs — Greeble Systems', url: 'https://labs.sntx.co/greeble-systems/' },
  group: 'Effects',
  props: [
    {
      name: 'kind',
      type: 'attribute / data.kind: GreebleInstrumentKind',
      default: '"radar"',
      description: 'Which instrument (any case). `GREEBLE_INSTRUMENT_KINDS` lists them in display order.',
    },
    {
      name: 'theme · data.colors · glow · speed · interaction · idle-scan · motion · paused · label',
      type: 'as on <ui-greeble>',
      description:
        'The palette (or `auto`), single colours, edge glow, speed, reactions, the idle wave, motion, pause, name.',
    },
    {
      name: 'seed',
      type: 'attribute / data.seed: 1 … 9999',
      default: '123',
      description: 'The instrument’s variation: radar blips, a sequencer’s pattern, a scan’s archive, a sorting run.',
    },
    {
      name: 'greebleInstrumentMinSize(kind)',
      type: '{ width, height, lo, hi }',
      description:
        'The smallest box the wall gives it (bezel included) and its aspect range — smaller still draws, with less on its face.',
    },
  ],
  events: [],
  keyboard: [],
  a11y: [
    'Decorative by default (aria-hidden, no focus); with `label` it is `role="img"` with that name.',
    'Reduced motion (or `motion="reduce"`): one still frame. No frames while off screen, in a hidden tab or paused.',
  ],
  usage: `<ui-greeble-instrument kind="radar" theme="auto" style="width: 28px; height: 28px"></ui-greeble-instrument>
<ui-greeble-instrument kind="waterfall" theme="Phosphor" style="width: 320px; height: 200px"></ui-greeble-instrument>

<script type="module">
  import '@2lab.ai/ui/greeble-instrument';
</script>`,
  demos: [
    {
      id: 'all',
      title: 'All 32 instruments',
      description: 'Each at 190 × 140, with the reading its telemetry header shows on the wall.',
      height: 1500,
      frame: false,
      create: all,
    },
    {
      id: 'sizes',
      title: 'Any size',
      description: 'The radar from a 28 px status mark to a panel with its telemetry header and footer.',
      height: 320,
      frame: false,
      create: sizes,
    },
    { id: 'themes', title: 'Themes', height: 340, frame: false, create: themes },
    {
      id: 'mark',
      title: 'As a status mark',
      description: 'A 28 px radar, no glow, no reactions, beside the words it stands for.',
      height: 120,
      create: mark,
    },
  ],
};
