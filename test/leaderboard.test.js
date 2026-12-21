import test from 'node:test';
import assert from 'node:assert/strict';
import { formatClock, rankBots, score, topWinner } from '../src/leaderboard.js';

const b = (name, wins, losses, alive = true) => ({ name, wins, losses, alive });

test('score is wins minus losses', () => {
  assert.equal(score(b('x', 3, 1)), 2);
});

test('rankBots orders by score, wins, alive status then name', () => {
  const ranked = rankBots([b('Zed', 0, 0), b('Ada', 0, 1, false), b('Bob', 2, 0), b('Cy', 0, 0)]);
  assert.deepEqual(
    ranked.map((x) => x.name),
    ['Bob', 'Cy', 'Zed', 'Ada'],
  );
});

test('topWinner returns the bot with the most wins', () => {
  assert.equal(topWinner([]), null);
  assert.equal(topWinner([b('a', 0, 0), b('b', 0, 0)]), null);
  assert.equal(topWinner([b('a', 1, 0), b('b', 3, 0)]).name, 'b');
});

test('topWinner breaks ties on wins with the leaderboard rank', () => {
  // Same wins: the survivor (better score) is the leader.
  const leader = topWinner([b('Alan', 1, 1, false), b('Ada', 1, 0), b('Zoe', 0, 1, false)]);
  assert.equal(leader.name, 'Ada');
});

test('formatClock renders mm:ss', () => {
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(59.9), '00:59');
  assert.equal(formatClock(125), '02:05');
});
