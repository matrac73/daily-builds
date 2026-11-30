import { Status } from './validate.js';

/**
 * CSS custom properties that drive the look of a text box. Their defaults
 * live in `styles.css` on `:root`; the app overrides them per field at runtime.
 */
export const VARIABLES = Object.freeze([
  '--field-bg',
  '--field-border',
  '--field-font-size',
  '--field-font-family',
]);

const OVERRIDES = Object.freeze({
  [Status.OK]: Object.freeze({}),
  [Status.WARNING]: Object.freeze({
    '--field-bg': 'lightyellow',
    '--field-border': 'goldenrod',
    '--field-font-size': '1.1rem',
    '--field-font-family': 'Georgia, serif',
  }),
  [Status.ERROR]: Object.freeze({
    '--field-bg': 'mistyrose',
    '--field-border': 'crimson',
    '--field-font-size': '1.1rem',
    '--field-font-family': '"Courier New", monospace',
  }),
});

/**
 * Returns the custom properties to override for a validation status.
 * An empty object means "fall back to the stylesheet defaults".
 *
 * @param {string} status
 * @returns {Readonly<Record<string, string>>}
 */
export function overridesFor(status) {
  const overrides = OVERRIDES[status];
  if (overrides === undefined) {
    throw new RangeError(`Unknown status: ${status}`);
  }
  return overrides;
}

/**
 * Applies a status to an element by setting or removing each custom property
 * on its inline style. Removed properties fall back to the inherited default.
 *
 * @param {{ setProperty(name: string, value: string): void, removeProperty(name: string): void }} style
 *   A `CSSStyleDeclaration` (or anything shaped like one).
 * @param {string} status
 */
export function applyStatus(style, status) {
  const overrides = overridesFor(status);
  for (const name of VARIABLES) {
    if (name in overrides) {
      style.setProperty(name, overrides[name]);
    } else {
      style.removeProperty(name);
    }
  }
}
