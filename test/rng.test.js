import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRng, pick, shuffle } from '../src/rng.js';

const take = (rng, count) => Array.from({ length: count }, () => rng());

test('createRng is deterministic for a given seed', () => {
  assert.deepEqual(take(createRng(42), 20), take(createRng(42), 20));
});

test('createRng yields different sequences for different seeds', () => {
  assert.notDeepEqual(take(createRng(1), 5), take(createRng(2), 5));
});

test('createRng stays within [0, 1)', () => {
  for (const value of take(createRng(7), 1000)) {
    assert.ok(value >= 0 && value < 1);
  }
});

test('pick returns an element of the list', () => {
  const rng = createRng(3);
  const items = ['a', 'b', 'c'];
  for (let i = 0; i < 50; i++) {
    assert.ok(items.includes(pick(rng, items)));
  }
});

test('shuffle keeps every element and leaves the input untouched', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  const shuffled = shuffle(createRng(9), items);
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), items);
});
