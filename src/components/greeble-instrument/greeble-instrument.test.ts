import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GREEBLE_INSTRUMENT_KINDS, GREEBLE_INSTRUMENTS } from '../greeble/engine/instruments';
import { installFakeCanvas } from '../greeble/fixtures';
import './greeble-instrument';
import { greebleInstrumentKind, greebleInstrumentMinSize, type UiGreebleInstrument } from './greeble-instrument';

let undo: () => void;
beforeAll(() => {
  undo = installFakeCanvas();
});
afterAll(() => undo());
afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

function mount(attrs: Record<string, string> = {}): UiGreebleInstrument {
  const el = document.createElement('ui-greeble-instrument');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  el.renderNow();
  return el;
}

describe('kind', () => {
  it('any of the 32 names (any case); anything else is radar', () => {
    expect(greebleInstrumentKind(' Waterfall ')).toBe('waterfall');
    expect(greebleInstrumentKind('compact')).toBe('compact');
    expect(greebleInstrumentKind('<b>')).toBe('radar');
    expect(greebleInstrumentKind(undefined)).toBe('radar');
  });

  it('the minimum size is the wall’s size table; the filler has none', () => {
    expect(greebleInstrumentMinSize('atlas')).toEqual({ width: 88, height: 86, lo: 0.72, hi: 1.7 });
    expect(greebleInstrumentMinSize('compact').width).toBe(0);
  });
});

describe('<ui-greeble-instrument>', () => {
  it('one panel the size of its box, holding the instrument it names', () => {
    const el = mount({ kind: 'spectrum', seed: '9' });
    const w = el.wall!;
    w.resize(240, 160);
    expect(w.panels).toHaveLength(1);
    expect(w.panels[0]).toMatchObject({ x: 0, y: 0, w: 240, h: 160, draw: GREEBLE_INSTRUMENTS.spectrum });
    expect(w.panels[0].face.seed).toBe(9);
    expect(w.gutter).toBe(0);
    expect(w.frame(1000)).toBe(true);
  });

  it('a new kind lays it out again with that instrument', () => {
    const el = mount({ kind: 'gauge' });
    el.wall!.resize(200, 150);
    el.setAttribute('kind', 'WATERFALL');
    el.renderNow();
    expect(el.kind).toBe('waterfall');
    expect(el.wall!.panels[0].draw).toBe(GREEBLE_INSTRUMENTS.waterfall);
    el.data = { kind: 'atlas' };
    el.renderNow();
    expect(el.wall!.panels[0].draw).toBe(GREEBLE_INSTRUMENTS.atlas);
  });

  it('every kind draws at a 28 px mark and at a large panel without throwing', () => {
    const el = mount();
    for (const kind of GREEBLE_INSTRUMENT_KINDS) {
      el.setAttribute('kind', kind);
      el.renderNow();
      for (const [w, h] of [
        [28, 28],
        [320, 240],
      ]) {
        el.wall!.resize(w, h);
        expect(() => el.wall!.frame(performance.now()), `${kind} ${w}×${h}`).not.toThrow();
        el.wall!.resize(1, 1);
      }
    }
  });

  it('decorative by default; a label names it; the theme applies', () => {
    const el = mount({ kind: 'radar', theme: 'Phosphor' });
    expect(el.shadowRoot!.querySelector('.wall')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.config.colorPreset).toBe('Phosphor');
    el.setAttribute('label', 'Searching for nodes');
    el.renderNow();
    const box = el.shadowRoot!.querySelector('.wall')!;
    expect(box.getAttribute('role')).toBe('img');
    expect(box.getAttribute('aria-label')).toBe('Searching for nodes');
  });

  it('reduced motion is one still frame (no loop)', () => {
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 3);
    const el = mount({ motion: 'reduce' });
    expect(el.running).toBe(false);
    el.setAttribute('motion', 'full');
    el.renderNow();
    expect(el.running).toBe(true);
  });
});
