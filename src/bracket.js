/**
 * Single-elimination bracket logic.
 *
 * A tournament only stores what the user typed:
 *   { name, startDate, endDate, teams: string[], matches: { [id]: { date, scores } } }
 * Who plays whom, and who won, is always derived from it by `buildRounds`.
 */

const NO_SCORES = [null, null];

const matchId = (round, index) => `r${round}m${index}`;

export function createTournament({ name, startDate, endDate, teamCount }) {
  return {
    name: name.trim(),
    startDate,
    endDate,
    teams: Array(teamCount).fill(''),
    matches: {},
  };
}

/**
 * Applies new settings to an existing tournament. Team names are kept where
 * they still fit; match data survives only if the bracket keeps its shape.
 */
export function updateSettings(tournament, settings) {
  const next = createTournament(settings);
  return {
    ...next,
    teams: next.teams.map((_, i) => tournament.teams[i] ?? ''),
    matches: next.teams.length === tournament.teams.length ? tournament.matches : {},
  };
}

/** Smallest power of two that can hold every team. */
export function bracketSize(teamCount) {
  return 2 ** Math.ceil(Math.log2(teamCount));
}

/**
 * Zero-based seeds in draw order, so that the best seeds meet as late as
 * possible: 8 slots give 1-8, 4-5, 2-7, 3-6.
 */
export function seedOrder(size) {
  let order = [0];
  while (order.length < size) {
    const last = order.length * 2 - 1;
    order = order.flatMap((seed) => [seed, last - seed]);
  }
  return order;
}

export function roundName(matchCount) {
  if (matchCount === 1) return 'Final';
  if (matchCount === 2) return 'Semifinals';
  if (matchCount === 4) return 'Quarterfinals';
  return `Round of ${matchCount * 2}`;
}

export function teamLabel(tournament, team) {
  return tournament.teams[team].trim() || `Team ${team + 1}`;
}

function resolveMatch(tournament, round, index, teams, isBye) {
  const id = matchId(round, index);
  const { date = '', scores = NO_SCORES } = tournament.matches[id] ?? {};
  const ready = teams.every((team) => team !== null);
  const scored = ready && scores.every((score) => score !== null);
  const tied = scored && scores[0] === scores[1];

  let winner = null;
  if (isBye) winner = teams.find((team) => team !== null);
  else if (scored && !tied) winner = teams[scores[0] > scores[1] ? 0 : 1];

  return { id, round, index, teams, date, scores, isBye, ready, tied, winner };
}

/**
 * Resolves the whole draw, first round to final. Teams are indexes into
 * `tournament.teams`, or null while undecided (or absent, in a bye).
 */
export function buildRounds(tournament) {
  const teamCount = tournament.teams.length;
  const size = bracketSize(teamCount);
  let entrants = seedOrder(size).map((seed) => (seed < teamCount ? seed : null));

  const rounds = [];
  while (entrants.length > 1) {
    const matches = [];
    for (let i = 0; i < entrants.length; i += 2) {
      const teams = entrants.slice(i, i + 2);
      const isBye = rounds.length === 0 && teams.includes(null);
      matches.push(resolveMatch(tournament, rounds.length, i / 2, teams, isBye));
    }
    rounds.push({ name: roundName(matches.length), matches });
    entrants = matches.map((match) => match.winner);
  }
  return rounds;
}

/** Index of the winning team, or null while the final is undecided. */
export function getChampion(rounds) {
  return rounds.at(-1).matches[0].winner;
}

/** Counts real matches only: byes are not played. */
export function getProgress(rounds) {
  const matches = rounds.flatMap((round) => round.matches).filter((match) => !match.isBye);
  return {
    played: matches.filter((match) => match.winner !== null).length,
    total: matches.length,
  };
}

export function setTeamName(tournament, team, name) {
  return { ...tournament, teams: tournament.teams.with(team, name) };
}

function patchMatch(tournament, id, patch) {
  const current = tournament.matches[id] ?? { date: '', scores: NO_SCORES };
  return { ...tournament, matches: { ...tournament.matches, [id]: { ...current, ...patch } } };
}

export function setMatchDate(tournament, id, date) {
  return patchMatch(tournament, id, { date });
}

/**
 * Records one side's score (null to erase it). When that changes who
 * advances, later scores on the same path belonged to a different pairing,
 * so they are cleared.
 */
export function setScore(tournament, { id, round, index, winner }, side, score) {
  const scores = (tournament.matches[id]?.scores ?? NO_SCORES).with(side, score);
  let next = patchMatch(tournament, id, { scores });

  const rounds = buildRounds(next);
  if (rounds[round].matches[index].winner === winner) return next;

  for (let r = round + 1, i = index >> 1; r < rounds.length; r += 1, i >>= 1) {
    const laterId = matchId(r, i);
    if (next.matches[laterId]) next = patchMatch(next, laterId, { scores: NO_SCORES });
  }
  return next;
}
