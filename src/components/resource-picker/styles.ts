export const styles = `
:host { min-width: 0; overflow-wrap: anywhere; }
.rp-title { font-size: 14px; font-weight: 600; line-height: 1.4; margin-block-end: 8px; }
.rp-search { position: relative; margin-block-end: 8px; }
.rp-search svg { position: absolute; inset-inline-start: 10px; top: 50%; translate: 0 -50%; pointer-events: none; color: var(--text-secondary); }
.rp-search input {
  width: 100%; min-width: 0; min-height: 36px; padding-block: 6px; padding-inline: 33px 10px;
  border: 1px solid var(--border); border-radius: 8px; background: var(--surface-raised);
  font-size: 13px; appearance: none;
}
.rp-search input::placeholder { color: var(--text-tertiary); opacity: 1; }
.rp-search input:focus { border-color: var(--border-focus); }
.rp-results {
  --rp-max: min(22rem, 45dvh);
  max-height: var(--rp-max); min-height: min(var(--rp-height, 0px), var(--rp-max)); overflow-y: auto;
  overscroll-behavior: contain; scrollbar-width: thin; scroll-padding: 4px;
}
.rp-group + .rp-group { margin-block-start: 8px; padding-block-start: 8px; border-block-start: 1px solid var(--border); }
.rp-heading { padding: 4px 10px; color: var(--text-secondary); font-size: 12px; font-weight: 600; }
.rp-row {
  display: grid; grid-template-columns: 16px minmax(0, 1fr) auto; gap: 10px; align-items: center;
  min-height: 44px; cursor: pointer; padding: 9px 10px; border-radius: 8px;
  transition: background-color var(--dur-press) var(--ease-out);
}
.rp-row input { margin: 0; width: 16px; height: 16px; cursor: inherit; accent-color: var(--accent); }
.rp-copy { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; font-size: 14px; font-weight: 500; line-height: 1.4; }
.rp-detail, .rp-empty { color: var(--text-secondary); font-size: 13px; font-weight: 400; line-height: 1.45; }
.rp-empty { padding: 10px; }
.rp-row:has(:checked) { background: color-mix(in srgb, var(--accent) 9%, var(--surface)); }
.rp-row:has(:checked) .rp-copy { font-weight: 600; }
.rp-row:has(:disabled) { color: var(--text-tertiary); cursor: not-allowed; }
.rp-row:has(:focus-visible) { outline: 2px solid var(--border-focus); outline-offset: -2px; }
.rp-row input:focus-visible { outline: none; }
@media (hover: hover) and (pointer: fine) {
  .rp-row:has(:enabled:not(:checked)):hover { background: var(--surface-raised); }
}
@media (pointer: coarse), (max-width: 639px) {
  .rp-search input { min-height: 44px; font-size: 16px; }
}
`;
