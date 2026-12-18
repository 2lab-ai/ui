import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import '../greeble/greeble';
import { soundSpy } from '../../sound/fixtures';
import { GREEBLE_THEMES, greebleConfigOf } from '../greeble/engine/config';
import { installFakeCanvas } from '../greeble/fixtures';
import type { UiGreeble } from '../greeble/greeble';
import './greeble-studio';
import {
  type GreebleStudioChangeDetail,
  greebleAttributes,
  greebleMarkup,
  greebleStudioStep,
  STRINGS,
  type UiGreebleStudio,
} from './greeble-studio';

let undo: () => void;
beforeAll(() => {
  undo = installFakeCanvas();
});
afterAll(() => undo());
afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

function setup(lang?: string): { wall: UiGreeble; studio: UiGreebleStudio } {
  const wall = document.createElement('ui-greeble');
  wall.id = 'w';
  wall.setAttribute('seed', '42');
  const studio = document.createElement('ui-greeble-studio');
  studio.setAttribute('for', 'w');
  if (lang) studio.setAttribute('lang', lang);
  document.body.append(wall, studio);
  wall.renderNow();
  studio.renderNow();
  return { wall, studio };
}
const $ = (s: UiGreebleStudio, sel: string) => s.shadowRoot!.querySelector<HTMLButtonElement>(sel)!;

describe('helpers', () => {
  it('a value between steps shows the nearest step', () => {
    expect(greebleStudioStep('glowIntensity', 2)).toBe(1);
    expect(greebleStudioStep('glowIntensity', 1.4)).toBe(1);
    expect(greebleStudioStep('animationSpeed', 0.1)).toBe(0);
    expect(greebleStudioStep('panelSpacing', 99)).toBe(2);
  });

  it('greebleMarkup is the theme and every knob that is not the default, escaped', () => {
    expect(greebleMarkup(greebleConfigOf())).toBe('<ui-greeble theme="Default"></ui-greeble>');
    expect(greebleMarkup(greebleConfigOf({ colorPreset: 'Ink and Paper', seed: 9, idleScan: false }))).toBe(
      '<ui-greeble theme="Ink and Paper" seed="9" idle-scan="false"></ui-greeble>',
    );
    expect(greebleAttributes(greebleConfigOf({ interaction: 'Strong' })).interaction).toBe('strong');
  });
});

