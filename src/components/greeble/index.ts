// Every name carries `greeble` / `Greeble`: the package root re-exports every component with `export *`, so the
// engine's generic names would collide with another port's.

export {
  GREEBLE_COLOR_KEYS,
  GREEBLE_CONFIG_KEYS,
  GREEBLE_DEFAULT_CONFIG,
  GREEBLE_LEGACY_THEMES,
  GREEBLE_THEME_NAMES,
  GREEBLE_THEMES,
  type GreebleColors,
  type GreebleConfig,
  type GreebleInteraction,
  greebleConfigOf,
  greebleLoadConfig,
  greebleSerializableConfig,
  greebleThemeOf,
  greebleThemeSlug,
} from './engine/config';
export {
  GREEBLE_CHANNELS,
  GREEBLE_DIALS,
  GREEBLE_INSTRUMENT_KINDS,
  GREEBLE_INSTRUMENTS,
  GREEBLE_SIZES,
  type GreebleChannel,
  type GreebleDraw,
  type GreebleFace,
  type GreebleInstrumentKind,
  type GreebleInstrumentSize,
  type GreeblePanel,
  greebleInstrumentKindOf,
  needle as greebleNeedle,
} from './engine/instruments';
export { type GreebleLayout, type GreebleReveal, greebleLayout, greebleMakePanel } from './engine/layout';
export { type GreebleRoles, greebleRoles } from './engine/paint';
export { GREEBLE_PIXEL_BUDGET, type GreebleLayoutFn, GreebleWall } from './engine/wall';
export {
  GREEBLE_AUTO_LIGHT_INKS,
  GreebleBase,
  type GreebleData,
  type GreebleMotion,
  type GreebleOptions,
  type GreebleThemeName,
  greebleAutoTheme,
  greebleCanDraw,
  greebleOptions,
  UiGreeble,
} from './greeble';
