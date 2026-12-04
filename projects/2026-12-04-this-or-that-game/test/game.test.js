import assert from 'node:assert/strict';
import { test } from 'node:test';

import { emptyStats, leaderboard, pickPair, recordVote, totalVotes } from '../src/game.js';
import { createRng } from '../src/rng.js';

const ids = ['a', 'b', 'c', 'd', 'e'];
const roster = ids.map((id) => ({ id, name: id.toUpperCase() }));

test('emptyStats starts everyone at zero', () => {
  assert.deepEqual(emptyStats(['a', 'b']), {
    a: { wins: 0, played: 0 },
    b: { wins: 0, played: 0 },
  });
});

test('pickPair returns two distinct known contenders', () => {
  const rng = createRng(1);
  const stats = emptyStats(ids);
  for (let i = 0; i < 200; i++) {
    const [left, right] = pickPair(ids, stats, rng);
    assert.notEqual(left, right);
    assert.ok(ids.includes(left) && ids.includes(right));
  }
});

test('pickPair favours the contenders that played the least', () => {
  const stats = { ...emptyStats(ids), a: { wins: 3, played: 5 }, b: { wins: 1, played: 5 }, c: { wins: 0, played: 5 } };
  const rng = createRng(2);
  for (let i = 0; i < 50; i++) {
    assert.deepEqual(pickPair(ids, stats, rng).sort(), ['d', 'e']);
  }
});

test('pickPair never serves the same matchup twice in a row', () => {
  const stats = { ...emptyStats(ids), a: { wins: 3, played: 5 }, b: { wins: 1, played: 5 }, c: { wins: 0, played: 5 } };
  const rng = createRng(3);
  for (let i = 0; i < 50; i++) {
    assert.notDeepEqual(pickPair(ids, stats, rng, ['e', 'd']).sort(), ['d', 'e']);
  }
});

test('pickPair puts each contender on both sides over time', () => {
  const rng = createRng(4);
  const stats = emptyStats(['a', 'b']);
  const lefts = new Set();
  for (let i = 0; i < 50; i++) {
    lefts.add(pickPair(['a', 'b'], stats, rng, ['a', 'b'])[0]);
  }
  assert.equal(lefts.size, 2);
});

test('pickPair needs at least two contenders', () => {
  assert.throws(() => pickPair(['a'], emptyStats(['a'])), /two contenders/);
});

test('a full session shows every contender evenly', () => {
  const rng = createRng(5);
  let stats = emptyStats(ids);
  let pair = [];
  for (let i = 0; i < 100; i++) {
    pair = pickPair(ids, stats, rng, pair);
    stats = recordVote(stats, pair[0], pair[1]);
  }
  const played = Object.values(stats).map((entry) => entry.played);
  assert.ok(Math.max(...played) - Math.min(...played) <= 2);
  assert.equal(totalVotes(stats), 100);
});

test('recordVote credits the winner and counts the matchup for both', () => {
  const before = emptyStats(ids);
  const after = recordVote(before, 'a', 'b');
  assert.deepEqual(after.a, { wins: 1, played: 1 });
  assert.deepEqual(after.b, { wins: 0, played: 1 });
  assert.deepEqual(after.c, { wins: 0, played: 0 });
});

test('recordVote does not mutate its input', () => {
  const before = emptyStats(ids);
  recordVote(before, 'a', 'b');
  assert.deepEqual(before, emptyStats(ids));
});

test('recordVote rejects invalid matchups', () => {
  const stats = emptyStats(ids);
  assert.throws(() => recordVote(stats, 'a', 'a'), /cannot face itself/);
  assert.throws(() => recordVote(stats, 'a', 'zz'), /Unknown contender: zz/);
  assert.throws(() => recordVote(stats, 'toString', 'a'), /Unknown contender/);
});

test('leaderboard ranks by votes, then win rate, then name', () => {
  const stats = {
    a: { wins: 2, played: 4 },
    b: { wins: 5, played: 6 },
    c: { wins: 2, played: 2 },
    d: { wins: 2, played: 2 },
    e: { wins: 0, played: 3 },
  };
  const board = leaderboard(roster, stats);
  assert.deepEqual(board.map((entry) => entry.id), ['b', 'c', 'd', 'a']);
  assert.deepEqual(board.map((entry) => entry.rank), [1, 2, 3, 4]);
  assert.equal(board[3].winRate, 0.5);
});

test('leaderboard is empty before the first vote', () => {
  assert.deepEqual(leaderboard(roster, emptyStats(ids)), []);
});

test('leaderboard is capped to the requested size', () => {
  const many = Array.from({ length: 15 }, (_, i) => ({ id: `m${i}`, name: `Monster ${i}` }));
  const stats = Object.fromEntries(many.map(({ id }, i) => [id, { wins: i + 1, played: 20 }]));
  assert.equal(leaderboard(many, stats).length, 10);
  assert.equal(leaderboard(many, stats)[0].id, 'm14');
  assert.equal(leaderboard(many, stats, 3).length, 3);
});
