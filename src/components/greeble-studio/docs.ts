import type { ComponentDoc } from '../../docs/types';
import '../greeble/greeble';
import './greeble-studio';
import type { GreebleStudioChangeDetail, UiGreebleStudio } from './greeble-studio';

let n = 0;

/** A wall and the panel that drives it, side by side (stacked when narrow). */
function pair(lang?: 'ko'): HTMLElement {
  const id = `greeble-studio-demo-${++n}`;
  const box = document.createElement('div');
  box.style.cssText = 'width:100%;display:flex;flex-wrap:wrap;gap:14px;align-items:stretch';
  const wall = document.createElement('ui-greeble');
  wall.id = id;
  wall.setAttribute('seed', '123');
  wall.style.cssText = 'flex:1 1 320px;height:500px;border-radius:12px';
  const studio = document.createElement('ui-greeble-studio');
  studio.setAttribute('for', id);
  if (lang) studio.setAttribute('lang', lang);
  studio.style.flex = '0 1 300px';
  box.append(wall, studio);
  return box;
}

/** No wall: the panel reports what it would set. */
function alone(): HTMLElement {
  const box = document.createElement('div');
  box.style.cssText = 'display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start';
  const studio = document.createElement('ui-greeble-studio') as UiGreebleStudio;
  studio.data = { config: { colorPreset: 'Phosphor', greeblingDensity: 1.2 }, tab: 'look' };
  const out = document.createElement('pre');
  out.style.cssText =
    'flex:1 1 240px;margin:0;padding:12px;border-radius:10px;background:var(--ui-ib-seg);font:11.5px/1.5 var(--ui-mono);white-space:pre-wrap;color:var(--ui-ib-text-2)';
  out.textContent = 'Pick something — its ui-change lands here.';
  studio.addEventListener('ui-change', (e) => {
    const d = (e as CustomEvent<GreebleStudioChangeDetail>).detail;
    out.textContent = `${d.cause}: ${d.changed.join(', ')}\n${JSON.stringify(d.config, null, 2)}`;
  });
  box.append(studio, out);
  return box;
}

export const doc: ComponentDoc = {
  slug: 'greeble-studio',
  name: 'Greeble Studio',
  tag: 'ui-greeble-studio',
  summary: 'How should the wall look? — Greeble Systems’ Customize panel, pointed at a wall on the page.',
  description:
    'Three pages, as on the Greeble Systems page: Theme (the eight themes with a swatch each, and the glow: soft, bright, overdrive), Look (instrument size: big, balanced, dense; large feature panels: none, some, lots; spacing: tight, regular, airy — each step with its small diagram) and Motion (speed: calm, normal, hyper; react to the mouse; idle wave). Shuffle lays the wall out again in a random theme, Undo takes back the last change, Copy code copies the `<ui-greeble …>` markup of what you see (the page’s embed and agent-prompt exports become this one line). Point it at a wall with `for="<id>"` or the `target` property: each change fires a cancelable `ui-change` and then sets the wall’s attributes. An imported value between two steps shows the nearest step. Ported from Greeble Systems’ studio by Syntax Labs (MIT).',
  usedIn: 'The docs site’s Greeble pages; a host’s own wall settings.',
  reference: { name: 'Syntax Labs — Greeble Systems', url: 'https://labs.sntx.co/greeble-systems/' },
  group: 'Effects',
  props: [
    {
      name: 'for',
      type: 'attribute: string (id)',
      description: 'The id of the `<ui-greeble>` (or instrument) it drives, in the same document or shadow root.',
    },
    { name: 'target', type: 'property: HTMLElement | null', description: 'The wall itself, instead of `for`.' },
    {
      name: 'data.config',
      type: 'object',
      description:
        'Where it starts without a wall (any config `<ui-greeble>` takes). With a wall it starts from the wall’s.',
    },
    {
      name: 'tab',
      type: 'attribute / data.tab: "theme" | "look" | "motion"',
      default: '"theme"',
      description: 'The page it opens on.',
    },
    {
      name: 'lang',
      type: '"en" | "ko"',
      default: '"en"',
      description: 'Built-in words. Theme names stay as they are.',
    },
    {
      name: 'config (read-only) · shuffle() · undo() · copy()',
      type: 'GreebleConfig · () => boolean · () => boolean · () => Promise<boolean>',
      description: 'What it shows; the footer’s three actions.',
    },
    {
      name: 'greebleMarkup(config) · greebleAttributes(config)',
      type: 'string · Record<string, string>',
      description: 'The `<ui-greeble …>` line Copy code gives (defaults left out), and every attribute.',
    },
  ],
  events: [
    {
      name: 'ui-change',
      detail:
        "{ config: GreebleConfig; changed: (keyof GreebleConfig)[]; cause: 'choice' | 'theme' | 'toggle' | 'shuffle' | 'undo' }",
      description: 'A setting changed. Cancelable: prevent it and the panel and the wall stay as they were.',
    },
  ],
  keyboard: [
    ['← / →', 'Previous / next page (on a tab)'],
    ['Home / End', 'First / last page'],
    ['Enter / Space', 'Pick the focused theme, step or toggle'],
  ],
  a11y: [
    'A region named “Customize”; the pages are a tablist with tabpanels; each set of steps is a group named by its heading, every step and toggle a pressed-state button.',
    'Copy code reports in a status line; where the clipboard is refused the code appears in a read-only box to select.',
    'Sound (opt-in, @2lab.ai/ui/sound): a page or a step plays select, a toggle plays toggle, Copy code success or error. Silent until the page turns sound on.',
  ],
  usage: `<ui-greeble id="wall" style="height: 480px"></ui-greeble>
<ui-greeble-studio for="wall"></ui-greeble-studio>

<script type="module">
  import '@2lab.ai/ui/greeble';
  import '@2lab.ai/ui/greeble-studio';
  document.querySelector('ui-greeble-studio').addEventListener('ui-change', (e) => {
    localStorage.setItem('wall', JSON.stringify(e.detail.config));
  });
</script>`,
  demos: [
    { id: 'drive', title: 'Customize a wall', height: 560, frame: false, create: () => pair() },
    { id: 'ko', title: 'Korean', height: 560, frame: false, create: () => pair('ko') },
    {
      id: 'alone',
      title: 'Without a wall',
      description: 'It keeps its own settings and reports them.',
      height: 520,
      create: alone,
    },
  ],
};
