import { shuffle } from './rng.js';

/** Fresh statistics: every contender starts with no win and no matchup. */
export function emptyStats(ids) {
  return Object.fromEntries(ids.map((id) => [id, { wins: 0, played: 0 }]));
}

/**
 * Chooses the next two contenders.
 * Those who played the fewest matchups come first (ties broken randomly),
 * and the exact same matchup is never served twice in a row.
 */
export function pickPair(ids, stats, rng = Math.random, previous = []) {
  if (ids.length < 2) {
    throw new Error('At least two contenders are required');
  }
  const queue = shuffle(rng, ids).sort((a, b) => stats[a].played - stats[b].played);
  const first = queue[0];
  let second = queue[1];
  if (queue.length > 2 && previous.includes(first) && previous.includes(second)) {
    second = queue[2];
  }
  return rng() < 0.5 ? [first, second] : [second, first];
}

/** Returns new statistics with the vote applied; the input is left untouched. */
export function recordVote(stats, winnerId, loserId) {
  if (winnerId === loserId) {
    throw new Error('A contender cannot face itself');
  }
  for (const id of [winnerId, loserId]) {
    if (!Object.hasOwn(stats, id)) {
      throw new Error(`Unknown contender: ${id}`);
    }
  }
  const winner = stats[winnerId];
  const loser = stats[loserId];
  return {
    ...stats,
    [winnerId]: { wins: winner.wins + 1, played: winner.played + 1 },
    [loserId]: { wins: loser.wins, played: loser.played + 1 },
  };
}

/** Total number of votes cast so far. */
export function totalVotes(stats) {
  return Object.values(stats).reduce((sum, entry) => sum + entry.wins, 0);
}

/**
 * Top contenders that received at least one vote, ranked by votes,
 * then by win rate, then alphabetically.
 */
export function leaderboard(roster, stats, limit = 10) {
  return roster
    .map(({ id, name }) => {
      const { wins, played } = stats[id];
      return { id, name, wins, played, winRate: played ? wins / played : 0 };
    })
    .filter((entry) => entry.wins > 0)
    .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((entry, index) => ({ rank: index + 1, ...entry }));
}
