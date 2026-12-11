/**
 * Persists the team directory in localStorage, falling back to the demo team.
 */

import { DEFAULT_MEMBERS, sanitizeMembers } from './core/directory.js';

const KEY = 'tz-slackbot:members';

export function loadMembers() {
  try {
    return sanitizeMembers(JSON.parse(localStorage.getItem(KEY))) ?? [...DEFAULT_MEMBERS];
  } catch {
    return [...DEFAULT_MEMBERS];
  }
}

export function saveMembers(members) {
  try {
    localStorage.setItem(KEY, JSON.stringify(members));
  } catch {
    // Storage may be unavailable (private mode, quota): the app still works for the session.
  }
}
