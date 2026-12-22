import { isValidDate, validateSettings } from './validation.js';

// Namespaced: sites hosted in sub-folders share a single localStorage.
export const STORAGE_KEY = 'sports-bracket-generator:tournament';

/** localStorage, or null where privacy settings forbid even reading the property. */
export function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const isScore = (value) => value === null || (Number.isInteger(value) && value >= 0);

const isMatch = (match) =>
  (match.date === '' || isValidDate(match.date)) &&
  match.scores.length === 2 &&
  match.scores.every(isScore);

/** May throw on badly malformed data; `loadTournament` treats that as invalid. */
const isTournament = (data) =>
  data.teams.every((team) => typeof team === 'string') &&
  Object.keys(validateSettings({ ...data, teamCount: data.teams.length })).length === 0 &&
  Object.values(data.matches).every(isMatch);

/** Returns the saved tournament, or null if there is none or it is unusable. */
export function loadTournament(storage) {
  try {
    const data = JSON.parse(storage.getItem(STORAGE_KEY));
    return isTournament(data) ? data : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store data. */
export function saveTournament(storage, tournament) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tournament));
    return true;
  } catch {
    return false;
  }
}

export function clearTournament(storage) {
  storage?.removeItem(STORAGE_KEY);
}
