import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exampleTournament } from '../src/example.js';
import { STORAGE_KEY, clearTournament, loadTournament, saveTournament } from '../src/storage.js';

function memoryStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  };
}

test('restores what was saved, until it is cleared', () => {
  const storage = memoryStorage();
  assert.equal(loadTournament(storage), null);
  assert.equal(saveTournament(storage, exampleTournament), true);
  assert.deepEqual(loadTournament(storage), exampleTournament);
  clearTournament(storage);
  assert.equal(loadTournament(storage), null);
});

test('ignores corrupt data', () => {
  const corrupt = [
    '{oops',
    'null',
    '{}',
    JSON.stringify({ ...exampleTournament, teams: ['Alone'] }),
    JSON.stringify({ ...exampleTournament, endDate: 'soon' }),
    JSON.stringify({ ...exampleTournament, matches: { r0m1: { date: '', scores: ['2', 1] } } }),
    JSON.stringify({ ...exampleTournament, matches: { r0m1: null } }),
  ];
  for (const value of corrupt) {
    assert.equal(loadTournament(memoryStorage({ [STORAGE_KEY]: value })), null, value);
  }
});

test('reports when the browser refuses to save', () => {
  const full = {
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  assert.equal(saveTournament(full, exampleTournament), false);
});
