import { formatNumber, generate, parseNumber, summarize } from './src/rng.js';

const HISTORY_SIZE = 8;
const HISTORY_PREVIEW = 12;

const form = document.querySelector('#generator');
const fields = {
  min: form.elements.min,
  max: form.elements.max,
  decimals: form.elements.decimals,
  count: form.elements.count,
  unique: form.elements.unique,
};
const errorBox = document.querySelector('#error');
const output = document.querySelector('#output');
const stats = document.querySelector('#stats');
const copyButton = document.querySelector('#copy');
const historySection = document.querySelector('#history-section');
const historyList = document.querySelector('#history');
const clearButton = document.querySelector('#clear');

/** Most recent draw first: { label: string, values: string[] } */
const history = [];
let lastValues = [];

function readOptions() {
  return {
    min: parseNumber(fields.min.value, 'Minimum'),
    max: parseNumber(fields.max.value, 'Maximum'),
    decimals: parseNumber(fields.decimals.value, 'Decimal places'),
    count: parseNumber(fields.count.value, 'Quantity'),
    unique: fields.unique.checked,
  };
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = '';
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderResult(values, formatted, decimals) {
  output.classList.toggle('many', formatted.length > 1);
  output.replaceChildren(...formatted.map((text) => element('span', 'number', text)));
  copyButton.hidden = false;

  if (values.length > 1) {
    const { sum, mean, min, max } = summarize(values);
    const meanDecimals = Math.min(decimals + 2, 10);
    stats.textContent =
      `Lowest ${formatNumber(min, decimals)} · Highest ${formatNumber(max, decimals)} · ` +
      `Sum ${formatNumber(sum, decimals)} · Mean ${formatNumber(mean, meanDecimals)}`;
  }
  stats.hidden = values.length < 2;
}

function renderHistory() {
  historySection.hidden = history.length === 0;
  historyList.replaceChildren(
    ...history.map(({ label, values }) => {
      const item = element('li');
      const shown = values.slice(0, HISTORY_PREVIEW).join(', ');
      const hidden = values.length - HISTORY_PREVIEW;
      item.append(
        element('span', 'history-label', label),
        element('span', 'history-values', hidden > 0 ? `${shown} … +${hidden} more` : shown),
      );
      return item;
    }),
  );
}

function describe({ min, max, decimals, unique }) {
  const parts = [`${min} to ${max}`];
  if (decimals > 0) parts.push(`${decimals} dp`);
  if (unique) parts.push('unique');
  return parts.join(' · ');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const options = readOptions();
    const values = generate(options);
    const formatted = values.map((value) => formatNumber(value, options.decimals));

    clearError();
    lastValues = formatted;
    renderResult(values, formatted, options.decimals);

    history.unshift({ label: describe(options), values: formatted });
    history.length = Math.min(history.length, HISTORY_SIZE);
    renderHistory();
  } catch (error) {
    if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
    showError(error.message);
  }
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(lastValues.join(', '));
    copyButton.textContent = 'Copied!';
  } catch {
    copyButton.textContent = 'Copy failed';
  }
  setTimeout(() => {
    copyButton.textContent = 'Copy';
  }, 1500);
});

clearButton.addEventListener('click', () => {
  history.length = 0;
  renderHistory();
});
