import './components/data-loader.js';
import './components/observation-form.js';
import './components/observation-table.js';
import './components/results-panel.js';
import './components/scatter-plot.js';
import { analyze } from './lib/stats.js';

/** Keeps the SVG and the table responsive when a very large file is loaded. */
const MAX_OBSERVATIONS = 5000;
const EMPTY = { points: [], labels: { x: 'x', y: 'y' } };

const form = document.querySelector('observation-form');
const table = document.querySelector('observation-table');
const plot = document.querySelector('scatter-plot');
const results = document.querySelector('results-panel');
const notice = document.querySelector('#notice');
const noticeText = document.querySelector('#notice-text');
const undoButton = document.querySelector('#undo');

let dataset = EMPTY;
let replacedDataset = null;

function render(analysis = null) {
  form.count = dataset.points.length;
  table.render(dataset);
  plot.render(dataset, analysis?.line ?? null);
  results.render(analysis, dataset.labels);
}

function showNotice(message, isError = false) {
  notice.hidden = message === '';
  notice.classList.toggle('error', isError);
  noticeText.textContent = message;
  undoButton.hidden = replacedDataset === null;
}

/** Any edit goes through here: it discards the previous results, which no longer match the data. */
function editPoints(points) {
  dataset = { ...dataset, points };
  replacedDataset = null;
  showNotice('');
  render();
}

/** Swap the whole data set, keeping the old one for Undo if it held anything. */
function replaceDataset(next, message) {
  replacedDataset = dataset.points.length > 0 ? dataset : null;
  dataset = next;
  form.reset();
  showNotice(message);
  render();
}

function describeLoad({ name, points, skippedLines }) {
  const kept = Math.min(points.length, MAX_OBSERVATIONS);
  const parts = [`Loaded ${kept} ${kept === 1 ? 'pair' : 'pairs'} from ${name}.`];
  if (points.length > kept) parts.push(`The file has ${points.length}; only the first ${kept} are used.`);
  if (skippedLines.length > 0) {
    const listed = skippedLines.slice(0, 5).join(', ');
    const more = skippedLines.length > 5 ? ` and ${skippedLines.length - 5} more` : '';
    parts.push(`Skipped unreadable ${skippedLines.length === 1 ? 'line' : 'lines'} ${listed}${more}.`);
  }
  return parts.join(' ');
}

document.addEventListener('observation-add', ({ detail }) => {
  if (dataset.points.length >= MAX_OBSERVATIONS) {
    showNotice(`The limit is ${MAX_OBSERVATIONS} pairs. Remove one to add another.`, true);
    return;
  }
  editPoints([...dataset.points, detail]);
});

document.addEventListener('observation-remove', ({ detail }) => {
  editPoints(dataset.points.filter((_, index) => index !== detail.index));
});

document.addEventListener('calculate', () => render(analyze(dataset.points)));

document.addEventListener('dataset-load', ({ detail }) => {
  const next = {
    points: detail.points.slice(0, MAX_OBSERVATIONS),
    labels: detail.labels ?? EMPTY.labels,
  };
  replaceDataset(next, describeLoad(detail));
});

document.addEventListener('dataset-error', ({ detail }) => showNotice(detail.message, true));

document.addEventListener('dataset-clear', () => replaceDataset(EMPTY, 'Cleared all pairs.'));

undoButton.addEventListener('click', () => {
  dataset = replacedDataset;
  replacedDataset = null;
  showNotice('Restored the previous pairs.');
  render();
});

render();
