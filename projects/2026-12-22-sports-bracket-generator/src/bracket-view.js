import { buildRounds, getChampion, teamLabel } from './bracket.js';
import { matchWarning, parseScore } from './validation.js';

function element(tag, className, props = {}) {
  return Object.assign(document.createElement(tag), { className, ...props });
}

function createSlot({ match, side, handlers }) {
  const team = match.teams[side];
  const isEditable = match.round === 0 && team !== null;

  const root = element('div', 'slot');
  const seed = element('span', 'slot-seed');
  const name = isEditable
    ? element('input', 'slot-name', { type: 'text', maxLength: 40, autocomplete: 'off' })
    : element('span', 'slot-name');
  root.append(seed, name);

  if (isEditable) {
    name.placeholder = `Team ${team + 1}`;
    name.setAttribute('aria-label', `Name of team ${team + 1}`);
    name.addEventListener('input', () => handlers.onTeamName(team, name.value));
  }

  let score = null;
  if (!match.isBye) {
    score = element('input', 'slot-score', { type: 'text', inputMode: 'numeric', maxLength: 4 });
    score.addEventListener('change', () =>
      handlers.onScore(match.id, side, parseScore(score.value)),
    );
    root.append(score);
  }

  function update(tournament, current) {
    const currentTeam = current.teams[side];
    const label = currentTeam === null ? '' : teamLabel(tournament, currentTeam);

    root.classList.toggle('is-winner', !current.isBye && currentTeam !== null && currentTeam === current.winner);
    root.classList.toggle('is-loser', current.winner !== null && currentTeam !== current.winner);
    seed.textContent = currentTeam === null ? '' : currentTeam + 1;

    if (isEditable) {
      if (name.value !== tournament.teams[team]) name.value = tournament.teams[team];
    } else {
      name.textContent = label || (current.isBye ? 'Bye' : 'To be decided');
    }

    if (score) {
      score.disabled = !current.ready;
      score.value = current.scores[side] ?? '';
      score.setAttribute('aria-label', `Score for ${label || 'undecided team'}`);
    }
  }

  return { root, update };
}

function createMatch({ match, roundName, handlers }) {
  const cell = element('li', 'cell');
  const card = element('div', 'match');
  const slots = [0, 1].map((side) => createSlot({ match, side, handlers }));
  const footer = element('div', 'match-footer');
  const status = element('span', 'match-status');

  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', `${roundName}, match ${match.index + 1}`);
  card.append(...slots.map((slot) => slot.root), footer);
  cell.append(card);

  let date = null;
  if (match.isBye) {
    card.classList.add('is-bye');
    status.textContent = 'Goes straight through';
  } else {
    date = element('input', 'match-date', { type: 'date' });
    date.setAttribute('aria-label', `Date of ${roundName}, match ${match.index + 1}`);
    date.addEventListener('change', () => handlers.onMatchDate(match.id, date.value));
    status.setAttribute('role', 'status');
    footer.append(date);
  }
  footer.append(status);

  function update(tournament, current) {
    cell.classList.toggle('is-decided', current.winner !== null);
    cell.classList.toggle('is-ready', current.ready);
    slots.forEach((slot) => slot.update(tournament, current));
    if (!date) return;

    date.min = tournament.startDate;
    date.max = tournament.endDate;
    if (date.value !== current.date) date.value = current.date;
    date.classList.toggle('is-empty', !current.date);
    status.textContent = matchWarning(tournament, current) ?? '';
  }

  return { root: cell, update };
}

function createColumn(title, cells) {
  const column = element('section', 'round');
  const list = element('ol', 'cells');
  list.append(...cells);
  column.append(element('h3', 'round-name', { textContent: title }), list);
  return column;
}

/**
 * Draws the bracket in `container`. The DOM is built once per bracket shape
 * and then updated in place, so typing never loses focus.
 */
export function createBracketView(container, handlers) {
  let teamCount = null;
  let updaters = [];
  let championCell;
  let championName;

  function build(rounds) {
    updaters = [];
    const columns = rounds.map(({ name, matches }) => {
      const views = matches.map((match) => createMatch({ match, roundName: name, handlers }));
      updaters.push(views.map((view) => view.update));
      return createColumn(name, views.map((view) => view.root));
    });

    championCell = element('li', 'cell champion-cell');
    championName = element('p', 'champion');
    championName.setAttribute('role', 'status');
    championCell.append(championName);
    container.replaceChildren(...columns, createColumn('Champion', [championCell]));
  }

  return function render(tournament) {
    const rounds = buildRounds(tournament);
    if (tournament.teams.length !== teamCount) {
      teamCount = tournament.teams.length;
      build(rounds);
    }

    rounds.forEach(({ matches }, r) =>
      matches.forEach((match, i) => updaters[r][i](tournament, match)),
    );

    const champion = getChampion(rounds);
    championCell.classList.toggle('is-ready', champion !== null);
    championName.textContent = champion === null ? 'To be decided' : teamLabel(tournament, champion);
  };
}
