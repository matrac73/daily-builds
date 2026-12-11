/**
 * Turns a list of people into the data model of the stacked time zone chart.
 */

import { abbreviation, formatOffset, localTime, offsetMinutes } from './timezone.js';

export const MIN_OFFSET = -12;
export const MAX_OFFSET = 14;

/** Whole-hour UTC offsets shown as chart columns: -12 … +14. */
export const COLUMNS = Object.freeze(
  Array.from({ length: MAX_OFFSET - MIN_OFFSET + 1 }, (_, index) => MIN_OFFSET + index),
);

/** "+3", "-12" or "0". */
export function columnLabel(column) {
  return column > 0 ? `+${column}` : String(column);
}

/**
 * Splits an offset into the column it starts in and how far (0–1) it sits
 * towards the next one, so that UTC+5:30 lands halfway between +5 and +6.
 */
export function placeOffset(minutes) {
  const column = Math.floor(minutes / 60);
  return { column, shift: (minutes - column * 60) / 60 };
}

/**
 * @param {{ label: string, zone: string }[]} entries
 * @param {{ date?: Date, viewerZone?: string }} [options]
 */
export function buildChart(entries, { date = new Date(), viewerZone } = {}) {
  const rows = entries.map(({ label, zone }) => {
    const minutes = offsetMinutes(zone, date);
    return {
      label,
      zone,
      offsetMinutes: minutes,
      offsetLabel: formatOffset(minutes),
      abbreviation: abbreviation(zone, date),
      ...localTime(zone, date),
      ...placeOffset(minutes),
    };
  });

  const offsets = rows.map((row) => row.offsetMinutes);
  return {
    columns: COLUMNS,
    rows,
    spreadMinutes: rows.length ? Math.max(...offsets) - Math.min(...offsets) : 0,
    viewerColumn: viewerZone ? placeOffset(offsetMinutes(viewerZone, date)).column : null,
  };
}