describe('<ui-greeble-studio>', () => {
  it('three pages as a tablist; the theme page first with eight themes and the glow', () => {
    const { studio } = setup();
    const root = studio.shadowRoot!;
    expect(root.querySelectorAll('[role="tab"]')).toHaveLength(3);
    expect(root.querySelector('[role="tab"][aria-selected="true"]')!.textContent).toBe('Theme');
    expect(root.querySelectorAll('.theme')).toHaveLength(8);
    expect(root.querySelector('.theme[aria-pressed="true"]')!.textContent).toBe('Default');
    expect(root.querySelector('[data-choice="glowIntensity"][aria-pressed="true"]')!.textContent).toBe('Bright');
    expect(root.querySelector('.license a')!.getAttribute('href')).toBe(
      'https://labs.sntx.co/greeble-systems/LICENSE.txt',
    );
  });

  it('starts from the wall it drives', () => {
    const { studio } = setup();
    expect(studio.config.seed).toBe(42);
  });

  it('a theme sets the wall after ui-change; Undo takes it back', () => {
    const { wall, studio } = setup();
    const seen: GreebleStudioChangeDetail[] = [];
    studio.addEventListener('ui-change', (e) => seen.push((e as CustomEvent<GreebleStudioChangeDetail>).detail));
    $(studio, '[data-theme-name="Neon Night"]').click();
    expect(wall.getAttribute('theme')).toBe('Neon Night');
    expect(wall.config.bgColor).toBe(GREEBLE_THEMES['Neon Night'].bgColor);
    expect(seen[0]).toMatchObject({ cause: 'theme' });
    expect(seen[0].changed).toContain('colorPreset');
    studio.renderNow();
    $(studio, '[data-act="undo"]').click();
    // Undo puts the wall back exactly: it had no theme attribute, so it has none again (the default theme).
    expect(wall.hasAttribute('theme')).toBe(false);
    expect(wall.config.colorPreset).toBe('Default');
    studio.renderNow();
    expect($(studio, '[data-act="undo"]').disabled).toBe(true);
  });

  it('a prevented ui-change leaves the wall and the panel as they were', () => {
    const { wall, studio } = setup();
    studio.addEventListener('ui-change', (e) => e.preventDefault());
    $(studio, '[data-theme-name="Sodium"]').click();
    expect(wall.getAttribute('theme')).toBeNull();
    expect(studio.config.colorPreset).toBe('Default');
  });

  it('look and motion steps and the two toggles set the wall’s attributes', () => {
    const { wall, studio } = setup();
    $(studio, '[data-tab="look"]').click();
    $(studio, '[data-choice="greeblingDensity"][data-step="2"]').click();
    expect(wall.getAttribute('density')).toBe('1.2');
    studio.renderNow();
    $(studio, '[data-choice="panelSpacing"][data-step="0"]').click();
    expect(wall.getAttribute('spacing')).toBe('2');
    studio.renderNow();
    $(studio, '[data-tab="motion"]').click();
    $(studio, '[data-choice="animationSpeed"][data-step="0"]').click();
    expect(wall.getAttribute('speed')).toBe('0.35');
    studio.renderNow();
    $(studio, '[data-toggle="interaction"]').click();
    expect(wall.getAttribute('interaction')).toBe('off');
    studio.renderNow();
    $(studio, '[data-toggle="idleScan"]').click();
    expect(wall.getAttribute('idle-scan')).toBe('false');
    expect(wall.config).toMatchObject({
      greeblingDensity: 1.2,
      panelSpacing: 2,
      animationSpeed: 0.35,
      idleScan: false,
    });
  });

  it('Shuffle gives the wall a new seed and one of the eight themes', () => {
    const { wall, studio } = setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    $(studio, '[data-act="shuffle"]').click();
    expect(wall.getAttribute('seed')).not.toBe('42');
    expect(wall.getAttribute('theme')).toBe('Sodium');
  });

  it('a wall whose data set a knob keeps the studio’s value (data wins over attributes)', () => {
    const { wall, studio } = setup();
    wall.data = { density: 0.45, colors: { bgColor: '#101010' } };
    wall.renderNow();
    $(studio, '[data-tab="look"]').click();
    $(studio, '[data-choice="greeblingDensity"][data-step="1"]').click();
    expect(wall.config.greeblingDensity).toBe(0.75);
    studio.renderNow();
    $(studio, '[data-tab="theme"]').click();
    $(studio, '[data-theme-name="Phosphor"]').click();
    expect(wall.data?.colors).toBeUndefined();
    expect(wall.config.bgColor).toBe(GREEBLE_THEMES.Phosphor.bgColor);
  });

  it('arrow keys, Home and End move between the pages', () => {
    const { studio } = setup();
    const tab = () => studio.shadowRoot!.querySelector('[role="tab"][aria-selected="true"]')!.getAttribute('data-tab');
    $(studio, '[data-tab="theme"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tab()).toBe('look');
    $(studio, '[data-tab="look"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(tab()).toBe('motion');
    $(studio, '[data-tab="motion"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tab()).toBe('theme');
    $(studio, '[data-tab="theme"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(tab()).toBe('motion');
  });

  it('Copy code copies the wall’s markup and says so; a refused clipboard shows the code to select', async () => {
    const { studio } = setup();
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText: write } });
    expect(await studio.copy()).toBe(true);
    expect(write).toHaveBeenCalledWith('<ui-greeble theme="Default" seed="42"></ui-greeble>');
    studio.renderNow();
    expect(studio.shadowRoot!.querySelector('[role="status"]')!.textContent).toBe(STRINGS.en.copied);
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true });
    expect(await studio.copy()).toBe(false);
    studio.renderNow();
    expect(studio.shadowRoot!.querySelector('textarea')!.value).toContain('<ui-greeble');
    vi.unstubAllGlobals();
  });

  it('Korean words with lang="ko"; theme names stay as they are', () => {
    const { studio } = setup('ko');
    const root = studio.shadowRoot!;
    expect(root.querySelector('[data-tab="look"]')!.textContent).toBe('모양');
    expect(root.querySelector('[data-act="shuffle"]')!.textContent).toBe('섞기');
    expect(root.querySelector('[data-theme-name="Ink and Paper"]')!.textContent).toBe('Ink and Paper');
  });

  it('without a wall it keeps its own settings from data.config and reports them', () => {
    const studio = document.createElement('ui-greeble-studio');
    studio.data = { config: { colorPreset: 'Lamp Amber', greeblingDensity: 1.2, bgColor: 'nope' }, tab: 'look' };
    document.body.append(studio);
    studio.renderNow();
    expect(studio.config).toMatchObject({ colorPreset: 'Lamp Amber', greeblingDensity: 1.2 });
    expect(studio.config.bgColor).toBe(GREEBLE_THEMES['Lamp Amber'].bgColor);
    expect(studio.shadowRoot!.querySelector('[role="tab"][aria-selected="true"]')!.getAttribute('data-tab')).toBe(
      'look',
    );
    const seen = vi.fn();
    studio.addEventListener('ui-change', seen);
    $(studio, '[data-choice="heroPanels"][data-step="0"]').click();
    expect(seen).toHaveBeenCalledOnce();
    expect(studio.config.heroPanels).toBe(0);
  });
});

