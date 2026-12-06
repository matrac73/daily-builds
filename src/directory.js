/**
 * Pure, DOM-free logic for the directory: lookup, search, formatting and
 * keyboard navigation. Everything here is unit-tested with `node --test`.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses "YYYY-MM-DD" into numeric parts, rejecting impossible dates. */
function parseIsoDate(iso) {
  const match = ISO_DATE.exec(iso);
  if (!match) throw new RangeError(`Invalid ISO date: ${iso}`);
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new RangeError(`Invalid ISO date: ${iso}`);
  }
  return { year, month, day };
}

/** Lowercases and strips diacritics so "benoit" matches "Benoît". */
function normalize(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function findPerson(people, id) {
  return people.find((person) => person.id === id) ?? null;
}

/** Returns the people whose name, city or country contains the query. */
export function filterPeople(people, query) {
  const needle = normalize(query.trim());
  if (!needle) return people;
  return people.filter((person) =>
    [person.name, person.city, person.country].some((field) =>
      normalize(field).includes(needle),
    ),
  );
}

/** Splits an address into display lines: street / city, state / country. */
export function formatAddress({ street, city, state, country }) {
  return [street, [city, state].filter(Boolean).join(", "), country].filter(Boolean);
}

/** "1988-03-14" -> "March 14, 1988" (timezone-independent). */
export function formatBirthday(iso, locale = "en-US") {
  const { year, month, day } = parseIsoDate(iso);
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Age in whole years on `today` (a Date read in local time). */
export function ageOn(iso, today = new Date()) {
  const { year, month, day } = parseIsoDate(iso);
  const hadBirthdayThisYear =
    today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);
  return today.getFullYear() - year - (hadBirthdayThisYear ? 0 : 1);
}

/** "Hannah O'Connell" -> "HO" (first and last word, max two letters). */
export function initials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const picked = words.length === 1 ? [words[0]] : [words[0], words.at(-1)];
  return picked.map((word) => word[0].toUpperCase()).join("");
}

/** Stable hue (0-359) derived from a name, used to tint the avatar. */
export function hueFor(name) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) % 360;
  return hash;
}

/** "+1 (303) 555-0142" -> "tel:+13035550142" */
export function telHref(telephone) {
  const digits = telephone.replace(/\D/g, "");
  return `tel:${telephone.trim().startsWith("+") ? "+" : ""}${digits}`;
}

/**
 * Index to focus after a navigation key is pressed in a list of `length`
 * items. Unhandled keys (and empty lists) return `current` unchanged.
 */
export function nextIndex(current, key, length) {
  if (length === 0) return current;
  switch (key) {
    case "ArrowDown":
      return Math.min(current + 1, length - 1);
    case "ArrowUp":
      return Math.max(current - 1, 0);
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return current;
  }
}
