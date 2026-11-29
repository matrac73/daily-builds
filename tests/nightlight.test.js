import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  parseTime,
  normalizeSettings,
  isWithinSchedule,
  isActive,
  warmFactors,
  overlayColor,
  statusText,
} from '../night-light-extension/nightlight.js';

const at = (hours, minutes = 0) => new Date(2026, 10, 29, hours, minutes);

test('parseTime reads HH:MM and rejects everything else', () => {
  assert.equal(parseTime('00:00'), 0);
  assert.equal(parseTime('20:30'), 1230);
  assert.equal(parseTime('23:59'), 1439);
  for (const bad of ['24:00', '7:00', '12:60', '', 'noon', undefined, null]) {
    assert.equal(parseTime(bad), null);
  }
});

test('normalizeSettings fills defaults and clamps intensity', () => {
  assert.deepEqual(normalizeSettings(undefined), { ...DEFAULT_SETTINGS });
  assert.deepEqual(
    normalizeSettings({ mode: 'party', start: '25:00', end: '06:30', intensity: 7 }),
    { mode: 'auto', start: '20:00', end: '06:30', intensity: 1 },
  );
  assert.equal(normalizeSettings({ intensity: 0 }).intensity, 0.1);
  assert.equal(normalizeSettings({ intensity: 'abc' }).intensity, DEFAULT_SETTINGS.intensity);
});

test('a schedule crossing midnight covers late evening and early morning', () => {
  assert.equal(isWithinSchedule('20:00', '07:00', at(19, 59)), false);
  assert.equal(isWithinSchedule('20:00', '07:00', at(20, 0)), true);
  assert.equal(isWithinSchedule('20:00', '07:00', at(23, 59)), true);
  assert.equal(isWithinSchedule('20:00', '07:00', at(3)), true);
  assert.equal(isWithinSchedule('20:00', '07:00', at(6, 59)), true);
  assert.equal(isWithinSchedule('20:00', '07:00', at(7, 0)), false);
  assert.equal(isWithinSchedule('20:00', '07:00', at(12)), false);
});

test('a same-day schedule has an exclusive end', () => {
  assert.equal(isWithinSchedule('09:00', '17:00', at(8, 59)), false);
  assert.equal(isWithinSchedule('09:00', '17:00', at(9)), true);
  assert.equal(isWithinSchedule('09:00', '17:00', at(17)), false);
});

test('an empty or invalid schedule is never active', () => {
  assert.equal(isWithinSchedule('08:00', '08:00', at(8)), false);
  assert.equal(isWithinSchedule('nope', '08:00', at(3)), false);
});

test('manual modes override the schedule', () => {
  const night = at(23);
  const noon = at(12);
  assert.equal(isActive({ ...DEFAULT_SETTINGS, mode: 'on' }, noon), true);
  assert.equal(isActive({ ...DEFAULT_SETTINGS, mode: 'off' }, night), false);
  assert.equal(isActive(DEFAULT_SETTINGS, night), true);
  assert.equal(isActive(DEFAULT_SETTINGS, noon), false);
});

test('warmFactors cut blue hardest and never touch red', () => {
  assert.deepEqual(warmFactors(0), [1, 1, 1]);
  const [r, g, b] = warmFactors(1);
  assert.equal(r, 1);
  assert.ok(Math.abs(g - 0.7) < 1e-9 && Math.abs(b - 0.3) < 1e-9);
  assert.deepEqual(warmFactors(5), warmFactors(1));
});

test('overlayColor is the multiply-blend equivalent of the factors', () => {
  assert.equal(overlayColor(0), 'rgb(255, 255, 255)');
  assert.equal(overlayColor(1), 'rgb(255, 179, 77)');
});

test('statusText explains what happens next', () => {
  assert.match(statusText(DEFAULT_SETTINGS, at(22)), /^On — scheduled until 07:00/);
  assert.match(statusText(DEFAULT_SETTINGS, at(12)), /^Off — turns on automatically at 20:00/);
  assert.match(statusText({ ...DEFAULT_SETTINGS, mode: 'on' }, at(12)), /^On/);
  assert.match(statusText({ ...DEFAULT_SETTINGS, mode: 'off' }, at(22)), /^Off/);
});
