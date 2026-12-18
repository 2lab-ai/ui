/**
 * @2lab.ai/ui — agent UI Web Components. Importing this module registers every element.
 * Import a single component with `@2lab.ai/ui/<slug>` to register only that one; the icon set is
 * `@2lab.ai/ui/icons`, the light-DOM CSS kit `@2lab.ai/ui/ui-kit.css` (or `kitCss` from `@2lab.ai/ui/kit`). Interface
 * sounds: the policy (`setSound`, `bindSound` …) is exported here and from `@2lab.ai/ui/sound`; the Cuelume player is
 * `@2lab.ai/ui/sound-cuelume` (import it only when the user turns sound on). A server renders the auth card from
 * `@2lab.ai/ui/server` — no element in it, so it loads without a DOM, as ESM or CommonJS.
 */
export * from './components/action-node';
export * from './components/agent-inbox';
export * from './components/agent-island';
export * from './components/agent-queue';
export * from './components/agent-run';
export * from './components/agent-steering';
export * from './components/agent-tree';
export * from './components/ai-answer';
export * from './components/app-bar';
export * from './components/approval-card';
export * from './components/artifact-viewer';
export * from './components/ascii-wake';
export * from './components/auth-card';
export * from './components/bar-chart';
export * from './components/border-beam';
export * from './components/bot-avatar';
export * from './components/breadcrumbs';
export * from './components/choice-form';
export * from './components/compact-breakdown';
export * from './components/composer';
export * from './components/context-window';
export * from './components/conversation';
export * from './components/copy-field';
export * from './components/deck-nav';
export * from './components/dial';
export * from './components/dialog';
export * from './components/disclosure';
export * from './components/distortion-wave';
export * from './components/dock';
export * from './components/dot-grid';
export * from './components/drawer';
export * from './components/elapsed';
export * from './components/episode-log';
export * from './components/file-card';
export * from './components/goal-card';
export * from './components/gooey';
export * from './components/greeble';
export * from './components/greeble-instrument';
export * from './components/greeble-studio';
export * from './components/hovercard';
export * from './components/image-compare';
export * from './components/image-reveal';
export * from './components/knowledge-pages';
export * from './components/line-chart';
export * from './components/log-scroller';
export * from './components/magnetic';
export * from './components/media-grid';
export * from './components/memory-panel';
export * from './components/menu';
export * from './components/metal';
export * from './components/metal-badge';
export * from './components/metal-text';
export * from './components/meter';
export * from './components/model-picker';
export * from './components/mood';
export * from './components/mood-hud';
export * from './components/resource-picker';
export * from './components/segmented';
export * from './components/setting-row';
export * from './components/settings-nav';
export * from './components/slide-confirm';
export * from './components/sparkline';
export * from './components/stat-strip';
export * from './components/status-bar';
export * from './components/step-track';
export * from './components/tabs';
export * from './components/task-plan';
export * from './components/task-runs';
export * from './components/thinking-orb';
export * from './components/timeline';
export * from './components/toaster';
export * from './components/tool-call-card';
export * from './components/tooltip';
export * from './components/voice-glow';
export * from './components/voice-position';
export * from './components/voice-ring';
export * from './components/week-calendar';
export * from './components/work-log';
export * from './components/working';
export { define, prefersReducedMotion, UiElement } from './core/element';
export type { FileKind } from './core/files';
export { FILE_KINDS, fileExt, fileKind, fileKindIcon, fmtBytes } from './core/files';
export { clamp, fmtAgo, fmtClock, fmtDuration, fmtDurationIn, fmtInt, fmtTokens, fmtUsd } from './core/format';
export { attrs, cls, esc, escAttr, safeHref, safeLink, safeSrc } from './core/html';
export type { LinkRenderer } from './core/markdown';
export { markdownHtml, mdDocCss } from './core/markdown';
export type { ModelVendor } from './core/model-mark';
export {
  asModelVendor,
  MODEL_MAKER_COLOR,
  MODEL_VENDORS,
  modelMarkHtml,
  modelMarkSvg,
  modelVendor,
} from './core/model-mark';
export {
  OWNER_BADGE_HUES,
  OWNER_BADGE_ORBIT_MS,
  OWNER_BADGE_ORBITS,
  ownerBadgeCss,
  syncOwnerBadgeOrbit,
} from './core/owner-badge';
export type { PopAlign, PopPlace, PopRect, PopSide } from './core/popover';
export { parsePlacement, placePopover } from './core/popover';
export type { Design } from './core/tokens';
export { baseCss, DARK, DESIGNS, designById, LIGHT, SHARED, tokensCss } from './core/tokens';
export * from './icons';
export * from './kit';
export * from './sound';
