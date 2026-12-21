/**
 * Arena simulation. Positions are expressed in tile units: an arena of size N
 * spans [0, N] on both axes and a bot placed on tile (col, row) starts at the
 * tile centre. The engine is DOM-free so it can be unit tested.
 */
import { resolveCollision } from './boolean.js';
import { DIRECTIONS } from './config.js';

export const BOT_RADIUS = 0.32; // tiles
export const COLLISION_PAUSE = 0.45; // seconds both bots freeze after a collision
export const SPEED_SCALE = 0.3; // tiles per second for each speed unit
export const MAX_DEFLECTION = Math.PI / 12; // random spin (±15°) added on wall bounces

/**
 * Build a match from bot configurations:
 * { id, name, value, operation, speed, direction, color, tile: { col, row } }.
 * `rng` drives the random wall deflections (inject a seeded one for tests).
 */
export function createMatch(configs, size, rng = Math.random) {
  const bots = configs.map((cfg) => {
    const dir = DIRECTIONS[cfg.direction];
    if (!dir) throw new Error(`Unknown direction: ${cfg.direction}`);
    const speed = cfg.speed * SPEED_SCALE;
    return {
      ...cfg,
      x: cfg.tile.col + 0.5,
      y: cfg.tile.row + 0.5,
      vx: dir.dx * speed,
      vy: dir.dy * speed,
      pause: 0,
      alive: true,
      eliminated: false,
      wins: 0,
      losses: 0,
      ties: 0,
    };
  });
  return { size, bots, rng, elapsed: 0, contacts: new Set(), status: 'ready', winner: null };
}

/** Bots still competing (not knocked out, even if their fade-out is pending). */
export function contenders(match) {
  return match.bots.filter((b) => b.alive && !b.eliminated);
}

/** True when every remaining pair would tie forever: nobody can ever win. */
export function isStalemate(bots) {
  for (let i = 0; i < bots.length; i += 1) {
    for (let j = i + 1; j < bots.length; j += 1) {
      if (resolveCollision(bots[i], bots[j]).winner !== null) return false;
    }
  }
  return bots.length > 1;
}

/**
 * Advance the simulation by `dt` seconds. Mutates the match and returns the
 * list of events that happened: collision, removed, victory, stalemate.
 */
export function step(match, dt) {
  if (match.status === 'finished') return [];
  match.status = 'running';
  match.elapsed += dt;
  const events = [];

  for (const bot of match.bots) {
    if (!bot.alive) continue;
    if (bot.pause > 0) {
      bot.pause = Math.max(0, bot.pause - dt);
      if (bot.pause === 0 && bot.eliminated) {
        bot.alive = false;
        events.push({ type: 'removed', bot });
      }
      continue;
    }
    moveBot(bot, dt, match.size, (match.rng() * 2 - 1) * MAX_DEFLECTION);
  }

  detectCollisions(match, events);
  checkEnd(match, events);
  return events;
}

/**
 * Move a bot and bounce it off the arena walls. The bounce is a mirror
 * reflection rotated by `deflection` radians, so bots don't get stuck on
 * periodic paths that never cross; the speed is unchanged.
 */
export function moveBot(bot, dt, size, deflection = 0) {
  bot.x += bot.vx * dt;
  bot.y += bot.vy * dt;
  const min = BOT_RADIUS;
  const max = size - BOT_RADIUS;
  let signX = 0;
  let signY = 0;
  if (bot.x < min) {
    bot.x = 2 * min - bot.x;
    signX = 1;
  } else if (bot.x > max) {
    bot.x = 2 * max - bot.x;
    signX = -1;
  }
  if (bot.y < min) {
    bot.y = 2 * min - bot.y;
    signY = 1;
  } else if (bot.y > max) {
    bot.y = 2 * max - bot.y;
    signY = -1;
  }
  if (!signX && !signY) return;

  if (signX) bot.vx = signX * Math.abs(bot.vx);
  if (signY) bot.vy = signY * Math.abs(bot.vy);
  const cos = Math.cos(deflection);
  const sin = Math.sin(deflection);
  [bot.vx, bot.vy] = [bot.vx * cos - bot.vy * sin, bot.vx * sin + bot.vy * cos];
  // The deflection must never send the bot back into the wall it just hit.
  if (signX) bot.vx = signX * Math.abs(bot.vx);
  if (signY) bot.vy = signY * Math.abs(bot.vy);
}

function detectCollisions(match, events) {
  const active = contenders(match);
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const a = active[i];
      const b = active[j];
      const key = `${a.id}|${b.id}`;
      const touching = Math.hypot(a.x - b.x, a.y - b.y) < 2 * BOT_RADIUS;
      if (!touching) {
        match.contacts.delete(key);
        continue;
      }
      // A pair collides once per contact; tied bots pass through each other.
      if (match.contacts.has(key) || a.pause > 0 || b.pause > 0 || a.eliminated || b.eliminated) {
        continue;
      }
      match.contacts.add(key);
      events.push(collide(a, b));
    }
  }
}

function collide(a, b) {
  const outcome = resolveCollision(a, b);
  a.pause = COLLISION_PAUSE;
  b.pause = COLLISION_PAUSE;
  if (outcome.winner === null) {
    a.ties += 1;
    b.ties += 1;
  } else {
    const [winner, loser] = outcome.winner === 'a' ? [a, b] : [b, a];
    winner.wins += 1;
    loser.losses += 1;
    loser.eliminated = true;
  }
  return { type: 'collision', a, b, ...outcome };
}

function checkEnd(match, events) {
  // Wait until knocked-out bots have finished fading out before ending.
  if (match.bots.some((b) => b.alive && b.eliminated)) return;
  const remaining = contenders(match);
  if (remaining.length <= 1) {
    match.status = 'finished';
    match.winner = remaining[0] ?? null;
    events.push({ type: 'victory', bot: match.winner });
  } else if (isStalemate(remaining)) {
    match.status = 'finished';
    events.push({ type: 'stalemate', bots: remaining });
  }
}
