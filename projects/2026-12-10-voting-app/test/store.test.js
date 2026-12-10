import { test } from 'node:test';
import assert from 'node:assert/strict';

import { castVote, tally } from '../src/polls.js';
import { seedPolls } from '../src/seed.js';
import { STORAGE_KEY, createStore } from '../src/store.js';

/** Minimal in-memory stand-in for window.localStorage. */
function fakeStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
  };
}

test('load returns the seed when nothing is saved', () => {
  const store = createStore(fakeStorage(), { seed: seedPolls });
  const state = store.load();
  assert.equal(state.user, null);
  assert.deepEqual(state.polls, seedPolls());
});

test('load defaults to an empty poll list without a seed', () => {
  assert.deepEqual(createStore(fakeStorage()).load(), { user: null, polls: [] });
});

test('state survives a save/load round trip, votes included', () => {
  const storage = fakeStorage();
  const [first, ...rest] = seedPolls();
  const state = { user: 'Ada', polls: [castVote(first, 'Ada', 'o2'), ...rest] };

  createStore(storage).save(state);
  const restored = createStore(storage).load();

  assert.deepEqual(restored, state);
  assert.equal(tally(restored.polls[0]).total, 1);
});

test('an emptied poll list is kept instead of being re-seeded', () => {
  const storage = fakeStorage();
  const store = createStore(storage, { seed: seedPolls });
  store.save({ user: null, polls: [] });
  assert.deepEqual(store.load().polls, []);
});

test('load falls back to the seed when the saved data is damaged', () => {
  for (const raw of ['{not json', '42', '"text"', '{"polls":"nope"}']) {
    const store = createStore(fakeStorage({ [STORAGE_KEY]: raw }), { seed: seedPolls });
    assert.deepEqual(store.load().polls, seedPolls(), raw);
  }
});

test('load drops malformed polls and non-string users', () => {
  const [good] = seedPolls();
  const raw = JSON.stringify({ user: 7, polls: [good, null, { id: 'x' }, 'poll'] });
  const state = createStore(fakeStorage({ [STORAGE_KEY]: raw })).load();
  assert.deepEqual(state, { user: null, polls: [good] });
});

test('stores with different keys do not see each other', () => {
  const storage = fakeStorage();
  createStore(storage, { key: 'a' }).save({ user: 'Ada', polls: [] });
  assert.equal(createStore(storage, { key: 'b' }).load().user, null);
});

test('seed polls are valid, unique and start without votes', () => {
  const polls = seedPolls();
  assert.ok(polls.length >= 2);
  assert.equal(new Set(polls.map((poll) => poll.id)).size, polls.length);
  for (const poll of polls) assert.equal(tally(poll).total, 0);
});
