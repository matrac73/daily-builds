/**
 * The TZ bot: takes the raw text of a message and produces a reply.
 */

import { buildChart } from './chart.js';
import { parseCommand } from './command.js';
import { findMember } from './directory.js';
import { canonicalZone, cityOf } from './timezone.js';

/** 810 → "13h 30m", 300 → "5h". */
export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours}h`, rest && `${rest}m`].filter(Boolean).join(' ') || '0h';
}

function summarize({ rows, spreadMinutes }) {
  if (rows.length === 1) {
    const [row] = rows;
    const zoneName = row.abbreviation ? `${row.abbreviation}, ${row.offsetLabel}` : row.offsetLabel;
    return `${row.label} is on ${zoneName} — it's ${row.weekday} ${row.time} there.`;
  }
  if (spreadMinutes === 0) {
    return `All ${rows.length} share the same offset (${rows[0].offsetLabel}).`;
  }
  const sorted = [...rows].sort((a, b) => a.offsetMinutes - b.offsetMinutes);
  return `${rows.length} people spread across ${formatDuration(spreadMinutes)}, from ${sorted[0].offsetLabel} to ${sorted.at(-1).offsetLabel}.`;
}

/**
 * Resolves each requested name to a team member or, failing that, to an IANA
 * zone typed directly (e.g. `/tz Europe/Paris`).
 */
function resolve({ names, everyone }, members) {
  const entries = new Map();
  const missing = [];
  const add = (label, zone) => entries.set(label.toLowerCase(), { label, zone });

  if (everyone) {
    for (const member of members) add(`@${member.name}`, member.zone);
  }
  for (const name of names) {
    const member = findMember(members, name);
    const zone = member ? null : canonicalZone(name);
    if (member) add(`@${member.name}`, member.zone);
    else if (zone) add(cityOf(zone), zone);
    else missing.push(name);
  }
  return { entries: [...entries.values()], missing };
}

/**
 * @param {string} input raw message text
 * @param {{ name: string, zone: string }[]} members the team directory
 * @param {{ date?: Date, viewerZone?: string }} [options]
 * @returns {{ ok: true, chart: object, summary: string, missing: string[] } | { ok: false, error: string }}
 */
export function runCommand(input, members, options = {}) {
  const command = parseCommand(input);
  if (!command.ok) return command;

  const { entries, missing } = resolve(command, members);
  if (entries.length === 0) {
    const error = missing.length
      ? `I couldn't find ${missing.map((name) => `@${name}`).join(', ')} in the team directory.`
      : 'The team directory is empty — add someone first.';
    return { ok: false, error };
  }

  const chart = buildChart(entries, options);
  return { ok: true, chart, summary: summarize(chart), missing };
}
