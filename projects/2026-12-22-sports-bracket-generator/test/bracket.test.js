import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  bracketSize,
  buildRounds,
  createTournament,
  getChampion,
  getProgress,
  roundName,
  seedOrder,
  setMatchDate,
  setScore,
  setTeamName,
  teamLabel,
  updateSettings,
} from '../src/bracket.js';

const settings = (teamCount) => ({
  name: ' Cup ',
  startDate: '2027-01-01',
  endDate: '2027-01-31',
  teamCount,
});

/** Plays one match, addressed by round and position. */
function play(tournament, round, index, [home, away]) {
  const match = () => buildRounds(tournament)[round].matches[index];
  tournament = setScore(tournament, match(), 0, home);
  return setScore(tournament, match(), 1, away);
}

describe('draw', () => {
  test('rounds the team count up to a full bracket', () => {
    assert.deepEqual([2, 4, 6, 10, 64].map(bracketSize), [2, 4, 8, 16, 64]);
  });

  test('keeps the best seeds apart', () => {
    assert.deepEqual(seedOrder(8), [0, 7, 3, 4, 1, 6, 2, 5]);
  });

  test('names rounds from the number of matches', () => {
    assert.deepEqual([1, 2, 4, 8].map(roundName), [
      'Final',
      'Semifinals',
      'Quarterfinals',
      'Round of 16',
    ]);
  });

  test('halves the matches in each round', () => {
    const rounds = buildRounds(createTournament(settings(16)));
    assert.deepEqual(rounds.map((round) => round.matches.length), [8, 4, 2, 1]);
  });

  test('every even size places each team once and needs one match fewer than teams', () => {
    for (let count = 2; count <= 64; count += 2) {
      const rounds = buildRounds(createTournament(settings(count)));
      const placed = rounds[0].matches.flatMap((m) => m.teams).filter((team) => team !== null);
      assert.deepEqual(placed.toSorted((a, b) => a - b), [...Array(count).keys()]);
      assert.equal(getProgress(rounds).total, count - 1);
    }
  });

  test('gives byes to the top seeds and advances them', () => {
    const [first, second] = buildRounds(createTournament(settings(6)));
    const byes = first.matches.filter((match) => match.isBye);
    assert.deepEqual(byes.map((match) => match.winner), [0, 1]);
    assert.deepEqual(second.matches.map((match) => match.teams), [[0, null], [1, null]]);
  });
});

describe('results', () => {
  test('advances the higher score up to the champion', () => {
    let cup = createTournament(settings(4));
    cup = play(cup, 0, 0, [1, 0]);
    cup = play(cup, 0, 1, [0, 2]);
    assert.deepEqual(buildRounds(cup)[1].matches[0].teams, [0, 2]);
    assert.equal(getChampion(buildRounds(cup)), null);

    cup = play(cup, 1, 0, [3, 4]);
    assert.equal(getChampion(buildRounds(cup)), 2);
    assert.deepEqual(getProgress(buildRounds(cup)), { played: 3, total: 3 });
  });

  test('a tie or a missing score has no winner', () => {
    const cup = createTournament(settings(2));
    const [tied] = buildRounds(play(cup, 0, 0, [1, 1]))[0].matches;
    assert.equal(tied.tied, true);
    assert.equal(tied.winner, null);

    const [partial] = buildRounds(play(cup, 0, 0, [1, null]))[0].matches;
    assert.equal(partial.tied, false);
    assert.equal(partial.winner, null);
  });

  test('changing a winner clears later scores on that path only, keeping dates', () => {
    let cup = createTournament(settings(8));
    for (let i = 0; i < 4; i += 1) cup = play(cup, 0, i, [1, 0]);
    cup = play(play(cup, 1, 0, [1, 0]), 1, 1, [1, 0]);
    cup = setMatchDate(play(cup, 2, 0, [1, 0]), 'r2m0', '2027-01-20');

    cup = setScore(cup, buildRounds(cup)[0].matches[0], 1, 5);

    assert.deepEqual(cup.matches.r1m0.scores, [null, null]);
    assert.deepEqual(cup.matches.r1m1.scores, [1, 0]);
    assert.deepEqual(cup.matches.r2m0, { date: '2027-01-20', scores: [null, null] });
  });

  test('correcting a score without changing the winner keeps later scores', () => {
    let cup = createTournament(settings(4));
    cup = play(play(cup, 0, 0, [1, 0]), 0, 1, [1, 0]);
    cup = play(cup, 1, 0, [2, 1]);
    cup = setScore(cup, buildRounds(cup)[0].matches[0], 0, 4);
    assert.deepEqual(cup.matches.r1m0.scores, [2, 1]);
  });
});

describe('editing', () => {
  test('falls back to a numbered label for unnamed teams', () => {
    const cup = setTeamName(createTournament(settings(2)), 0, 'Lions');
    assert.equal(teamLabel(cup, 0), 'Lions');
    assert.equal(teamLabel(cup, 1), 'Team 2');
  });

  test('updates never mutate the previous tournament', () => {
    const cup = createTournament(settings(2));
    const before = structuredClone(cup);
    play(setTeamName(cup, 0, 'Lions'), 0, 0, [1, 0]);
    assert.deepEqual(cup, before);
  });

  test('new settings keep results only when the team count is unchanged', () => {
    const cup = play(setTeamName(createTournament(settings(4)), 0, 'Lions'), 0, 0, [1, 0]);

    const renamed = updateSettings(cup, { ...settings(4), name: 'Shield' });
    assert.equal(renamed.name, 'Shield');
    assert.deepEqual(renamed.matches, cup.matches);

    const resized = updateSettings(cup, settings(6));
    assert.deepEqual(resized.teams, ['Lions', '', '', '', '', '']);
    assert.deepEqual(resized.matches, {});
  });
});
