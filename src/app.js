import {
  buildRounds,
  createTournament,
  getProgress,
  setMatchDate,
  setScore,
  setTeamName,
  updateSettings,
} from './bracket.js';
import { createBracketView } from './bracket-view.js';
import { exampleTournament } from './example.js';
import { createSettingsForm } from './settings-form.js';
import { browserStorage, clearTournament, loadTournament, saveTournament } from './storage.js';

const $ = (id) => document.getElementById(id);

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

const storage = browserStorage();
let tournament = loadTournament(storage);

const renderBracket = createBracketView($('bracket'), {
  onTeamName: (team, name) => commit(setTeamName(tournament, team, name)),
  onMatchDate: (id, date) => commit(setMatchDate(tournament, id, date)),
  onScore: (id, side, score) => {
    const match = buildRounds(tournament)
      .flatMap((round) => round.matches)
      .find((candidate) => candidate.id === id);
    commit(setScore(tournament, match, side, score));
  },
});

const fillForm = createSettingsForm($('settings'), (settings) => {
  if (!tournament) {
    commit(createTournament(settings));
  } else if (settings.teamCount === tournament.teams.length || confirmLosingResults()) {
    commit(updateSettings(tournament, settings));
  }
});

function confirmLosingResults() {
  return (
    Object.keys(tournament.matches).length === 0 ||
    window.confirm('Changing the number of teams redraws the bracket and erases match scores and dates. Continue?')
  );
}

function render() {
  const isEmpty = tournament === null;
  $('empty').hidden = !isEmpty;
  $('sheet').hidden = isEmpty;
  $('start-over').hidden = isEmpty;
  $('save').textContent = isEmpty ? 'Create bracket' : 'Update bracket';
  document.title = isEmpty ? 'Sports Bracket Generator' : `${tournament.name} bracket`;
  if (isEmpty) return;

  const { played, total } = getProgress(buildRounds(tournament));
  const [start, end] = [tournament.startDate, tournament.endDate].map((day) => new Date(day));
  $('title').textContent = tournament.name;
  $('dates').textContent = dateFormat.formatRange(start, end);
  $('progress').textContent = `${played} of ${total} matches decided`;
  renderBracket(tournament);
}

function commit(next) {
  tournament = next;
  $('storage-warning').hidden = saveTournament(storage, tournament);
  render();
}

$('example').addEventListener('click', () => {
  commit(exampleTournament);
  fillForm(tournament);
});

$('start-over').addEventListener('click', () => {
  if (!window.confirm(`Delete "${tournament.name}" and start over?`)) return;
  clearTournament(storage);
  tournament = null;
  fillForm(null);
  render();
  $('settings').elements.name.focus();
});

$('print').addEventListener('click', () => window.print());

fillForm(tournament);
render();
