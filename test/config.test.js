import test from 'node:test';
import assert from 'node:assert/strict';
import { DIRECTIONS, clampArenaSize, randomFreeTile, validateNames } from '../src/config.js';

test('direction vectors are unit length', () => {
  assert.equal(Object.keys(DIRECTIONS).length, 8);
  for (const [key, { dx, dy }] of Object.entries(DIRECTIONS)) {
    assert.ok(Math.abs(Math.hypot(dx, dy) - 1) < 1e-12, key);
  }
});

test('validateNames flags duplicates case-insensitively, ignoring whitespace', () => {
  const errors = validateNames(['Ada', ' ada ', 'Grace', '']);
  assert.match(errors[0], /already taken/);
  assert.match(errors[1], /already taken/);
  assert.equal(errors[2], null);
  assert.equal(errors[3], null);
});

test('validateNames accepts empty slots and rejects long names', () => {
  assert.deepEqual(validateNames(['', '  ', 'Bo']), [null, null, null]);
  assert.match(validateNames(['ThisNameIsWayTooLong'])[0], /at most/);
});

test('randomFreeTile never returns an occupied tile', () => {
  const taken = [];
  for (let i = 0; i < 16; i += 1) taken.push(randomFreeTile(4, taken));
  const keys = new Set(taken.map((t) => `${t.col},${t.row}`));
  assert.equal(keys.size, 16);
  assert.throws(() => randomFreeTile(4, taken), /No free tile/);
});

test('randomFreeTile uses the injected random source', () => {
  assert.deepEqual(randomFreeTile(8, [], () => 0), { col: 0, row: 0 });
  assert.deepEqual(randomFreeTile(8, [{ col: 0, row: 0 }], () => 0), { col: 1, row: 0 });
  assert.deepEqual(randomFreeTile(8, [], () => 0.9999), { col: 7, row: 7 });
});

test('clampArenaSize keeps the arena within bounds', () => {
  assert.equal(clampArenaSize(8), 8);
  assert.equal(clampArenaSize(2), 4);
  assert.equal(clampArenaSize(40), 12);
  assert.equal(clampArenaSize('abc'), 8);
});
