/**
 * The host is a block the wall fills (its own height, or its content's): the canvas sits absolutely behind the
 * slotted content, which keeps the page's type and colour (the base sheet's text styles are handed back to the page).
 * The content layer lets the pointer through to the wall where the page put nothing; the page's own elements take it
 * back. Before the first frame the host shows the theme's background.
 */
export const styles = `
:host { position: relative; display: block; overflow: hidden; min-height: 160px; background: var(--greeble-bg);
  color: inherit; font: inherit; line-height: inherit; letter-spacing: inherit; -webkit-font-smoothing: inherit;
  color-scheme: inherit; }
.ui-root { display: contents; }
.wall { position: absolute; inset: 0; }
.canvas { display: block; width: 100%; height: 100%; }
.content { position: relative; height: 100%; pointer-events: none; }
::slotted(*) { pointer-events: auto; }
`;
