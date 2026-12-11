/**
 * Time zone maths built on the platform's IANA database (Intl), no dependencies.
 */

/** Standard / daylight abbreviations for common zones: [standard, daylight?]. */
const ABBREVIATIONS = {
  'Pacific/Honolulu': ['HST'],
  'America/Anchorage': ['AKST', 'AKDT'],
  'America/Los_Angeles': ['PST', 'PDT'],
  'America/Vancouver': ['PST', 'PDT'],
  'America/Phoenix': ['MST'],
  'America/Denver': ['MST', 'MDT'],
  'America/Chicago': ['CST', 'CDT'],
  'America/Mexico_City': ['CST'],
  'America/New_York': ['EST', 'EDT'],
  'America/Toronto': ['EST', 'EDT'],
  'America/Bogota': ['COT'],
  'America/Lima': ['PET'],
  'America/Halifax': ['AST', 'ADT'],
  'America/St_Johns': ['NST', 'NDT'],
  'America/Sao_Paulo': ['BRT'],
  'America/Argentina/Buenos_Aires': ['ART'],
  'America/Santiago': ['CLT', 'CLST'],
  'Atlantic/Reykjavik': ['GMT'],
  'UTC': ['UTC'],
  'Europe/London': ['GMT', 'BST'],
  'Europe/Dublin': ['GMT', 'IST'],
  'Europe/Lisbon': ['WET', 'WEST'],
  'Europe/Paris': ['CET', 'CEST'],
  'Europe/Madrid': ['CET', 'CEST'],
  'Europe/Berlin': ['CET', 'CEST'],
  'Europe/Rome': ['CET', 'CEST'],
  'Europe/Amsterdam': ['CET', 'CEST'],
  'Europe/Brussels': ['CET', 'CEST'],
  'Europe/Zurich': ['CET', 'CEST'],
  'Europe/Stockholm': ['CET', 'CEST'],
  'Europe/Warsaw': ['CET', 'CEST'],
  'Europe/Athens': ['EET', 'EEST'],
  'Europe/Helsinki': ['EET', 'EEST'],
  'Europe/Kyiv': ['EET', 'EEST'],
  'Europe/Bucharest': ['EET', 'EEST'],
  'Europe/Istanbul': ['TRT'],
  'Europe/Moscow': ['MSK'],
  'Africa/Lagos': ['WAT'],
  'Africa/Cairo': ['EET', 'EEST'],
  'Africa/Johannesburg': ['SAST'],
  'Africa/Nairobi': ['EAT'],
  'Asia/Dubai': ['GST'],
  'Asia/Tehran': ['IRST'],
  'Asia/Karachi': ['PKT'],
  'Asia/Kolkata': ['IST'],
  'Asia/Calcutta': ['IST'],
  'Asia/Kathmandu': ['NPT'],
  'Asia/Dhaka': ['BST'],
  'Asia/Bangkok': ['ICT'],
  'Asia/Jakarta': ['WIB'],
  'Asia/Ho_Chi_Minh': ['ICT'],
  'Asia/Shanghai': ['CST'],
  'Asia/Hong_Kong': ['HKT'],
  'Asia/Singapore': ['SGT'],
  'Asia/Manila': ['PHT'],
  'Asia/Seoul': ['KST'],
  'Asia/Tokyo': ['JST'],
  'Australia/Perth': ['AWST'],
  'Australia/Adelaide': ['ACST', 'ACDT'],
  'Australia/Brisbane': ['AEST'],
  'Australia/Sydney': ['AEST', 'AEDT'],
  'Australia/Melbourne': ['AEST', 'AEDT'],
  'Pacific/Auckland': ['NZST', 'NZDT'],
};

const formatterCache = new Map();

function cachedFormatter(kind, zone, options) {
  const key = `${kind}|${zone}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone: zone, ...options });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

function partsOf(formatter, date) {
  return Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
}

/**
 * Returns the canonical spelling of an IANA zone ("europe/paris" → "Europe/Paris"),
 * or null when the platform does not know it.
 */
export function canonicalZone(zone) {
  if (typeof zone !== 'string' || zone.trim() === '') return null;
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: zone.trim() }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export function isValidZone(zone) {
  return canonicalZone(zone) !== null;
}

/** Minutes to add to UTC to get the wall-clock time in `zone` at `date`. */
export function offsetMinutes(zone, date = new Date()) {
  const formatter = cachedFormatter('wall', zone, {
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const p = partsOf(formatter, date);
  const wallClock = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((wallClock - date.getTime()) / 60_000);
}

/** Formats an offset in minutes as "UTC+5:30", "UTC-8" or "UTC±0". */
export function formatOffset(minutes) {
  if (minutes === 0) return 'UTC±0';
  const sign = minutes < 0 ? '-' : '+';
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  return `UTC${sign}${hours}${rest ? `:${String(rest).padStart(2, '0')}` : ''}`;
}

function isDaylightTime(zone, date) {
  const year = date.getUTCFullYear();
  const january = offsetMinutes(zone, new Date(Date.UTC(year, 0, 1)));
  const july = offsetMinutes(zone, new Date(Date.UTC(year, 6, 1)));
  return offsetMinutes(zone, date) > Math.min(january, july);
}

/**
 * Short name of the zone at `date` (e.g. "IST", "CEST"), or null when no
 * well-known abbreviation exists.
 */
export function abbreviation(zone, date = new Date()) {
  const known = ABBREVIATIONS[zone];
  if (known) {
    const [standard, daylight = standard] = known;
    return isDaylightTime(zone, date) ? daylight : standard;
  }
  const formatter = cachedFormatter('name', zone, { timeZoneName: 'short' });
  const name = partsOf(formatter, date).timeZoneName;
  return !name || /^(GMT|UTC)[+-]/.test(name) ? null : name;
}

/** Wall-clock time in `zone` at `date`, e.g. { time: "14:05", weekday: "Fri" }. */
export function localTime(zone, date = new Date()) {
  const formatter = cachedFormatter('clock', zone, {
    hourCycle: 'h23',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  const p = partsOf(formatter, date);
  return { time: `${p.hour}:${p.minute}`, weekday: p.weekday };
}

/** "Asia/Ho_Chi_Minh" → "Ho Chi Minh". */
export function cityOf(zone) {
  return zone.split('/').pop().replaceAll('_', ' ');
}
