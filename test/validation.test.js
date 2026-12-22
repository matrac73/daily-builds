import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isValidDate, matchWarning, parseScore, validateSettings } from '../src/validation.js';

const valid = { name: 'Cup', startDate: '2027-01-01', endDate: '2027-01-31', teamCount: 8 };

test('accepts valid settings, including one-day events', () => {
  assert.deepEqual(validateSettings(valid), {});
  assert.deepEqual(validateSettings({ ...valid, endDate: valid.startDate }), {});
});

test('recognises real calendar dates only', () => {
  assert.equal(isValidDate('2028-02-29'), true);
  for (const value of ['', '2027-02-29', '2027-02-30', '2027-13-01', '01/02/2027', undefined]) {
    assert.equal(isValidDate(value), false, String(value));
  }
});

test('warns about each invalid date', () => {
  const errors = validateSettings({ ...valid, startDate: '2027-02-30', endDate: '' });
  assert.deepEqual(Object.keys(errors), ['startDate', 'endDate']);
});

test('warns when the end precedes the start', () => {
  assert.match(validateSettings({ ...valid, endDate: '2026-12-31' }).endDate, /before the start/);
});

test('warns about an odd number of teams and suggests its neighbours', () => {
  assert.equal(validateSettings({ ...valid, teamCount: 7 }).teamCount, '7 is odd. Try 6 or 8 teams.');
});

test('warns about missing, fractional or out-of-range team counts', () => {
  for (const teamCount of [NaN, 4.5, 0, -2, 66]) {
    assert.ok(validateSettings({ ...valid, teamCount }).teamCount, String(teamCount));
  }
});

test('warns about a blank name', () => {
  assert.ok(validateSettings({ ...valid, name: '  ' }).name);
});

test('parses non-negative whole scores', () => {
  assert.equal(parseScore('0'), 0);
  assert.equal(parseScore(' 12 '), 12);
  for (const text of ['', '-1', '1.5', 'abc']) assert.equal(parseScore(text), null, text);
});

test('flags ties and matches outside the tournament dates', () => {
  assert.equal(matchWarning(valid, { tied: false, date: '' }), null);
  assert.equal(matchWarning(valid, { tied: false, date: '2027-01-31' }), null);
  assert.match(matchWarning(valid, { tied: false, date: '2027-02-01' }), /Outside/);
  assert.match(matchWarning(valid, { tied: true, date: '' }), /Tied/);
});
