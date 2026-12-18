import { define } from '../../core/element';
import {
  GREEBLE_INSTRUMENT_KINDS,
  GREEBLE_INSTRUMENTS,
  GREEBLE_SIZES,
  type GreebleInstrumentKind,
} from '../greeble/engine/instruments';
import { greebleMakePanel } from '../greeble/engine/layout';
import type { GreebleLayoutFn } from '../greeble/engine/wall';
import { GreebleBase, type GreebleData } from '../greeble/greeble';
import { styles as wallStyles } from '../greeble/styles';
import { styles } from './styles';

/**
 * One instrument of the wall, on its own. The theme, colours, glow, speed, interaction, idle scan, motion, pause and
 * label work as on `<ui-greeble>`; `seed` picks the instrument's own variation (radar blips, a sequencer's pattern,
 * a scan's archive). The wall's layout knobs (density, spacing, hero, floating) do not apply.
 */
export interface GreebleInstrumentData extends GreebleData {
  /** Which instrument (default `radar`): one of `GREEBLE_INSTRUMENT_KINDS`. */
  kind?: GreebleInstrumentKind;
}

/** The kind named by `v` (any case, trimmed), or `radar`. */
export function greebleInstrumentKind(v: unknown): GreebleInstrumentKind {
  const s = String(v ?? '')
    .trim()
    .toLowerCase();
  return (GREEBLE_INSTRUMENT_KINDS as readonly string[]).includes(s) ? (s as GreebleInstrumentKind) : 'radar';
}

/**
 * The size the wall gives an instrument at least (bezel included): width, height and the aspect range it is drawn
 * for. `compact` (the filler) has no minimum.
 */
export function greebleInstrumentMinSize(kind: GreebleInstrumentKind): {
  width: number;
  height: number;
  lo: number;
  hi: number;
} {
  const draw = GREEBLE_INSTRUMENTS[kind];
  const size = GREEBLE_SIZES.find((s) => s.draw === draw);
  return size
    ? { width: size.width, height: size.height, lo: size.lo, hi: size.hi }
    : { width: 0, height: 0, lo: 0, hi: Number.POSITIVE_INFINITY };
}

/**
 * `<ui-greeble-instrument>` — one instrument of the Greeble Systems wall in a box of any size: a gauge, a radar, an
 * oscilloscope, a spectrum, a waterfall … (32 kinds), in its bezel and glass, with the telemetry header and footer
 * the wall gives a large panel. Hover focuses it, a click runs its calibration line.
 *
 * The same engine as `<ui-greeble>`: one 2D canvas, no frame off screen, in a hidden tab or while paused, a still
 * frame under reduced motion; decorative unless it has a `label`.
 *
 * Ported from Greeble Systems (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/).
 */
export class UiGreebleInstrument extends GreebleBase<GreebleInstrumentData> {
  static override styles = [wallStyles, styles];
  static get observedAttributes(): string[] {
    return ['kind', 'theme', 'seed', 'glow', 'speed', 'interaction', 'idle-scan', 'motion', 'paused', 'label'];
  }

  attributeChangedCallback(_name: string, old: string | null, value: string | null): void {
    if (old === value) return;
    this.requestRender();
  }

  /** The instrument it draws now. */
  get kind(): GreebleInstrumentKind {
    return greebleInstrumentKind(this.data?.kind ?? this.getAttribute('kind'));
  }

  protected override layoutKey(): string {
    return this.kind;
  }

  protected override layout(): GreebleLayoutFn {
    // One panel the size of the box. The idle wave crosses it at the middle of its sweep.
    return (W, H, config) => {
      const panel = greebleMakePanel(0, 0, W, H, GREEBLE_INSTRUMENTS[this.kind], config.seed);
      panel.scanPosition = 0.5;
      return { panels: [panel], gutter: 0 };
    };
  }
}

define('ui-greeble-instrument', UiGreebleInstrument);

declare global {
  interface HTMLElementTagNameMap {
    'ui-greeble-instrument': UiGreebleInstrument;
  }
}
