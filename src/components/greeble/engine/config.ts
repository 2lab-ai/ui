// Ported from Greeble Systems (MIT, © 2026 Taylor Allen — https://labs.sntx.co/greeble-systems/, assets/main.js).
// The config, the eight themes and upstream's import rules (old theme names, retired palettes) kept as upstream wrote
// them; typed strictly and formatted for biome.

/** The eight colour roles of a wall: background, plate, border, primary, secondary, highlight, glow, lettering. */
export interface GreebleColors {
  bgColor: string;
  panelBg: string;
  borderColor: string;
  accentColor: string;
  accentDim: string;
  accentBright: string;
  glowColor: string;
  textColor: string;
}

/** How the wall reacts to the pointer: upstream's three steps. */
export type GreebleInteraction = 'Off' | 'Subtle' | 'Strong';

/** Every setting a wall draws with — upstream's config, key for key (the shape its “Copy Config JSON” exports). */
export interface GreebleConfig extends GreebleColors {
  /** Glow on the panel edges, 0 … 3 (0.25 soft, 2 bright, 3 overdrive). */
  glowIntensity: number;
  /** Speed multiplier, 0 … 3 (0.35 calm, 1 normal, 2.5 hyper). */
  animationSpeed: number;
  /** Instrument density, 0.35 … 2.5 (0.45 big, 0.75 balanced, 1.2 dense). */
  greeblingDensity: number;
  /** Gutter between panels in px, 2 … 14 (2 tight, 5 regular, 12 airy). */
  panelSpacing: number;
  /** Floating detail in the gutters, 0 … 2. */
  floatingDensity: number;
  /** Layout seed, 1 … 9999. */
  seed: number;
  /** Share of large feature panels, 0 … 0.5 (0 none, 0.16 some, 0.48 lots). */
  heroPanels: number;
  interaction: GreebleInteraction;
  /** The diagonal wave that sweeps the wall while nobody touches it. */
  idleScan: boolean;
  /** The theme the colours came from. */
  colorPreset: string;
}

export const GREEBLE_COLOR_KEYS: readonly (keyof GreebleColors)[] = Object.freeze([
  'bgColor',
  'panelBg',
  'borderColor',
  'accentColor',
  'accentDim',
  'accentBright',
  'glowColor',
  'textColor',
]);

export const GREEBLE_CONFIG_KEYS: readonly (keyof GreebleConfig)[] = Object.freeze([
  ...GREEBLE_COLOR_KEYS,
  'glowIntensity',
  'animationSpeed',
  'greeblingDensity',
  'panelSpacing',
  'floatingDensity',
  'seed',
  'heroPanels',
  'interaction',
  'idleScan',
  'colorPreset',
]);

export const GREEBLE_DEFAULT_CONFIG: Readonly<GreebleConfig> = Object.freeze({
  bgColor: '#0a0a08',
  panelBg: '#0e0e0b',
  borderColor: '#2a2a1e',
  accentColor: '#ff7b00',
  accentDim: '#00ccff',
  accentBright: '#ffae00',
  glowColor: '#ffbf00',
  textColor: '#887744',
  glowIntensity: 2.0,
  animationSpeed: 1.0,
  greeblingDensity: 0.75,
  panelSpacing: 5,
  floatingDensity: 1,
  seed: 123,
  heroPanels: 0.16,
  interaction: 'Subtle',
  idleScan: true,
  colorPreset: 'Default',
});

function palette(hex: string): GreebleColors {
  return Object.fromEntries(
    hex.split(' ').map((value, i) => [GREEBLE_COLOR_KEYS[i], `#${value}`]),
  ) as unknown as GreebleColors;
}

