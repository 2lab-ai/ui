/**
 * After the wall's sheet: an instrument is an inline box, 160 × 120 by default (the page's own width and height on
 * the element win). Nothing is slotted into it.
 */
export const styles = `
:host { display: inline-block; vertical-align: middle; width: 160px; height: 120px; min-height: 0; }
.content { display: none; }
`;
