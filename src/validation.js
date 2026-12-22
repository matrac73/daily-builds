export const MIN_TEAMS = 2;
export const MAX_TEAMS = 64;

/** True for a YYYY-MM-DD string naming a day that exists. */
export function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Some engines roll 30 February over to March instead of rejecting it.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function teamCountError(count) {
  if (!Number.isInteger(count)) return 'Enter a whole number of teams.';
  if (count < MIN_TEAMS || count > MAX_TEAMS) {
    return `Enter between ${MIN_TEAMS} and ${MAX_TEAMS} teams.`;
  }
  if (count % 2 !== 0) return `${count} is odd. Try ${count - 1} or ${count + 1} teams.`;
  return null;
}

/** Returns a message per invalid field; an empty object means all is well. */
export function validateSettings({ name, startDate, endDate, teamCount }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Enter a tournament name.';
  if (!isValidDate(startDate)) errors.startDate = 'Enter a valid start date.';
  if (!isValidDate(endDate)) errors.endDate = 'Enter a valid end date.';
  else if (!errors.startDate && endDate < startDate) {
    errors.endDate = 'The end date is before the start date.';
  }
  const countError = teamCountError(teamCount);
  if (countError) errors.teamCount = countError;
  return errors;
}

/** Converts a score field to a non-negative integer, or null if it isn't one. */
export function parseScore(text) {
  return /^\d{1,4}$/.test(text.trim()) ? Number(text) : null;
}

/** The problem to flag on a match card, or null. */
export function matchWarning({ startDate, endDate }, { tied, date }) {
  if (tied) return 'Tied: add tie-break';
  if (date && (date < startDate || date > endDate)) return 'Outside event dates';
  return null;
}
