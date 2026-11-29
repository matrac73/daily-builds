/**
 * Night-light logic shared by the extension and the Themewright web app.
 * Dependency-free so the extension folder stays self-contained.
 */

export const MODES = Object.freeze(['auto', 'on', 'off']);

export const DEFAULT_SETTINGS = Object.freeze({
  mode: 'auto',
  start: '20:00',
  end: '07:00',
  intensity: 0.5,
});

/** Parses `HH:MM` (24h) into minutes since midnight, or `null`. */
export function parseTime(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value));
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Fills in defaults and discards invalid values. */
export function normalizeSettings(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const intensity = Number(input.intensity);
  return {
    mode: MODES.includes(input.mode) ? input.mode : DEFAULT_SETTINGS.mode,
    start: parseTime(input.start) === null ? DEFAULT_SETTINGS.start : input.start,
    end: parseTime(input.end) === null ? DEFAULT_SETTINGS.end : input.end,
    intensity: Number.isFinite(intensity)
      ? Math.min(1, Math.max(0.1, intensity))
      : DEFAULT_SETTINGS.intensity,
  };
}

/** True when `date` (local time) falls in `[start, end)`; the range may cross midnight. */
export function isWithinSchedule(start, end, date) {
  const from = parseTime(start);
  const until = parseTime(end);
  if (from === null || until === null || from === until) return false;
  const now = date.getHours() * 60 + date.getMinutes();
  return from < until ? now >= from && now < until : now >= from || now < until;
}

/** Whether the filter should be showing right now. */
export function isActive(settings, date) {
  if (settings.mode === 'on') return true;
  if (settings.mode === 'off') return false;
  return isWithinSchedule(settings.start, settings.end, date);
}

/**
 * Per-channel multipliers for a warm (low-blue) filter.
 * Red is untouched, green is trimmed a little, blue a lot.
 */
export function warmFactors(intensity) {
  const t = Math.min(1, Math.max(0, intensity));
  return [1, 1 - 0.3 * t, 1 - 0.7 * t];
}

/** CSS colour for a `mix-blend-mode: multiply` overlay producing `warmFactors`. */
export function overlayColor(intensity) {
  const [r, g, b] = warmFactors(intensity).map((factor) => Math.round(factor * 255));
  return `rgb(${r}, ${g}, ${b})`;
}

/** One-line, human-readable description of the current state. */
export function statusText(settings, date) {
  if (settings.mode === 'on') return 'On — filtering blue light until you switch it off.';
  if (settings.mode === 'off') return 'Off — the schedule is paused.';
  return isActive(settings, date)
    ? `On — scheduled until ${settings.end}.`
    : `Off — turns on automatically at ${settings.start}.`;
}
