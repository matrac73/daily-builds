import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyze, interpret, mean, standardDeviation } from '../src/lib/stats.js';

const pairs = (xs, ys) => xs.map((x, i) => ({ x, y: ys[i] }));
const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

test('mean and sample standard deviation', () => {
  assert.equal(mean([2, 4, 4, 4, 5, 5, 7, 9]), 5);
  near(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9]), Math.sqrt(32 / 7));
});

test("matches the published statistics of Anscombe's first data set", () => {
  const result = analyze(
    pairs(
      [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
      [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68],
    ),
  );
  assert.equal(result.count, 11);
  assert.equal(result.x.mean, 9);
  near(result.y.mean, 7.500909, 1e-6);
  near(result.x.standardDeviation, 3.316625, 1e-6);
  near(result.y.standardDeviation, 2.031568, 1e-6);
  near(result.r, 0.816421, 1e-6);
  near(result.line.slope, 0.500091, 1e-6);
  near(result.line.intercept, 3.000091, 1e-6);
});

test('perfect correlations reach exactly +1 or -1 at most', () => {
  const xs = [0.1, 0.2, 0.3, 0.7, 1.1];
  const up = analyze(pairs(xs, xs.map((x) => 3 * x + 0.1))).r;
  const down = analyze(pairs(xs, xs.map((x) => -7 * x))).r;
  near(up, 1);
  near(down, -1);
  assert.ok(up <= 1 && down >= -1);
});

test('r ignores the order of the variables and positive changes of unit', () => {
  const xs = [1, 5, 2, 8, 3];
  const ys = [2, 3, 9, 7, 1];
  const { r } = analyze(pairs(xs, ys));
  near(analyze(pairs(ys, xs)).r, r);
  near(analyze(pairs(xs.map((x) => x * 1.8 + 32), ys)).r, r);
});

test('constant x has neither a correlation nor a regression line', () => {
  const result = analyze(pairs([0.1, 0.1, 0.1], [1, 2, 3]));
  assert.equal(result.r, null);
  assert.equal(result.line, null);
  assert.equal(result.x.standardDeviation, 0);
});

test('constant y has no correlation but a flat regression line', () => {
  const result = analyze(pairs([1, 2, 3], [0.1, 0.1, 0.1]));
  assert.equal(result.r, null);
  assert.deepEqual(result.line, { slope: 0, intercept: 0.1 });
});

test('fewer than two observations are rejected', () => {
  assert.throws(() => analyze([]), RangeError);
  assert.throws(() => analyze([{ x: 1, y: 1 }]), RangeError);
});

test('interpretation depends on the strength of r, not its sign', () => {
  const cases = [
    [0, 'No correlation'],
    [-0.299, 'No correlation'],
    [0.3, 'Neutral'],
    [-0.499, 'Neutral'],
    [0.5, 'Some correlation'],
    [-1, 'Some correlation'],
    [null, 'Undefined'],
  ];
  for (const [r, expected] of cases) assert.equal(interpret(r), expected, `r = ${r}`);
});
