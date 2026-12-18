// Runtime smoke test against the installed package: each element subpath registers its element(s); the icon
// set and the kit load and return their strings; the server entry loads (as ESM here — smoke.cjs requires it) and
// defines no element.
import { Window } from 'happy-dom';

const w = new Window();
// Expose the window's globals (classes as-is, methods bound) the way a browser page sees them.
for (const key of Object.getOwnPropertyNames(w)) {
  if (key in globalThis) continue;
  const value = w[key];
  globalThis[key] = typeof value === 'function' && !/^[A-Z]/.test(key) ? value.bind(w) : value;
}
Object.assign(globalThis, { window: w, document: w.document });

const slugs = [
  'agent-run',
  'agent-inbox',
  'agent-steering',
  'agent-tree',
  'ai-answer',
  'approval-card',
  'agent-queue',
  'context-window',
  'compact-breakdown',
  'memory-panel',
  'model-picker',
  'tool-call-card',
  'toaster',
  'segmented',
  'resource-picker',
  'tabs',
  'menu',
  'tooltip',
  'hovercard',
  'dialog',
  'drawer',
  'disclosure',
  'app-bar',
  'stat-strip',
  'bar-chart',
  'file-card',
  'artifact-viewer',
  'composer',
  'log-scroller',
  'goal-card',
  'choice-form',
  'task-plan',
  'task-runs',
  'status-bar',
  'deck-nav',
  'conversation',
  'work-log',
  'setting-row',
  'settings-nav',
  'knowledge-pages',
  'episode-log',
  'auth-card',
  'elapsed',
  'media-grid',
  'meter',
  'breadcrumbs',
  'agent-island',
  'step-track',
  'action-node',
  'image-compare',
  'slide-confirm',
  'ascii-wake',
  'working',
  'copy-field',
  'dock',
  'dial',
  'line-chart',
  'sparkline',
  'dot-grid',
  'timeline',
  'week-calendar',
  'distortion-wave',
  'border-beam',
  'thinking-orb',
  'bot-avatar',
  'gooey',
  'magnetic',
  'metal',
  'metal-text',
  'metal-badge',
  'image-reveal',
  'voice-glow',
  'voice-ring',
  'voice-position',
  'mood',
  'mood-hud',
  'greeble',
  'greeble-instrument',
  'greeble-studio',
];
// Subpaths that register more than their own tag.
const extra = {
  'tool-call-card': ['ui-tool-call-group'],
  conversation: ['ui-log-scroller', 'ui-ai-answer'],
  'work-log': ['ui-log-scroller', 'ui-tool-call-card', 'ui-tool-call-group'],
  dial: ['ui-meter'],
  gooey: ['ui-gooey-item'],
};
const missing = [];
for (const slug of slugs) {
  await import(`@2lab.ai/ui/${slug}`);
  for (const tag of [`ui-${slug}`, ...(extra[slug] ?? [])]) if (!customElements.get(tag)) missing.push(tag);
}
await import('@2lab.ai/ui');
const el = document.createElement('ui-context-window');
document.body.append(el);
el.data = { window: 1_000_000, autoCompactAt: 750_000, parts: { cacheRead: 272_300, output: 10 } };
el.renderNow();
const cb = document.createElement('ui-compact-breakdown');
document.body.append(cb);
cb.data = { title: 'Spend by model', unit: 'usd', parts: [{ key: 'opus', label: 'claude-opus-4-7', value: 12.5 }] };
cb.renderNow();
const rendered =
  (el.shadowRoot?.innerHTML ?? '').length > 0 &&
  (cb.shadowRoot?.querySelector('.cb-item')?.textContent ?? '').includes('$12.50');
if (missing.length || !rendered) {
  console.error(`register: missing=[${missing.join(',')}] rendered=${rendered}`);
  process.exit(1);
}
const at = document.createElement('ui-agent-tree');
document.body.append(at);
at.data = {
  nodes: [
    { id: 'm', name: 'Main', status: 'running' },
    { id: 'a', parentId: 'm', name: 'A1', status: 'done' },
  ],
  now: 1,
};
at.renderNow();
if (at.shadowRoot?.querySelectorAll('[role="treeitem"]').length !== 2) {
  console.error('register: <ui-agent-tree> did not render its two agents');
  process.exit(1);
}
const fc = document.createElement('ui-file-card');
document.body.append(fc);
fc.data = { id: 'f', name: 'report.md', size: 2048 };
fc.renderNow();
if (!(fc.shadowRoot?.querySelector('.fc-name')?.textContent ?? '').includes('report.md')) {
  console.error('register: <ui-file-card> did not render its name');
  process.exit(1);
}
const { icon } = await import('@2lab.ai/ui/icons');
const { kitCss } = await import('@2lab.ai/ui/kit');
if (!icon('gear').startsWith('<svg') || !kitCss.includes('.ui-btn')) {
  console.error('register: @2lab.ai/ui/icons or @2lab.ai/ui/kit did not load');
  process.exit(1);
}
// Sound: silent and harmless without Web Audio (happy-dom has none) — setSound + a cue + bindSound never throw, and
// the root and the subpath share one page-wide setting.
const sound = await import('@2lab.ai/ui/sound');
const { cuelumeSound, unlockSound } = await import('@2lab.ai/ui/sound-cuelume');
const root = await import('@2lab.ai/ui');
sound.setSound({ player: cuelumeSound, enabled: true });
root.playSound('tap');
const unbind = sound.bindSound(document);
unbind();
const unlocked = await unlockSound();
if (!root.soundSettings().enabled || root.soundSettings().player !== cuelumeSound || unlocked !== false) {
  console.error('register: @2lab.ai/ui/sound did not share its setting with the root, or unlock claimed audio');
  process.exit(1);
}
// The server entry beside the elements: the same auth card markup, and nothing defined by it.
const server = await import('@2lab.ai/ui/server');
const { authCardHtml } = await import('@2lab.ai/ui/auth-card');
const authData = { title: 'Sign in', providers: [{ id: 'sso', label: 'Continue', href: '/auth/sso' }] };
if (
  server.UiAuthCard !== undefined ||
  server.authCardHtml(authData) !== authCardHtml(authData) ||
  !server.authCardCss.includes('.ac-card')
) {
  console.error('register: @2lab.ai/ui/server did not load, renders differently from auth-card, or defines an element');
  process.exit(1);
}
const tags = new Set([...slugs.map((s) => `ui-${s}`), ...Object.values(extra).flat()]).size;
console.log(
  `register: ${tags} elements defined from ${slugs.length} subpaths; <ui-context-window>, <ui-compact-breakdown>, <ui-agent-tree> and <ui-file-card> rendered; icons, kit, sound and server load`,
);
