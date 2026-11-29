/** The theme model: colour roles, presets, validation, accessibility checks, sharing. */
import { parseHex, toHex, normalizeHex, contrastRatio, rgbToHsl, hslToRgb } from './color.js';
import { VISIONS, simulate } from './colorblind.js';
import { warmFactors } from '../../night-light-extension/nightlight.js';

export const NAME_MAX_LENGTH = 45;

export const ROLES = Object.freeze([
  { id: 'frame', label: 'Window frame', hint: 'Title bar and the strip behind the tabs' },
  { id: 'frameText', label: 'Inactive tab text', hint: 'Titles of background tabs' },
  { id: 'toolbar', label: 'Toolbar', hint: 'Active tab, toolbar and bookmarks bar' },
  { id: 'toolbarText', label: 'Toolbar text', hint: 'Active tab title, bookmarks and icons' },
  { id: 'omnibox', label: 'Address bar', hint: 'Background of the address field' },
  { id: 'omniboxText', label: 'Address bar text', hint: 'The URL you type' },
  { id: 'ntpBackground', label: 'New tab page', hint: 'Background of the new tab page' },
  { id: 'ntpText', label: 'New tab text', hint: 'Text on the new tab page' },
  { id: 'accent', label: 'Accent', hint: 'Links and the focus highlight' },
]);

/** Foreground/background combinations that must stay readable. */
export const PAIRS = Object.freeze([
  { id: 'frame', label: 'Inactive tabs', fg: 'frameText', bg: 'frame' },
  { id: 'toolbar', label: 'Toolbar', fg: 'toolbarText', bg: 'toolbar' },
  { id: 'omnibox', label: 'Address bar', fg: 'omniboxText', bg: 'omnibox' },
  { id: 'ntp', label: 'New tab text', fg: 'ntpText', bg: 'ntpBackground' },
  { id: 'link', label: 'New tab links', fg: 'accent', bg: 'ntpBackground' },
]);

const preset = (name, ...hexes) =>
  Object.freeze({
    name,
    colors: Object.freeze(Object.fromEntries(ROLES.map((role, i) => [role.id, hexes[i]]))),
  });

// Colour order follows ROLES.
export const PRESETS = Object.freeze([
  preset('Midnight Ink', '#14161f', '#a9b1c6', '#232738', '#e6e9f2', '#14161f', '#e6e9f2', '#1a1c28', '#d5d9e6', '#7aa2f7'),
  preset('Paper', '#d9dce3', '#3a4150', '#f6f7f9', '#1d222c', '#ffffff', '#1d222c', '#ffffff', '#1d222c', '#0b5fd0'),
  preset('Okabe Blue', '#003a5c', '#cfe6f5', '#0072b2', '#ffffff', '#ffffff', '#10212b', '#06202f', '#eaf4fa', '#e69f00'),
  preset('High Contrast', '#000000', '#ffffff', '#1a1a1a', '#ffffff', '#000000', '#ffff00', '#000000', '#ffffff', '#ffd500'),
  preset('Ember', '#1f1410', '#d9b9a3', '#33221a', '#f5e3d3', '#1f1410', '#f5e3d3', '#261913', '#edd6c4', '#ff9d5c'),
  preset('Sage', '#c9d6c3', '#2d3b2a', '#eef3ea', '#1c2619', '#ffffff', '#1c2619', '#f7faf5', '#1c2619', '#1f6b3a'),
]);

export const DEFAULT_THEME = PRESETS[0];

/** Builds a valid theme from untrusted input, falling back to the default per field. */
export function normalizeTheme(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const colors = input.colors && typeof input.colors === 'object' ? input.colors : {};
  return {
    name: typeof input.name === 'string' ? input.name.slice(0, NAME_MAX_LENGTH) : DEFAULT_THEME.name,
    colors: Object.fromEntries(
      ROLES.map(({ id }) => [id, normalizeHex(colors[id]) ?? DEFAULT_THEME.colors[id]]),
    ),
  };
}

const mapColors = (theme, fn) => ({
  ...theme,
  colors: Object.fromEntries(
    Object.entries(theme.colors).map(([id, hex]) => [id, toHex(fn(parseHex(hex)))]),
  ),
});

/** The theme as seen with the given vision type. */
export function simulateTheme(theme, vision) {
  return mapColors(theme, (rgb) => simulate(rgb, vision));
}

/** The theme with a warm night-light filter baked into every colour. */
export function warmTheme(theme, intensity) {
  const factors = warmFactors(intensity);
  return mapColors(theme, (rgb) => rgb.map((channel, i) => channel * factors[i]));
}

function contrastByVision(fgHex, bgHex) {
  const fg = parseHex(fgHex);
  const bg = parseHex(bgHex);
  return Object.fromEntries(
    VISIONS.map(({ id }) => [id, contrastRatio(simulate(fg, id), simulate(bg, id))]),
  );
}

/** Lowest contrast ratio of the pair across every simulated vision type. */
export function worstContrast(fgHex, bgHex) {
  return Math.min(...Object.values(contrastByVision(fgHex, bgHex)));
}

/** WCAG conformance level for body text at the given ratio. */
export function contrastLevel(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'Large text';
  return 'Fail';
}

/** Contrast of every text/background pair, per vision type and worst case. */
export function contrastReport(theme) {
  return PAIRS.map((pair) => {
    const ratios = contrastByVision(theme.colors[pair.fg], theme.colors[pair.bg]);
    return { ...pair, ratios, worst: Math.min(...Object.values(ratios)) };
  });
}

/**
 * Finds the smallest lightness change to `fgHex` that reaches `target`
 * contrast against `bgHex` for every vision type. Hue and saturation are
 * kept; if the target is unreachable the best candidate is returned.
 */
function nudgeForContrast(fgHex, bgHex, target) {
  const [h, s, l] = rgbToHsl(parseHex(fgHex));
  let best = { hex: fgHex, ratio: worstContrast(fgHex, bgHex) };
  for (let step = 1; step <= 100; step++) {
    for (const direction of [1, -1]) {
      const lightness = l + (direction * step) / 100;
      if (lightness < 0 || lightness > 1) continue;
      const hex = toHex(hslToRgb([h, s, lightness]));
      const ratio = worstContrast(hex, bgHex);
      if (ratio >= target) return hex;
      if (ratio > best.ratio) best = { hex, ratio };
    }
  }
  return best.hex;
}

/** Adjusts text colours so every pair reaches `target` for all vision types. */
export function fixContrast(theme, target = 4.5) {
  const colors = { ...theme.colors };
  for (const { fg, bg } of PAIRS) {
    if (worstContrast(colors[fg], colors[bg]) < target) {
      colors[fg] = nudgeForContrast(colors[fg], colors[bg], target);
    }
  }
  return { ...theme, colors };
}

/** Compact URL-safe encoding: nine hex colours followed by the name. */
export function encodeTheme(theme) {
  const hexes = ROLES.map(({ id }) => theme.colors[id].slice(1)).join('');
  return `${hexes}.${encodeURIComponent(theme.name)}`;
}

/** Reverses `encodeTheme`. Returns `null` for anything malformed. */
export function decodeTheme(encoded) {
  const match = new RegExp(`^((?:[0-9a-f]{6}){${ROLES.length}})\\.(.*)$`, 'i').exec(String(encoded));
  if (!match) return null;
  let name;
  try {
    name = decodeURIComponent(match[2]);
  } catch {
    return null;
  }
  const colors = Object.fromEntries(
    ROLES.map(({ id }, i) => [id, `#${match[1].slice(i * 6, i * 6 + 6)}`]),
  );
  return normalizeTheme({ name, colors });
}
