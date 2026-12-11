/**
 * The team directory: an immutable list of `{ name, zone }` members.
 */

import { isValidZone } from './timezone.js';

const NAME_PATTERN = /^[\p{L}\p{N}._-]{1,32}$/u;

export const DEFAULT_MEMBERS = Object.freeze([
  { name: 'fred', zone: 'America/Chicago' },
  { name: 'nisha', zone: 'Asia/Kolkata' },
  { name: 'ming', zone: 'Asia/Shanghai' },
  { name: 'sofia', zone: 'Europe/Madrid' },
  { name: 'amara', zone: 'Africa/Lagos' },
  { name: 'kenji', zone: 'Asia/Tokyo' },
  { name: 'lucas', zone: 'America/Sao_Paulo' },
  { name: 'olivia', zone: 'Australia/Sydney' },
  { name: 'noah', zone: 'America/Los_Angeles' },
  { name: 'leilani', zone: 'Pacific/Honolulu' },
]);

/** Case-insensitive lookup by user name (with or without a leading "@"). */
export function findMember(members, name) {
  const key = String(name).replace(/^@+/, '').toLowerCase();
  return members.find((member) => member.name.toLowerCase() === key) ?? null;
}

/**
 * Returns a new list including the member, or an error describing why it was rejected.
 *
 * @returns {{ ok: true, members: object[] } | { ok: false, error: string }}
 */
export function addMember(members, { name, zone }) {
  const cleanName = String(name ?? '').trim().replace(/^@+/, '');
  const cleanZone = String(zone ?? '').trim();

  if (!NAME_PATTERN.test(cleanName)) {
    return { ok: false, error: 'Names use 1–32 letters, digits, dots, dashes or underscores.' };
  }
  if (findMember(members, cleanName)) {
    return { ok: false, error: `@${cleanName} is already in the team.` };
  }
  if (!isValidZone(cleanZone)) {
    return { ok: false, error: `"${cleanZone}" is not a known IANA time zone (e.g. Europe/Paris).` };
  }
  return { ok: true, members: [...members, { name: cleanName, zone: cleanZone }] };
}

export function removeMember(members, name) {
  const target = findMember(members, name);
  return members.filter((member) => member !== target);
}

/**
 * Keeps only well-formed, unique members from untrusted data (e.g. localStorage).
 * Returns null when the data is not a member list at all.
 */
export function sanitizeMembers(value) {
  if (!Array.isArray(value)) return null;
  let members = [];
  for (const entry of value) {
    const result = addMember(members, entry ?? {});
    if (result.ok) members = result.members;
  }
  return members;
}
