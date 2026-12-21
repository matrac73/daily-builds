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

/** The bot with strictly the most wins (null if nobody has won yet or it's a tie). */
export function topWinner(bots) {
  const sorted = [...bots].sort((a, b) => b.wins - a.wins);
  if (!sorted.length || sorted[0].wins === 0) return null;
  if (sorted[1] && sorted[1].wins === sorted[0].wins) return null;
  return sorted[0];
}

/** Format seconds as mm:ss. */
export function formatClock(seconds) {
  const total = Math.floor(Math.max(0, seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
