/** Turns a theme into installable browser theme packages. */
import { parseHex } from './color.js';

export const TARGETS = Object.freeze([
  { id: 'chrome', label: 'Chrome / Edge / Brave' },
  { id: 'firefox', label: 'Firefox' },
]);

const displayName = (theme) => theme.name.trim() || 'Untitled theme';

/** Lowercase ASCII identifier safe for file names and extension ids. */
export function slugify(name) {
  const slug = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'theme';
}

/** Manifest V3 theme for Chromium browsers; colours are `[r, g, b]` arrays. */
export function chromeManifest(theme) {
  const c = Object.fromEntries(Object.entries(theme.colors).map(([id, hex]) => [id, parseHex(hex)]));
  return {
    manifest_version: 3,
    name: displayName(theme),
    version: '1.0.0',
    description: 'Made with Themewright.',
    theme: {
      colors: {
        frame: c.frame,
        frame_inactive: c.frame,
        tab_background_text: c.frameText,
        toolbar: c.toolbar,
        tab_text: c.toolbarText,
        toolbar_text: c.toolbarText,
        bookmark_text: c.toolbarText,
        toolbar_button_icon: c.toolbarText,
        omnibox_background: c.omnibox,
        omnibox_text: c.omniboxText,
        ntp_background: c.ntpBackground,
        ntp_text: c.ntpText,
        ntp_link: c.accent,
      },
    },
  };
}

/** Static WebExtension theme for Firefox; colours are CSS strings. */
export function firefoxManifest(theme) {
  const c = theme.colors;
  return {
    manifest_version: 2,
    name: displayName(theme),
    version: '1.0.0',
    description: 'Made with Themewright.',
    browser_specific_settings: { gecko: { id: `${slugify(displayName(theme))}@themewright` } },
    theme: {
      colors: {
        frame: c.frame,
        tab_background_text: c.frameText,
        toolbar: c.toolbar,
        tab_selected: c.toolbar,
        tab_text: c.toolbarText,
        toolbar_text: c.toolbarText,
        bookmark_text: c.toolbarText,
        icons: c.toolbarText,
        popup: c.toolbar,
        popup_text: c.toolbarText,
        toolbar_field: c.omnibox,
        toolbar_field_text: c.omniboxText,
        toolbar_field_border_focus: c.accent,
        tab_line: c.accent,
        ntp_background: c.ntpBackground,
        ntp_text: c.ntpText,
      },
    },
  };
}

export function buildManifest(theme, target) {
  return target === 'firefox' ? firefoxManifest(theme) : chromeManifest(theme);
}

/** Pretty-printed manifest, with RGB triplets kept on one line. */
export function manifestJson(theme, target) {
  const json = JSON.stringify(buildManifest(theme, target), null, 2);
  return json.replace(/\[\s+(\d+),\s+(\d+),\s+(\d+)\s+\]/g, '[$1, $2, $3]') + '\n';
}

/** Archive name and file list for a ready-to-install theme. */
export function themePackage(theme, target) {
  return {
    filename: `${slugify(displayName(theme))}-${target}-theme.zip`,
    files: [{ name: 'manifest.json', data: manifestJson(theme, target) }],
  };
}
