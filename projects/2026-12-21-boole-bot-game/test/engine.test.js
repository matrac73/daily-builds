import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOT_RADIUS,
  COLLISION_PAUSE,
  MAX_DEFLECTION,
  SPEED_SCALE,
  createMatch,
  isStalemate,
  moveBot,
  step,
} from '../src/engine.js';

const bot = (id, overrides) => ({
  id,
  name: id,
  value: 1,
  operation: 'OR',
  speed: 5,
  direction: 'E',
  color: '#fff',
  tile: { col: 0, row: 0 },
  ...overrides,
});

/** Run the simulation until `predicate(events)` is true or the time budget runs out. */
function runUntil(match, predicate, maxSeconds = 30, dt = 1 / 60) {
  const all = [];
  for (let t = 0; t < maxSeconds; t += dt) {
    const events = step(match, dt);
    all.push(...events);
    if (predicate(events, all)) return all;
  }
  throw new Error('Condition not reached in time');
}

test('createMatch places bots at tile centres with velocity from speed and direction', () => {
  const match = createMatch([bot('a', { tile: { col: 2, row: 3 }, direction: 'S', speed: 4 })], 8);
  const [a] = match.bots;
  assert.equal(a.x, 2.5);
  assert.equal(a.y, 3.5);
  assert.equal(a.vx, 0);
  assert.equal(a.vy, 4 * SPEED_SCALE);
  assert.equal(match.status, 'ready');
});

test('createMatch rejects unknown directions', () => {
  assert.throws(() => createMatch([bot('a', { direction: 'UP' })], 8), /Unknown direction/);
});

test('bots bounce off the walls in a new direction', () => {
  const b = { x: 7.6, y: 0.4, vx: 1, vy: -1 };
  moveBot(b, 0.1, 8);
  assert.ok(b.x <= 8 - BOT_RADIUS && b.y >= BOT_RADIUS);
  assert.equal(b.vx, -1);
  assert.equal(b.vy, 1);
});

test('a deflected bounce keeps the speed and still moves away from the wall', () => {
  for (const deflection of [-MAX_DEFLECTION, -0.1, 0.1, MAX_DEFLECTION]) {
    // Grazing hit on the east wall: the worst case for flipping back into it.
    const b = { x: 7.65, y: 4, vx: 0.05, vy: 2 };
    const speed = Math.hypot(b.vx, b.vy);
    moveBot(b, 1, 8, deflection);
    assert.ok(b.vx < 0, `vx should point west (deflection ${deflection})`);
    assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - speed) < 1e-9);
  }
});

test('bots never leave the arena', () => {
  const match = createMatch(
    [bot('a', { direction: 'NE', speed: 10, tile: { col: 3, row: 3 } })],
    6,
  );
  for (let i = 0; i < 2000; i += 1) {
    step(match, 1 / 30);
    const [a] = match.bots;
    assert.ok(a.x >= BOT_RADIUS - 1e-9 && a.x <= 6 - BOT_RADIUS + 1e-9);
    assert.ok(a.y >= BOT_RADIUS - 1e-9 && a.y <= 6 - BOT_RADIUS + 1e-9);
  }
});

test('a collision pauses both bots, the loser disappears and the winner wins', () => {
  // a: 1 OR 0 = 1 ; b: 0 AND 1 = 0  → a wins
  const match = createMatch(
    [
      bot('a', { value: 1, operation: 'OR', direction: 'E', tile: { col: 1, row: 4 } }),
      bot('b', { value: 0, operation: 'AND', direction: 'W', tile: { col: 6, row: 4 } }),
    ],
    8,
  );
  const [a, b] = match.bots;
  const velocity = { vx: a.vx, vy: a.vy };
  const events = runUntil(match, (evts) => evts.some((e) => e.type === 'collision'));
  const collision = events.find((e) => e.type === 'collision');
  assert.equal(collision.winner, 'a');
  assert.equal(a.pause, COLLISION_PAUSE);
  assert.equal(b.pause, COLLISION_PAUSE);
  assert.equal(b.eliminated, true);

  // Paused bots do not move.
  const frozenX = a.x;
  step(match, 0.1);
  assert.equal(a.x, frozenX);

  const rest = runUntil(match, (evts) => evts.some((e) => e.type === 'victory'));
  assert.ok(rest.some((e) => e.type === 'removed' && e.bot === b));
  assert.equal(b.alive, false);
  assert.equal(match.status, 'finished');
  assert.equal(match.winner, a);
  assert.deepEqual([a.wins, a.losses, b.wins, b.losses], [1, 0, 0, 1]);
  // Winner keeps the same speed and direction.
  assert.deepEqual({ vx: a.vx, vy: a.vy }, velocity);
});

