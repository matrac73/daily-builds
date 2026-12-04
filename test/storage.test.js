import assert from 'node:assert/strict';
import { test } from 'node:test';

import { emptyStats, recordVote } from '../src/game.js';
import { STORAGE_KEY, clearStats, loadStats, parseStats, saveStats } from '../src/storage.js';

const ids = ['a', 'b', 'c'];

/** In-memory stand-in for the Web Storage API. */
function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

const brokenStorage = {
  getItem() {
    throw new Error('denied');
  },
  setItem() {
    throw new Error('quota exceeded');
  },
  removeItem() {
    throw new Error('denied');
  },
};

test('saved votes survive a round trip', () => {
  const storage = memoryStorage();
  const stats = recordVote(recordVote(emptyStats(ids), 'a', 'b'), 'a', 'c');
  assert.equal(saveStats(storage, stats), true);
  assert.deepEqual(loadStats(storage, ids), stats);
});

test('loadStats starts fresh when nothing is saved', () => {
  assert.deepEqual(loadStats(memoryStorage(), ids), emptyStats(ids));
});

test('clearStats forgets the saved votes', () => {
  const storage = memoryStorage();
  saveStats(storage, recordVote(emptyStats(ids), 'a', 'b'));
  assert.equal(clearStats(storage), true);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test('an unavailable storage never throws', () => {
  for (const storage of [null, brokenStorage]) {
    assert.deepEqual(loadStats(storage, ids), emptyStats(ids));
    assert.equal(saveStats(storage, emptyStats(ids)), false);
    assert.equal(clearStats(storage), false);
  }
});

test('parseStats falls back to empty stats on unusable data', () => {
  for (const raw of [null, '', 'not json', 'null', '42', '"text"', '[]']) {
    assert.deepEqual(parseStats(raw, ids), emptyStats(ids));
  }
});

test('parseStats ignores unknown contenders and malformed entries', () => {
  const raw = JSON.stringify({
    a: { wins: 2, played: 3 },
    b: { wins: -1, played: 3 },
    c: { wins: 5, played: 2 },
    ghost: { wins: 9, played: 9 },
  });
  assert.deepEqual(parseStats(raw, ids), {
    a: { wins: 2, played: 3 },
    b: { wins: 0, played: 0 },
    c: { wins: 0, played: 0 },
  });
});

test('parseStats rejects non-integer counts and drops extra fields', () => {
  const raw = JSON.stringify({
    a: { wins: 1.5, played: 3 },
    b: { wins: '1', played: 3 },
    c: { wins: 1, played: 3, extra: true },
  });
  assert.deepEqual(parseStats(raw, ids), {
    a: { wins: 0, played: 0 },
    b: { wins: 0, played: 0 },
    c: { wins: 1, played: 3 },
  });
});
