/**
 * Upstream's Customize drawer on the dashboard tokens: a raised card, a three-tab row, pages of step buttons with
 * their small diagrams (pressed = the raised chip, ink text), theme tiles with a palette swatch, a footer of actions
 * with one ink primary. The panel scrolls inside when its host is short.
 */
export const styles = `
:host { display: block; width: 300px; max-width: 100%; }
.studio { display: flex; flex-direction: column; gap: 12px; padding: 12px; border-radius: 14px;
  background: var(--ib-card); box-shadow: 0 0 0 1px var(--ib-card-border), var(--ib-shadow-raised); color: var(--ib-text);
  font-size: 13px; max-height: 100%; overflow: auto; }
.tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px; padding: 3px; border-radius: 10px;
  background: var(--ib-seg); box-shadow: inset 0 0 0 1px var(--ib-card-border); }
.tab { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 30px; padding: 0 8px;
  border: 0; border-radius: 8px; background: none; color: var(--ib-muted); font-size: 12.5px; font-weight: 500;
  transition: color var(--dur-press) ease, background-color var(--dur-press) ease; }
.tab svg { width: 14px; height: 14px; flex: none; }
.tab[aria-selected="true"] { background: var(--ib-seg-on); color: var(--ib-text);
  box-shadow: 0 0 0 1px var(--ib-card-border), var(--ib-shadow); }
.tab:focus-visible, .step:focus-visible, .theme:focus-visible, .toggle:focus-visible, .act:focus-visible {
  outline: 2px solid var(--border-focus); outline-offset: -2px; }
.page { display: flex; flex-direction: column; gap: 14px; }
.page[hidden] { display: none; }
.group { display: flex; flex-direction: column; gap: 6px; margin: 0; }
.group h3 { margin: 0; font-size: 12px; font-weight: 500; color: var(--ib-muted); }
.steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.step, .theme, .toggle { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 6px 8px; border: 0;
  border-radius: 9px; background: var(--ib-seg); color: var(--ib-muted); text-align: left; font-size: 12.5px;
  box-shadow: inset 0 0 0 1px var(--ib-card-border);
  transition: color var(--dur-press) ease, background-color var(--dur-press) ease, transform var(--dur-press) var(--ease-out); }
.step { flex-direction: column; justify-content: center; gap: 6px; padding: 8px 6px; text-align: center; }
.step svg { width: 40px; height: 20px; opacity: 0.75; }
.step[aria-pressed="true"], .theme[aria-pressed="true"], .toggle[aria-pressed="true"] { background: var(--ib-seg-on);
  color: var(--ib-text); box-shadow: 0 0 0 1px var(--text), var(--ib-shadow); }
.step[aria-pressed="true"] svg { opacity: 1; }
.step:active, .theme:active, .toggle:active, .act:active:not(:disabled) { transform: scale(0.97); }
.themes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.theme span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.swatch { position: relative; flex: none; display: inline-grid; grid-template-columns: repeat(3, 4px); gap: 2px;
  align-content: center; justify-content: center; width: 26px; height: 20px; border-radius: 5px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 18%, transparent); }
.swatch i { display: block; width: 4px; height: 12px; border-radius: 1px; }
.toggles { display: flex; flex-direction: column; gap: 6px; }
.toggle .dot { flex: none; width: 14px; height: 14px; border-radius: 50%;
  box-shadow: inset 0 0 0 1.5px currentColor; }
.toggle[aria-pressed="true"] .dot { background: var(--text); box-shadow: inset 0 0 0 1.5px var(--text); }
.foot { display: grid; grid-template-columns: auto auto 1fr; gap: 6px; }
.act { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 0 10px;
  border: 0; border-radius: 9px; background: var(--ib-seg); color: var(--ib-text); font-size: 13px; font-weight: 500;
  box-shadow: inset 0 0 0 1px var(--ib-card-border);
  transition: background-color var(--dur-press) ease, transform var(--dur-press) var(--ease-out); }
.act svg { width: 14px; height: 14px; flex: none; }
.act.is-primary { background: var(--text); color: var(--bg); box-shadow: none; }
.act:disabled { opacity: 0.45; cursor: not-allowed; }
.status { margin: 0; min-height: 1em; font-size: 12px; color: var(--ib-muted); }
.status:empty { display: none; }
.fallback { width: 100%; min-height: 60px; padding: 8px; border: 0; border-radius: 8px; resize: vertical;
  background: var(--ib-seg); color: var(--ib-text); font-family: var(--mono); font-size: 11.5px;
  box-shadow: inset 0 0 0 1px var(--ib-card-border); }
.license { margin: 0; font-size: 11.5px; color: var(--ib-muted); text-align: center; }
.license a { color: inherit; text-decoration: underline; text-decoration-color: color-mix(in srgb, currentColor 50%, transparent);
  text-underline-offset: 2px; }
.license a:hover, .license a:focus-visible { color: var(--ib-text); }
@media (hover: hover) and (pointer: fine) {
  .tab:hover, .step:hover, .theme:hover, .toggle:hover { color: var(--ib-text); }
  .act:not(.is-primary):not(:disabled):hover { background: var(--ib-seg-on); }
}
@media (pointer: coarse), (max-width: 639px) {
  .tab, .step, .theme, .toggle, .act { min-height: 44px; }
}
`;
