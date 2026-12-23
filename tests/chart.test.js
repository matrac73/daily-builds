import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCorrelation, formatEquation, formatNumber, formatTick } from '../src/lib/format.js';
import { niceAxis, project } from '../src/lib/scale.js';

test('niceAxis encloses the data with round ticks', () => {
  assert.deepEqual(niceAxis([1, 9.5], 5).ticks, [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(niceAxis([0.1, 0.3], 2).ticks, [0.1, 0.2, 0.3]);
  assert.deepEqual(niceAxis([-3, 4], 4).ticks, [-4, -2, 0, 2, 4]);
});

test('niceAxis gives a single value some room', () => {
  for (const value of [0, 7, -250]) {
    const { min, max } = niceAxis([value, value], 5);
    assert.ok(min < value && value < max, `${min} < ${value} < ${max}`);
  }
});

test('project maps axis bounds onto the pixel range', () => {
  const axis = { min: 10, max: 20 };
  assert.equal(project(10, axis, 300, 0), 300);
  assert.equal(project(15, axis, 300, 0), 150);
  assert.equal(project(20, axis, 300, 0), 0);
});

test('formatTick keeps neighbouring ticks distinct', () => {
  assert.equal(formatTick(0.5, 0.25), '0.5');
  assert.equal(formatTick(0.3, 0.1), '0.3');
  assert.equal(formatTick(2020, 5), '2020');
  assert.equal(formatTick(25000, 5000), '25K');
  assert.equal(formatTick(1_000_002, 2), '1,000,002');
  assert.equal(formatTick(-2, 2), '\u22122');
});

test('formatNumber handles ordinary and extreme magnitudes', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(3.3166247), '3.31662');
  assert.equal(formatNumber(-0.00001), '\u22121.0000e\u22125');
});

test('formatCorrelation and formatEquation show explicit signs', () => {
  assert.equal(formatCorrelation(0.8164), '+0.816');
  assert.equal(formatCorrelation(-1), '\u22121.000');
  assert.equal(formatCorrelation(-0.0001), '0.000');
  assert.equal(formatEquation({ slope: 2, intercept: -1.5 }), 'y = 2x \u2212 1.5');
});