/** The eight themes, in upstream's display order. */
export const GREEBLE_THEMES: Readonly<Record<string, Readonly<GreebleColors>>> = Object.freeze({
  Default: Object.freeze({
    bgColor: '#0a0a08',
    panelBg: '#0e0e0b',
    borderColor: '#2a2a1e',
    accentColor: '#ff7b00',
    accentDim: '#00ccff',
    accentBright: '#ffae00',
    glowColor: '#ffbf00',
    textColor: '#887744',
  }),
  // Background, plate, border, primary, secondary, highlight, glow, lettering.
  Phosphor: Object.freeze(palette('020502 0a110b 42936a 4ef82b 39ce55 d2e78a 4ef82b b2df88')),
  Whiteout: Object.freeze(palette('000000 080808 484848 ffffff e2e2e2 ffffff ffffff dddddd')),
  'Neon Night': Object.freeze(palette('050010 100320 531169 ff00b3 00faff ff92ed ff00ce 46edff')),
  Sodium: Object.freeze(palette('03111a 070c10 086573 ff4800 00ffb3 ffa51a ff5a00 00ffe5')),
  'Signal Red': Object.freeze(palette('0a0606 171314 843032 ec132e e0e0e0 f3c3c9 ec132e e0e0e0')),
  'Lamp Amber': Object.freeze(palette('0c0502 190b03 b25a00 ff8a00 f56500 ffcf6e ff8000 ffa632')),
  'Ink and Paper': Object.freeze(palette('e6e3dc d5d1c8 0a0a0a cd4d4c e7a978 0a0a0a 000000 0a0a0a')),
});

/** The theme names, in display order. */
export const GREEBLE_THEME_NAMES: readonly string[] = Object.freeze(Object.keys(GREEBLE_THEMES));

/** Older theme names upstream still reads from an imported config. */
export const GREEBLE_LEGACY_THEMES: Readonly<Record<string, string>> = Object.freeze({
  Meltdown: 'Signal Red',
  Crimson: 'Signal Red',
  'Gilt Dusk': 'Lamp Amber',
  Amber: 'Lamp Amber',
  'Amber Monochrome': 'Lamp Amber',
  'Hazard Deck': 'Lamp Amber',
  Hazard: 'Lamp Amber',
  'Cold Boot': 'Whiteout',
  Cryo: 'Whiteout',
  Arctic: 'Whiteout',
  'Ice Station': 'Whiteout',
  'Rain Neon': 'Neon Night',
  Synthwave: 'Neon Night',
  'Deep Space': 'Neon Night',
  Biomech: 'Phosphor',
  Acid: 'Phosphor',
  'Bio Terminal': 'Phosphor',
  Plasma: 'Neon Night',
  Ultraviolet: 'Neon Night',
  'Reactor Core': 'Sodium',
});

// Exports include every swatch. Replace obsolete defaults while retaining edits.
const retiredPalettes: Readonly<Record<string, GreebleColors>> = {
  Phosphor: palette('000502 021006 075427 00ff50 00df37 94ffaf 00ff49 36e16c'),
  'Cold Boot': palette('020912 050a0e 156786 19eaff ff2734 eaffff 009aff a2faff'),
  Meltdown: palette('080001 0b0505 950d19 ff1027 ffa000 ff5935 ff0011 ff561a'),
  'Rain Neon': palette('02051a 05081a 25399f 298cff ff1361 ff71ac 183aff ff2167'),
  Biomech: palette('070b01 090b05 677606 caff00 fff2be ffffe5 99ff00 eaff83'),
  'Hazard Deck': palette('020200 070704 817000 ffe600 ffb900 ff2424 ffe000 ffee00'),
  Cryo: palette('03132a 050d19 157197 e3faff 65ffca 57bcff 007aff 8bffef'),
  'Gilt Dusk': palette('100700 0c0905 8a4700 ffc526 ff7800 00faff ff9500 58fff9'),
};

const own = (o: object, k: string) => Object.hasOwn(o, k);

/**
 * Upstream's `loadConfig`: lay an imported config (the page's “Copy Config JSON”, `__GREEBLES_CONFIG__` or a share
 * URL's `config`) over `config`. An old theme name maps to its successor; a retired palette's untouched swatches take
 * the successor's colours, while edited ones are kept. Values are checked after (see `greebleConfigOf`).
 */
