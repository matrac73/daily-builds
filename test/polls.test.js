import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  MAX_OPTIONS,
  castVote,
  cleanName,
  createPoll,
  isOwner,
  retractVote,
  tally,
  voteOf,
  voterKey,
} from '../src/polls.js';

const makePoll = (options = ['Red', 'Green', 'Blue']) =>
  createPoll({ question: 'Favourite colour?', options }, { id: 'p1', now: 1 });

const voteAll = (poll, ballots) =>
  Object.entries(ballots).reduce((p, [voter, optionId]) => castVote(p, voter, optionId), poll);

test('cleanName trims and collapses whitespace', () => {
  assert.equal(cleanName('  Ada   Lovelace '), 'Ada Lovelace');
});

test('cleanName rejects empty and overlong names', () => {
  assert.throws(() => cleanName('   '), /Enter a name/);
  assert.throws(() => cleanName('x'.repeat(31)), /limited to 30/);
});

test('voterKey is case-insensitive', () => {
  assert.equal(voterKey('Ada'), voterKey(' ADA '));
});

test('createPoll builds a poll with stable option ids and no votes', () => {
  const poll = createPoll(
    { question: '  Lunch? ', options: [' Pizza ', '', 'Sushi'], createdBy: 'Ada' },
    { id: 'lunch', now: 42 },
  );
  assert.deepEqual(poll, {
    id: 'lunch',
    question: 'Lunch?',
    options: [
      { id: 'o1', label: 'Pizza' },
      { id: 'o2', label: 'Sushi' },
    ],
    votes: {},
    createdBy: 'ada',
    createdAt: 42,
  });
});

test('createPoll generates an id when none is given', () => {
  const a = createPoll({ question: 'Q?', options: ['a', 'b'] });
  const b = createPoll({ question: 'Q?', options: ['a', 'b'] });
  assert.notEqual(a.id, b.id);
});

test('createPoll validates its input', () => {
  assert.throws(() => createPoll({ question: ' ', options: ['a', 'b'] }), /needs a question/);
  assert.throws(() => createPoll({ question: 'Q?', options: ['a', ' '] }), /at least 2/);
  assert.throws(() => createPoll({ question: 'Q?' }), /at least 2/);
  assert.throws(() => createPoll({ question: 'Q?', options: ['Yes', 'yes'] }), /different/);
  assert.throws(
    () => createPoll({ question: 'Q?', options: Array.from({ length: MAX_OPTIONS + 1 }, (_, i) => `o${i}`) }),
    /at most 8/,
  );
  assert.throws(() => createPoll({ question: 'Q'.repeat(121), options: ['a', 'b'] }), /limited to 120/);
  assert.throws(() => createPoll({ question: 'Q?', options: ['a', 'b'.repeat(121)] }), /limited to 120/);
});

test('castVote records a vote without mutating the original poll', () => {
  const poll = makePoll();
  const voted = castVote(poll, 'Ada', 'o2');
  assert.deepEqual(poll.votes, {});
  assert.equal(voteOf(voted, 'ada'), 'o2');
  assert.equal(voteOf(voted, 'Grace'), null);
});

test('a voter only ever has one vote per poll', () => {
  const poll = voteAll(makePoll(), { Ada: 'o1' });
  const changed = castVote(poll, 'ADA', 'o3');
  assert.equal(tally(changed).total, 1);
  assert.equal(voteOf(changed, 'Ada'), 'o3');
});

test('castVote rejects unknown options and anonymous voters', () => {
  assert.throws(() => castVote(makePoll(), 'Ada', 'o9'), /does not exist/);
  assert.throws(() => castVote(makePoll(), '  ', 'o1'), /Enter a name/);
});

test('retractVote removes only that voter', () => {
  const poll = voteAll(makePoll(), { Ada: 'o1', Grace: 'o1' });
  const retracted = retractVote(poll, 'Ada');
  assert.equal(voteOf(retracted, 'Ada'), null);
  assert.equal(voteOf(retracted, 'Grace'), 'o1');
  assert.equal(voteOf(poll, 'Ada'), 'o1');
});

test('names that collide with Object.prototype are ordinary voters', () => {
  const poll = makePoll();
  assert.equal(voteOf(poll, 'constructor'), null);
  assert.equal(voteOf(poll, '__proto__'), null);

  const voted = castVote(castVote(poll, '__proto__', 'o1'), 'constructor', 'o2');
  assert.equal(voteOf(voted, '__proto__'), 'o1');
  assert.equal(tally(voted).total, 2);

  const restored = JSON.parse(JSON.stringify(voted));
  assert.equal(voteOf(restored, '__proto__'), 'o1');
  assert.equal(tally(retractVote(restored, '__proto__')).total, 1);
});

test('isOwner matches the creator case-insensitively', () => {
  const poll = createPoll({ question: 'Q?', options: ['a', 'b'], createdBy: 'Ada' });
  assert.equal(isOwner(poll, 'ADA'), true);
  assert.equal(isOwner(poll, 'Grace'), false);
  assert.equal(isOwner(makePoll(), 'Ada'), false);
});

test('tally of an empty poll is all zeros with no leader', () => {
  const { total, results } = tally(makePoll());
  assert.equal(total, 0);
  assert.deepEqual(
    results.map((r) => [r.votes, r.percent, r.leading]),
    [[0, 0, false], [0, 0, false], [0, 0, false]],
  );
});

test('tally counts votes and keeps the option order', () => {
  const poll = voteAll(makePoll(), { a: 'o1', b: 'o3', c: 'o3', d: 'o3' });
  assert.deepEqual(tally(poll), {
    total: 4,
    results: [
      { id: 'o1', label: 'Red', votes: 1, percent: 25, leading: false },
      { id: 'o2', label: 'Green', votes: 0, percent: 0, leading: false },
      { id: 'o3', label: 'Blue', votes: 3, percent: 75, leading: true },
    ],
  });
});

test('tally percentages always add up to 100', () => {
  const threeWay = voteAll(makePoll(), { a: 'o1', b: 'o2', c: 'o3' });
  assert.deepEqual(tally(threeWay).results.map((r) => r.percent), [34, 33, 33]);

  const uneven = voteAll(makePoll(), { a: 'o1', b: 'o1', c: 'o2', d: 'o2', e: 'o2', f: 'o3', g: 'o3' });
  const percents = tally(uneven).results.map((r) => r.percent);
  assert.equal(percents.reduce((sum, p) => sum + p, 0), 100);
  // 2/7, 3/7, 2/7: the tied remainders go to the earlier option first.
  assert.deepEqual(percents, [29, 43, 28]);
});

test('tally marks every tied option as leading', () => {
  const poll = voteAll(makePoll(), { a: 'o1', b: 'o2' });
  assert.deepEqual(tally(poll).results.map((r) => r.leading), [true, true, false]);
});

test('tally ignores votes for options that no longer exist', () => {
  const poll = { ...makePoll(), votes: { ada: 'o1', ghost: 'gone' } };
  assert.equal(tally(poll).total, 1);
});
