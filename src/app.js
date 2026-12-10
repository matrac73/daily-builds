// Browser entry point: wires the DOM to the pure poll logic and the store.

import { castVote, cleanName, createPoll, isOwner, retractVote, tally, voteOf } from './polls.js';
import { seedPolls } from './seed.js';
import { createStore } from './store.js';

const store = createStore(localStorage, { seed: seedPolls });
let state = store.load();

const $ = (id) => document.getElementById(id);
const dom = {
  signIn: $('sign-in'),
  signedIn: $('signed-in'),
  currentUser: $('current-user'),
  signOut: $('sign-out'),
  notice: $('notice'),
  polls: $('polls'),
  newPoll: $('new-poll'),
  newPollFields: $('new-poll-fields'),
  newPollHint: $('new-poll-hint'),
};

/** Small createElement helper: el('button', { className: 'x' }, 'Label'). */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  const { dataset = {}, ...rest } = props;
  Object.assign(node, rest);
  Object.assign(node.dataset, dataset);
  node.append(...children);
  return node;
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function notify(message, isError = false) {
  dom.notice.textContent = message;
  dom.notice.classList.toggle('error', isError);
}

function commit(nextState, message = '') {
  state = nextState;
  store.save(state);
  notify(message);
  render();
}

function updatePoll(pollId, change) {
  return {
    ...state,
    polls: state.polls.map((poll) => (poll.id === pollId ? change(poll) : poll)),
  };
}

function renderBallot(poll) {
  const buttons = poll.options.map((option) =>
    el(
      'button',
      {
        type: 'button',
        className: 'option',
        disabled: state.user === null,
        dataset: { action: 'vote', option: option.id },
      },
      option.label,
    ),
  );
  return el('div', { className: 'options' }, ...buttons);
}

function renderResults(poll, choice) {
  const rows = tally(poll).results.map((result) => {
    const fill = el('span', { className: 'fill' });
    fill.style.width = `${result.percent}%`;

    const label = el('span', { className: 'label' }, result.label);
    if (result.id === choice) label.append(el('span', { className: 'badge' }, 'Your vote'));

    return el(
      'li',
      { className: `result${result.leading ? ' leading' : ''}` },
      fill,
      label,
      el('span', { className: 'count' }, `${plural(result.votes, 'vote')} · ${result.percent}%`),
    );
  });
  return el('ul', { className: 'results' }, ...rows);
}

function renderPoll(poll) {
  const choice = state.user === null ? null : voteOf(poll, state.user);
  const hasVoted = choice !== null;
  const total = plural(tally(poll).total, 'vote');

  const footer = el('footer', { className: 'poll-footer' });
  if (hasVoted) {
    footer.append(
      el('span', {}, `${total} in total`),
      el('button', { type: 'button', className: 'link', dataset: { action: 'retract' } }, 'Change my vote'),
    );
  } else {
    const hint = state.user === null ? 'sign in to vote' : 'vote to see the results';
    footer.append(el('span', {}, `${total} so far · ${hint}`));
  }
  if (state.user !== null && isOwner(poll, state.user)) {
    footer.append(
      el('button', { type: 'button', className: 'link danger', dataset: { action: 'delete' } }, 'Delete poll'),
    );
  }

  return el(
    'article',
    { className: 'card poll', tabIndex: -1, dataset: { poll: poll.id } },
    el('h3', {}, poll.question),
    hasVoted ? renderResults(poll, choice) : renderBallot(poll),
    footer,
  );
}

function render() {
  const signedIn = state.user !== null;
  dom.signIn.hidden = signedIn;
  dom.signedIn.hidden = !signedIn;
  dom.currentUser.textContent = state.user ?? '';
  dom.newPollFields.disabled = !signedIn;
  dom.newPollHint.hidden = signedIn;

  dom.polls.replaceChildren(
    ...(state.polls.length > 0
      ? state.polls.map(renderPoll)
      : [el('p', { className: 'card empty' }, 'No polls yet. Start the first one below.')]),
  );
}

/** Keeps keyboard focus on the poll that was just re-rendered. */
function focusPoll(pollId) {
  dom.polls.querySelector(`[data-poll="${CSS.escape(pollId)}"]`)?.focus();
}

dom.polls.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || state.user === null) return;

  const pollId = button.closest('[data-poll]').dataset.poll;
  const { action, option } = button.dataset;

  if (action === 'vote') {
    commit(updatePoll(pollId, (poll) => castVote(poll, state.user, option)), 'Your vote was counted.');
    focusPoll(pollId);
  } else if (action === 'retract') {
    commit(updatePoll(pollId, (poll) => retractVote(poll, state.user)), 'Your vote was removed. Pick again.');
    focusPoll(pollId);
  } else if (action === 'delete' && confirm('Delete this poll and all its votes?')) {
    commit({ ...state, polls: state.polls.filter((poll) => poll.id !== pollId) }, 'Poll deleted.');
  }
});

dom.signIn.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const user = cleanName(new FormData(dom.signIn).get('name'));
    dom.signIn.reset();
    commit({ ...state, user }, `Welcome, ${user}!`);
  } catch (error) {
    notify(error.message, true);
  }
});

dom.signOut.addEventListener('click', () => {
  commit({ ...state, user: null }, 'You are signed out.');
});

dom.newPoll.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(dom.newPoll);
  try {
    const poll = createPoll({
      question: form.get('question'),
      options: form.get('options').split('\n'),
      createdBy: state.user,
    });
    dom.newPoll.reset();
    commit({ ...state, polls: [poll, ...state.polls] }, 'Your poll is live.');
    focusPoll(poll.id);
  } catch (error) {
    notify(error.message, true);
  }
});

// Another tab changed the saved state: pick it up so results stay current.
window.addEventListener('storage', (event) => {
  if (event.key === store.key || event.key === null) {
    state = store.load();
    render();
  }
});

render();