export function greebleLoadConfig(config: GreebleConfig, values: unknown): void {
  if (!values || typeof values !== 'object') return;
  const v = values as Record<string, unknown>;
  const name = typeof v.colorPreset === 'string' ? v.colorPreset : '';
  const theme = own(GREEBLE_LEGACY_THEMES, name) ? GREEBLE_LEGACY_THEMES[name] : name;
  if (own(GREEBLE_THEMES, theme)) Object.assign(config, GREEBLE_THEMES[theme], { colorPreset: theme });
  const old =
    retiredPalettes[name] ??
    (own(GREEBLE_LEGACY_THEMES, name)
      ? Object.values(retiredPalettes).find((p) => p.bgColor === v.bgColor && p.panelBg === v.panelBg)
      : undefined);
  for (const key of GREEBLE_CONFIG_KEYS) {
    if (old && own(old, key) && v[key] === old[key as keyof GreebleColors]) continue;
    if (key !== 'colorPreset' && own(v, key)) (config as unknown as Record<string, unknown>)[key] = v[key];
  }
}

const HEX = /^#[0-9a-f]{6}$/i;

function num(v: unknown, lo: number, hi: number, dflt: number): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : Number.NaN;
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt;
}

/**
 * A theme name in any form — upstream's own name, a legacy name, or a slug (`neon-night`, `ink and paper`, any
 * case) — as one of the eight names, or null.
 */
export function greebleThemeOf(v: unknown): string | null {
  const raw = String(v ?? '').trim();
  if (!raw) return null;
  const slug = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, ' ');
  const want = slug(raw);
  for (const name of GREEBLE_THEME_NAMES) if (slug(name) === want) return name;
  for (const [legacy, name] of Object.entries(GREEBLE_LEGACY_THEMES)) if (slug(legacy) === want) return name;
  return null;
}

/** The slug of a theme name (`Neon Night` → `neon-night`), for attributes and CSS. */
export function greebleThemeSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-');
}

/**
 * A complete, safe config: the defaults, then `values` through upstream's import rules, then every value checked —
 * a colour that is not `#rrggbb` falls back to the theme's, numbers are clamped to upstream's slider ranges, the
 * interaction is one of its three steps. The canvas never sees a string the page did not pick from this set.
 */
export function greebleConfigOf(values?: unknown): GreebleConfig {
  const config: GreebleConfig = { ...GREEBLE_DEFAULT_CONFIG };
  greebleLoadConfig(config, values);
  const theme = greebleThemeOf(config.colorPreset) ?? 'Default';
  const base = GREEBLE_THEMES[theme];
  const out: GreebleConfig = { ...config, colorPreset: theme };
  for (const key of GREEBLE_COLOR_KEYS) {
    const c = String(config[key] ?? '');
    out[key] = HEX.test(c) ? c.toLowerCase() : base[key];
  }
  const d = GREEBLE_DEFAULT_CONFIG;
  out.glowIntensity = num(config.glowIntensity, 0, 3, d.glowIntensity);
  out.animationSpeed = num(config.animationSpeed, 0, 3, d.animationSpeed);
  out.greeblingDensity = num(config.greeblingDensity, 0.35, 2.5, d.greeblingDensity);
  out.panelSpacing = num(config.panelSpacing, 2, 14, d.panelSpacing);
  out.floatingDensity = num(config.floatingDensity, 0, 2, d.floatingDensity);
  out.seed = Math.round(num(config.seed, 1, 9999, d.seed));
  out.heroPanels = num(config.heroPanels, 0, 0.5, d.heroPanels);
  const i = String(config.interaction ?? '').toLowerCase();
  out.interaction = i === 'off' ? 'Off' : i === 'strong' ? 'Strong' : i === 'subtle' ? 'Subtle' : d.interaction;
  out.idleScan =
    typeof config.idleScan === 'boolean' ? config.idleScan : !/^(false|0|off|no)$/i.test(String(config.idleScan));
  return out;
}

/** Only the keys upstream exports, in its order — what “Copy Config JSON” gives. */
export function greebleSerializableConfig(config: GreebleConfig): GreebleConfig {
  const out = {} as Record<string, unknown>;
  for (const key of GREEBLE_CONFIG_KEYS) out[key] = config[key];
  return out as unknown as GreebleConfig;
}
