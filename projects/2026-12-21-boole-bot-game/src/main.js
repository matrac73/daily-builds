/** UI wiring: configuration panel, controls, leaderboard, log and game loop. */
import { OPERATIONS, describeOperation } from './boolean.js';
import {
  DIRECTIONS,
  MAX_ARENA_SIZE,
  MAX_SPEED,
  MIN_ARENA_SIZE,
  MIN_SPEED,
  clampArenaSize,
  randomFreeTile,
  validateNames,
} from './config.js';
import { contenders, createMatch, step } from './engine.js';
import { formatClock, rankBots, score, topWinner } from './leaderboard.js';
import { renderArena } from './renderer.js';

const PRESETS = [
  { name: 'Ada', color: '#ff6b6b', value: 1, operation: 'OR', speed: 5, direction: 'E' },
  { name: 'Alan', color: '#4dabf7', value: 0, operation: 'XOR', speed: 6, direction: 'S' },
  { name: 'Grace', color: '#51cf66', value: 1, operation: 'AND', speed: 4, direction: 'NW' },
  { name: 'George', color: '#fcc419', value: 0, operation: 'NOT', speed: 7, direction: 'W' },
];
const MAX_FRAME = 0.05; // clamp long frames (background tab) to keep physics stable

const $ = (selector) => document.querySelector(selector);
const el = {
  battle: $('#battle'),
  reset: $('#reset'),
  randomize: $('#randomize'),
  size: $('#arena-size'),
  clock: $('#clock'),
  fields: $('#config-fields'),
  cards: $('#bot-cards'),
  status: $('#status'),
  canvas: $('#arena'),
  board: $('#board'),
  log: $('#log'),
};

const state = {
  size: 8,
  slots: PRESETS.map((preset, i) => ({ id: `bot${i + 1}`, tile: null, ...preset })),
  cards: [],
  match: null,
  running: false,
  lastFrame: 0,
};

// ---------------------------------------------------------------- config ---

function nameErrors() {
  return validateNames(state.slots.map((s) => s.name));
}

/** Slots that take part in the match: named, valid and placed on a tile. */
function activeSlots() {
  const errors = nameErrors();
  return state.slots.filter((slot, i) => slot.name.trim() && !errors[i] && slot.tile);
}

/** Give every valid named bot a tile, and free the tiles of unnamed/invalid bots. */
function syncTiles() {
  const errors = nameErrors();
  state.slots.forEach((slot, i) => {
    if (!slot.name.trim() || errors[i]) slot.tile = null;
  });
  for (const slot of state.slots) {
    if (slot.name.trim() && !slot.tile) {
      const taken = state.slots.filter((s) => s.tile).map((s) => s.tile);
      slot.tile = randomFreeTile(state.size, taken);
    }
  }
}

function shuffleTiles() {
  state.slots.forEach((slot) => {
    slot.tile = null;
  });
  syncTiles();
}

function buildMatch() {
  const configs = activeSlots().map((slot) => ({ ...slot, name: slot.name.trim() }));
  state.match = createMatch(configs, state.size);
}

const matchInProgress = () => state.match.elapsed > 0 && state.match.status !== 'finished';

function fillSelect(select, entries) {
  select.replaceChildren(...entries.map(([value, label]) => new Option(label, value)));
}

function buildCards() {
  const template = $('#bot-card-template');
  state.slots.forEach((slot, index) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const q = (selector) => card.querySelector(selector);
    const refs = {
      name: q('.name'),
      error: q('.error'),
      value: q('.value'),
      operation: q('.operation'),
      speed: q('.speed'),
      speedOut: q('.speed-out'),
      direction: q('.direction'),
    };
    q('.swatch').style.background = slot.color;
    fillSelect(refs.operation, OPERATIONS.map((op) => [op, op]));
    fillSelect(refs.direction, Object.entries(DIRECTIONS).map(([key, d]) => [key, d.label]));
    Object.assign(refs.speed, { min: MIN_SPEED, max: MAX_SPEED, step: 1 });

    refs.name.addEventListener('input', () => updateSlot(index, { name: refs.name.value }));
    refs.value.addEventListener('change', () => updateSlot(index, { value: Number(refs.value.value) }));
    refs.operation.addEventListener('change', () => updateSlot(index, { operation: refs.operation.value }));
    refs.speed.addEventListener('input', () => updateSlot(index, { speed: Number(refs.speed.value) }));
    refs.direction.addEventListener('change', () => updateSlot(index, { direction: refs.direction.value }));

    state.cards.push(refs);
    el.cards.append(card);
  });
}

function syncCards() {
  const errors = nameErrors();
  state.slots.forEach((slot, i) => {
    const refs = state.cards[i];
    if (refs.name.value !== slot.name) refs.name.value = slot.name;
    refs.value.value = String(slot.value);
    refs.operation.value = slot.operation;
    refs.speed.value = String(slot.speed);
    refs.speedOut.textContent = String(slot.speed);
    refs.direction.value = slot.direction;
    refs.error.textContent = errors[i] ?? '';
    refs.name.classList.toggle('invalid', Boolean(errors[i]));
    refs.name.setAttribute('aria-invalid', String(Boolean(errors[i])));
  });
}

function updateSlot(index, patch) {
  Object.assign(state.slots[index], patch);
  syncTiles();
  buildMatch();
  refreshUI();
}

// -------------------------------------------------------------- controls ---

function toggleBattle() {
  if (state.running) {
    state.running = false;
    log('Battle halted.');
  } else {
    if (state.match.status === 'finished') buildMatch();
    log(state.match.elapsed > 0 ? 'Battle resumed.' : `Battle started with ${state.match.bots.length} bots.`);
    state.running = true;
  }
  refreshUI();
}

