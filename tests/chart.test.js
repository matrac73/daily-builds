import assert from 'node:assert/strict';
import { test } from 'node:test';

import { COLUMNS, buildChart, columnLabel, placeOffset } from '../src/core/chart.js';

const WINTER = new Date('2026-01-15T12:00:00Z');

test('columns span UTC-12 to UTC+14', () => {
  assert.equal(COLUMNS.length, 27);
  assert.equal(COLUMNS[0], -12);
  assert.equal(COLUMNS.at(-1), 14);
});

test('columnLabel signs positive offsets only', () => {
  assert.deepEqual([-12, 0, 5].map(columnLabel), ['-12', '0', '+5']);
});

test('placeOffset positions fractional offsets between columns', () => {
  assert.deepEqual(placeOffset(-360), { column: -6, shift: 0 });
  assert.deepEqual(placeOffset(330), { column: 5, shift: 0.5 });
  assert.deepEqual(placeOffset(345), { column: 5, shift: 0.75 });
  assert.deepEqual(placeOffset(-210), { column: -4, shift: 0.5 });
  assert.deepEqual(placeOffset(0), { column: 0, shift: 0 });
});

test('buildChart describes each row, in the order given', () => {
  const chart = buildChart(
    [
      { label: '@fred', zone: 'America/Chicago' },
      { label: '@nisha', zone: 'Asia/Kolkata' },
      { label: '@ming', zone: 'Asia/Shanghai' },
    ],
    { date: WINTER },
  );

  assert.deepEqual(chart.rows[0], {
    label: '@fred',
    zone: 'America/Chicago',
    offsetMinutes: -360,
    offsetLabel: 'UTC-6',
    abbreviation: 'CST',
    time: '06:00',
    weekday: 'Thu',
    column: -6,
    shift: 0,
  });
  assert.deepEqual(
    chart.rows.map((row) => [row.label, row.abbreviation, row.column, row.shift]),
    [
      ['@fred', 'CST', -6, 0],
      ['@nisha', 'IST', 5, 0.5],
      ['@ming', 'CST', 8, 0],
    ],
  );
  assert.equal(chart.spreadMinutes, 840);
  assert.equal(chart.viewerColumn, null);
});

test('every real-world offset fits inside the chart columns', () => {
  const chart = buildChart(
    ['Etc/GMT+12', 'Pacific/Kiritimati', 'Pacific/Chatham', 'Pacific/Marquesas'].map((zone) => ({
      label: zone,
      zone,
    })),
    { date: WINTER },
  );
  for (const row of chart.rows) {
    assert.ok(COLUMNS.includes(row.column), `${row.zone} → column ${row.column}`);
  }
});

test('buildChart reports the viewer column and handles an empty list', () => {
  const chart = buildChart([], { date: WINTER, viewerZone: 'Europe/Paris' });
  assert.deepEqual(chart.rows, []);
  assert.equal(chart.spreadMinutes, 0);
  assert.equal(chart.viewerColumn, 1);
});