test('tied bots both survive, keep their velocity and collide only once per contact', () => {
  const match = createMatch(
    [
      bot('a', { value: 1, operation: 'OR', direction: 'E', tile: { col: 1, row: 4 } }),
      bot('b', { value: 1, operation: 'AND', direction: 'W', tile: { col: 6, row: 4 } }),
      // A third bot that would lose to `a` keeps the match from being a stalemate.
      bot('c', { value: 0, operation: 'NOR', direction: 'N', speed: 1, tile: { col: 0, row: 0 } }),
    ],
    8,
  );
  const [a, b] = match.bots;
  const velocities = [a.vx, b.vx];
  const events = runUntil(match, (evts) => evts.some((e) => e.type === 'collision'));
  assert.equal(events.find((e) => e.type === 'collision').winner, null);
  // Let them pass through each other.
  for (let i = 0; i < 30; i += 1) step(match, 1 / 60);
  assert.ok(a.alive && b.alive && !a.eliminated && !b.eliminated);
  assert.equal(a.ties, 1);
  assert.equal(b.ties, 1);
  assert.deepEqual([a.vx, b.vx], velocities);
});

test('seeded random matches play out to a winner or a stalemate', () => {
  const rng = mulberry32(42);
  const ops = ['AND', 'OR', 'XOR', 'NOR', 'NOT'];
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const pick = (list) => list[Math.floor(rng() * list.length)];
  for (let game = 0; game < 25; game += 1) {
    const tiles = new Set();
    const configs = ['a', 'b', 'c', 'd'].map((id) => {
      let tile;
      do tile = { col: Math.floor(rng() * 8), row: Math.floor(rng() * 8) };
      while (tiles.has(`${tile.col},${tile.row}`));
      tiles.add(`${tile.col},${tile.row}`);
      return bot(id, {
        value: Math.round(rng()),
        operation: pick(ops),
        direction: pick(dirs),
        speed: 1 + Math.floor(rng() * 10),
        tile,
      });
    });
    const match = createMatch(configs, 8, rng);
    runUntil(match, () => match.status === 'finished', 600, 1 / 30);
    const alive = match.bots.filter((b) => b.alive);
    if (match.winner) assert.deepEqual(alive, [match.winner]);
    else assert.ok(isStalemate(alive));
  }
});

/** Small deterministic PRNG so the simulation test is reproducible. */
function mulberry32(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('isStalemate detects matches nobody can win', () => {
  const ones = [bot('a'), bot('b'), bot('c')]; // 1 OR 1 everywhere
  assert.equal(isStalemate(ones), true);
  assert.equal(isStalemate([bot('a')]), false);
  assert.equal(isStalemate([bot('a'), bot('b', { value: 0, operation: 'AND' })]), false);
});

test('a stalemate ends the match without a winner', () => {
  const match = createMatch(
    [bot('a', { tile: { col: 0, row: 0 } }), bot('b', { tile: { col: 5, row: 5 } })],
    8,
  );
  const events = step(match, 1 / 60);
  assert.equal(events.at(-1).type, 'stalemate');
  assert.equal(match.status, 'finished');
  assert.equal(match.winner, null);
  assert.deepEqual(step(match, 1), []);
});