function reset() {
  state.running = false;
  shuffleTiles();
  buildMatch();
  log('Arena reset: bots placed on new random tiles.');
  refreshUI();
}

function randomize() {
  const keys = Object.keys(DIRECTIONS);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  for (const slot of state.slots) {
    slot.value = Math.round(Math.random());
    slot.operation = pick(OPERATIONS);
    slot.speed = MIN_SPEED + Math.floor(Math.random() * (MAX_SPEED - MIN_SPEED + 1));
    slot.direction = pick(keys);
  }
  buildMatch();
  refreshUI();
}

function changeSize() {
  state.size = clampArenaSize(el.size.value);
  shuffleTiles();
  buildMatch();
  refreshUI();
}

// ------------------------------------------------------ leaderboard & log ---

function renderBoard() {
  const bots = state.match.bots;
  if (bots.length === 0) {
    el.board.innerHTML = '<tr><td class="empty" colspan="6">Name some bots to fill the arena.</td></tr>';
    return;
  }
  const leader = topWinner(bots);
  el.board.replaceChildren(
    ...rankBots(bots).map((bot, i) => {
      const row = document.createElement('tr');
      row.classList.toggle('leader', bot === leader);
      row.classList.toggle('out', !bot.alive || bot.eliminated);
      const cells = [i + 1, bot.name, bot.wins, bot.losses, bot.ties, score(bot)];
      cells.forEach((value, c) => {
        const td = document.createElement('td');
        if (c === 1) {
          const dot = document.createElement('span');
          dot.className = 'dot';
          dot.style.background = bot.color;
          td.append(dot);
        }
        td.append(String(value));
        row.append(td);
      });
      return row;
    }),
  );
}

function log(message, kind = '') {
  const item = document.createElement('li');
  if (kind) item.className = kind;
  const time = document.createElement('time');
  time.textContent = formatClock(state.match.elapsed);
  item.append(time, message);
  el.log.prepend(item);
}

function formula(bot, other, result) {
  return `${bot.name}: ${describeOperation(bot.operation, bot.value, other.value)} = ${result}`;
}

function handleEvents(events) {
  for (const event of events) {
    switch (event.type) {
      case 'collision': {
        const { a, b, resultA, resultB, winner } = event;
        const detail = `${formula(a, b, resultA)} · ${formula(b, a, resultB)}`;
        if (winner === null) {
          log(`Tie! ${detail}`);
        } else {
          const [won, lost] = winner === 'a' ? [a, b] : [b, a];
          log(`${won.name} beats ${lost.name}. ${detail}`, 'ko');
        }
        break;
      }
      case 'removed':
        log(`${event.bot.name} leaves the arena.`);
        break;
      case 'victory':
        log(event.bot ? `🏆 ${event.bot.name} wins the match!` : 'No bot left standing.', 'win');
        break;
      case 'stalemate':
        log(`Stalemate: ${event.bots.map((b) => b.name).join(', ')} can only tie each other.`, 'win');
        break;
    }
  }
}

// ------------------------------------------------------------------- UI ---

function statusText() {
  const { match } = state;
  if (match.status === 'finished') {
    return match.winner ? `🏆 ${match.winner.name} wins!` : 'Stalemate — nobody can win.';
  }
  if (state.running) return `Battling… ${contenders(match).length} bots left`;
  if (match.elapsed > 0) return 'Paused';
  if (nameErrors().some(Boolean)) return 'Fix the highlighted bot names to battle.';
  if (match.bots.length < 2) return 'Name at least two bots to battle.';
  return 'Ready — press Battle!';
}

function refreshUI() {
  const locked = state.running || matchInProgress();
  el.fields.disabled = locked;
  el.size.disabled = locked;
  el.randomize.disabled = locked;
  el.battle.textContent = state.running ? 'Stop!' : 'Battle!';
  el.battle.classList.toggle('stop', state.running);
  el.battle.disabled = !state.running && (nameErrors().some(Boolean) || activeSlots().length < 2);
  el.status.textContent = statusText();
  el.status.classList.toggle('win', state.match.status === 'finished');
  el.clock.textContent = formatClock(state.match.elapsed);
  syncCards();
  renderBoard();
}

function frame(now) {
  const dt = Math.min((now - state.lastFrame) / 1000, MAX_FRAME);
  state.lastFrame = now;
  if (state.running) {
    const shownSecond = Math.floor(state.match.elapsed);
    const events = step(state.match, dt);
    if (state.match.status === 'finished') state.running = false;
    if (events.length) {
      handleEvents(events);
      refreshUI();
    } else if (Math.floor(state.match.elapsed) !== shownSecond) {
      el.clock.textContent = formatClock(state.match.elapsed);
    }
  }
  renderArena(el.canvas, state.match);
  requestAnimationFrame(frame);
}

function init() {
  fillSelect(
    el.size,
    Array.from({ length: MAX_ARENA_SIZE - MIN_ARENA_SIZE + 1 }, (_, i) => {
      const n = MIN_ARENA_SIZE + i;
      return [String(n), `${n}×${n}`];
    }),
  );
  el.size.value = String(state.size);
  buildCards();
  syncTiles();
  buildMatch();

  el.battle.addEventListener('click', toggleBattle);
  el.reset.addEventListener('click', reset);
  el.randomize.addEventListener('click', randomize);
  el.size.addEventListener('change', changeSize);

  refreshUI();
  log('Welcome! Configure your bots and press Battle!');
  requestAnimationFrame((now) => {
    state.lastFrame = now;
    frame(now);
  });
}

init();