describe('review findings (PR #116)', () => {
  it('a step on a theme="auto" wall leaves it auto: only what changed is written', () => {
    const { wall, studio } = setup();
    wall.setAttribute('theme', 'auto');
    wall.renderNow();
    studio.renderNow();
    $(studio, '[data-tab="motion"]').click();
    $(studio, '[data-choice="animationSpeed"][data-step="0"]').click();
    expect(wall.getAttribute('theme')).toBe('auto');
    expect(wall.getAttribute('speed')).toBe('0.35');
    expect(wall.hasAttribute('density')).toBe(false);
  });

  it('a wall’s own colours survive a step (an imported config, single colours) and come back on undo', () => {
    const { wall, studio } = setup();
    wall.data = { config: { colorPreset: 'Default', accentColor: '#22ccff' } };
    wall.renderNow();
    studio.renderNow();
    $(studio, '[data-choice="glowIntensity"][data-step="0"]').click();
    expect(wall.config).toMatchObject({ accentColor: '#22ccff', glowIntensity: 0.25 });

    wall.data = { colors: { bgColor: '#101010' } };
    wall.renderNow();
    studio.renderNow();
    $(studio, '[data-theme-name="Phosphor"]').click();
    expect(wall.config.bgColor).toBe(GREEBLE_THEMES.Phosphor.bgColor);
    studio.renderNow();
    $(studio, '[data-act="undo"]').click();
    expect(wall.config.bgColor).toBe('#101010');
    expect(wall.config.colorPreset).toBe('Default');
  });

  it('undo puts a theme="auto" wall back to auto after a theme was picked', () => {
    const { wall, studio } = setup();
    wall.setAttribute('theme', 'auto');
    wall.renderNow();
    studio.renderNow();
    $(studio, '[data-theme-name="Sodium"]').click();
    expect(wall.getAttribute('theme')).toBe('Sodium');
    studio.renderNow();
    $(studio, '[data-act="undo"]').click();
    expect(wall.getAttribute('theme')).toBe('auto');
  });

  it('shuffle() and undo() from code play no cue; a click does', async () => {
    const spy = soundSpy();
    try {
      const { studio } = setup();
      studio.shuffle();
      studio.undo();
      await spy.settle();
      expect(spy.cues()).toEqual([]);
      $(studio, '[data-theme-name="Sodium"]').click();
      await spy.settle();
      expect(spy.cues()).toEqual(['select']);
    } finally {
      spy.restore();
    }
  });
});
