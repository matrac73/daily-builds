/** Application state: one observable object, persisted to localStorage. */
import { normalizeTheme, decodeTheme } from './core/theme.js';
import { VISIONS } from './core/colorblind.js';
import { normalizeSettings } from '../night-light-extension/nightlight.js';

const STORAGE_KEY = 'themewright:v1';
const SHARE_PREFIX = '#t=';

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function initialState() {
  const saved = readSaved();
  const shared = location.hash.startsWith(SHARE_PREFIX)
    ? decodeTheme(location.hash.slice(SHARE_PREFIX.length))
    : null;
  return {
    theme: shared ?? normalizeTheme(saved.theme),
    vision: VISIONS.some(({ id }) => id === saved.vision) ? saved.vision : 'normal',
    night: normalizeSettings(saved.night),
    bakeNight: saved.bakeNight === true,
  };
}

class Store extends EventTarget {
  state = initialState();

  update(patch) {
    this.state = { ...this.state, ...patch };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Storage may be full or blocked; the app still works for this session.
    }
    this.dispatchEvent(new Event('change'));
  }

  setTheme(theme) {
    this.update({ theme: normalizeTheme(theme) });
  }

  /** Calls `listener(state)` now and after every change. Returns an unsubscribe function. */
  subscribe(listener) {
    const handler = () => listener(this.state);
    this.addEventListener('change', handler);
    handler();
    return () => this.removeEventListener('change', handler);
  }
}

export const store = new Store();

/** Link that opens the app with `encoded` (see `encodeTheme`) preloaded. */
export function shareUrl(encoded) {
  const url = new URL(location.href);
  url.hash = SHARE_PREFIX + encoded;
  return url.href;
}
