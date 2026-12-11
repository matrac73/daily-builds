import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  abbreviation,
  canonicalZone,
  cityOf,
  formatOffset,
  isValidZone,
  localTime,
  offsetMinutes,
} from '../src/core/timezone.js';

const WINTER = new Date('2026-01-15T12:00:00Z');
const SUMMER = new Date('2026-07-15T12:00:00Z');

test('offsetMinutes follows daylight saving time', () => {
  assert.equal(offsetMinutes('America/New_York', WINTER), -300);
  assert.equal(offsetMinutes('America/New_York', SUMMER), -240);
  assert.equal(offsetMinutes('Australia/Sydney', WINTER), 660);
  assert.equal(offsetMinutes('Australia/Sydney', SUMMER), 600);
});

test('offsetMinutes handles fractional and extreme offsets', () => {
  assert.equal(offsetMinutes('Asia/Kolkata', WINTER), 330);
  assert.equal(offsetMinutes('Asia/Kathmandu', WINTER), 345);
  assert.equal(offsetMinutes('America/St_Johns', WINTER), -210);
  assert.equal(offsetMinutes('Pacific/Kiritimati', WINTER), 840);
  assert.equal(offsetMinutes('UTC', WINTER), 0);
});

test('formatOffset renders compact UTC labels', () => {
  assert.equal(formatOffset(0), 'UTC±0');
  assert.equal(formatOffset(330), 'UTC+5:30');
  assert.equal(formatOffset(-480), 'UTC-8');
  assert.equal(formatOffset(-210), 'UTC-3:30');
  assert.equal(formatOffset(840), 'UTC+14');
});

test('abbreviation switches between standard and daylight names', () => {
  assert.equal(abbreviation('Asia/Kolkata', WINTER), 'IST');
  assert.equal(abbreviation('Europe/Paris', WINTER), 'CET');
  assert.equal(abbreviation('Europe/Paris', SUMMER), 'CEST');
  assert.equal(abbreviation('America/Los_Angeles', SUMMER), 'PDT');
  assert.equal(abbreviation('Europe/Dublin', WINTER), 'GMT');
  assert.equal(abbreviation('Europe/Dublin', SUMMER), 'IST');
});

test('abbreviation handles southern-hemisphere daylight time', () => {
  assert.equal(abbreviation('Australia/Sydney', WINTER), 'AEDT');
  assert.equal(abbreviation('Australia/Sydney', SUMMER), 'AEST');
});

test('abbreviation never returns a bare GMT offset', () => {
  const name = abbreviation('Asia/Kabul', WINTER);
  assert.ok(name === null || !/^(GMT|UTC)[+-]/.test(name));
});

test('localTime gives the wall-clock time and weekday', () => {
  assert.deepEqual(localTime('Asia/Tokyo', WINTER), { time: '21:00', weekday: 'Thu' });
  assert.deepEqual(localTime('Pacific/Auckland', WINTER), { time: '01:00', weekday: 'Fri' });
  assert.deepEqual(localTime('Asia/Kolkata', WINTER), { time: '17:30', weekday: 'Thu' });
});

test('zone validation and canonical spelling', () => {
  assert.equal(canonicalZone('europe/paris'), 'Europe/Paris');
  assert.equal(canonicalZone('Mars/Olympus_Mons'), null);
  assert.equal(canonicalZone(''), null);
  assert.equal(canonicalZone(undefined), null);
  assert.ok(isValidZone('America/Argentina/Buenos_Aires'));
  assert.ok(!isValidZone('fred'));
});

test('cityOf extracts a readable place name', () => {
  assert.equal(cityOf('Asia/Ho_Chi_Minh'), 'Ho Chi Minh');
  assert.equal(cityOf('UTC'), 'UTC');
});
