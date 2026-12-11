import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatDuration, runCommand } from '../src/core/bot.js';

const WINTER = new Date('2026-01-15T12:00:00Z');
const TEAM = [
  { name: 'fred', zone: 'America/Chicago' },
  { name: 'nisha', zone: 'Asia/Kolkata' },
  { name: 'ming', zone: 'Asia/Shanghai' },
  { name: 'wei', zone: 'Asia/Shanghai' },
];
const run = (input, team = TEAM) => runCommand(input, team, { date: WINTER });

test('charts the requested teammates', () => {
  const reply = run('/tz @fred @nisha @ming');
  assert.equal(reply.ok, true);
  assert.deepEqual(reply.chart.rows.map((row) => row.label), ['@fred', '@nisha', '@ming']);
  assert.deepEqual(reply.missing, []);
  assert.equal(reply.summary, '3 people spread across 14h, from UTC-6 to UTC+8.');
});

test('matches names case-insensitively and shows the directory spelling', () => {
  assert.deepEqual(run('/tz FRED').chart.rows.map((row) => row.label), ['@fred']);
});

test('summarises a single person with their zone and local time', () => {
  assert.equal(run('/tz nisha').summary, "@nisha is on IST, UTC+5:30 — it's Thu 17:30 there.");
});

test('summarises people sharing one offset', () => {
  assert.equal(run('/tz ming wei').summary, 'All 2 share the same offset (UTC+8).');
});

test('reports unknown names alongside the people it found', () => {
  const reply = run('/tz fred ghost phantom');
  assert.equal(reply.ok, true);
  assert.equal(reply.chart.rows.length, 1);
  assert.deepEqual(reply.missing, ['ghost', 'phantom']);
});

test('fails when nobody could be resolved', () => {
  const reply = run('/tz ghost');
  assert.equal(reply.ok, false);
  assert.match(reply.error, /@ghost/);
});

test('@channel expands to the whole team without duplicates', () => {
  const reply = run('/tz @channel fred');
  assert.deepEqual(reply.chart.rows.map((row) => row.label), ['@fred', '@nisha', '@ming', '@wei']);
});

test('@channel on an empty directory explains the problem', () => {
  assert.match(run('/tz @channel', []).error, /empty/);
});

test('accepts raw IANA zones next to user names', () => {
  const reply = run('/tz fred europe/paris');
  assert.deepEqual(
    reply.chart.rows.map((row) => [row.label, row.zone, row.abbreviation]),
    [
      ['@fred', 'America/Chicago', 'CST'],
      ['Paris', 'Europe/Paris', 'CET'],
    ],
  );
});

test('passes parse errors through', () => {
  assert.equal(run('hello there').ok, false);
  assert.match(run('/tz').error, /Usage/);
});

test('formatDuration', () => {
  assert.equal(formatDuration(810), '13h 30m');
  assert.equal(formatDuration(300), '5h');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(0), '0h');
});
