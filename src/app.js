import { ConversionError, convert } from './roman.js';

const DIRECTION_LABELS = {
  'roman-to-decimal': 'Roman → Decimal',
  'decimal-to-roman': 'Decimal → Roman',
};

const form = document.querySelector('#converter');
const input = document.querySelector('#value');
const errorEl = document.querySelector('#error');
const directionEl = document.querySelector('#direction');
const resultEl = document.querySelector('#result');
const breakdownEl = document.querySelector('#breakdown');
const examplesEl = document.querySelector('#examples');

function setError(message) {
  errorEl.textContent = message;
  errorEl.hidden = message === '';
  input.setAttribute('aria-invalid', String(message !== ''));
}

function showIdle() {
  setError('');
  directionEl.textContent = 'Result';
  resultEl.textContent = '—';
  resultEl.classList.remove('is-roman');
  breakdownEl.replaceChildren();
}

function showResult({ direction, roman, decimal, parts }) {
  const toRoman = direction === 'decimal-to-roman';
  setError('');
  directionEl.textContent = DIRECTION_LABELS[direction];
  resultEl.textContent = toRoman ? roman : String(decimal);
  resultEl.classList.toggle('is-roman', toRoman);
  breakdownEl.replaceChildren(
    ...parts.map(({ symbol, value }) => {
      const item = document.createElement('li');
      const symbolEl = document.createElement('span');
      symbolEl.className = 'part-symbol';
      symbolEl.textContent = symbol;
      const valueEl = document.createElement('span');
      valueEl.className = 'part-value';
      valueEl.textContent = String(value);
      item.append(symbolEl, valueEl);
      return item;
    }),
  );
}

/** Converts the current input. An empty field is only an error on explicit submit. */
function render({ reportEmpty }) {
  if (input.value.trim() === '' && !reportEmpty) {
    showIdle();
    return;
  }
  try {
    showResult(convert(input.value));
  } catch (error) {
    if (!(error instanceof ConversionError)) throw error;
    showIdle();
    setError(error.message);
  }
}

/** Keeps the address bar shareable: ?q=MCMXCIV reopens the same conversion. */
function syncUrl() {
  const text = input.value.trim();
  const url = new URL(window.location.href);
  if (text === '') url.searchParams.delete('q');
  else url.searchParams.set('q', text);
  window.history.replaceState(null, '', url);
}

input.addEventListener('input', () => render({ reportEmpty: false }));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  render({ reportEmpty: true });
  syncUrl();
});

examplesEl.addEventListener('click', (event) => {
  const example = event.target.closest('[data-example]')?.dataset.example;
  if (example === undefined) return;
  input.value = example;
  render({ reportEmpty: false });
  syncUrl();
  input.focus();
});

const initial = new URLSearchParams(window.location.search).get('q');
if (initial) {
  input.value = initial;
  render({ reportEmpty: false });
}
