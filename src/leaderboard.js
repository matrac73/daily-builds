/** Leaderboard ranking and formatting helpers. */

/** Score: +1 per win, −1 per loss. */
export const score = (bot) => bot.wins - bot.losses;

/** Rank bots by score, then wins, then still-alive first, then name. */
export function rankBots(bots) {
  return [...bots].sort(
    (a, b) =>
      score(b) - score(a) ||
      b.wins - a.wins ||
      Number(b.alive) - Number(a.alive) ||
      a.name.localeCompare(b.name),
  );
}

/** The bot with the most wins, ties broken by leaderboard rank (null before any win). */
export function topWinner(bots) {
  const most = Math.max(0, ...bots.map((b) => b.wins));
  if (most === 0) return null;
  return rankBots(bots).find((b) => b.wins === most);
}

/** Format seconds as mm:ss. */
export function formatClock(seconds) {
  const total = Math.floor(Math.max(0, seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
