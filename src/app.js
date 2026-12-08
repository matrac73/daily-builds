import { COINS, formatDollars, makeChange, parseDollars } from './money.js';

/** Coins drawn per denomination before the pile collapses into a "+N" badge. */
const MAX_DRAWN_COINS = 8;

const form = document.querySelector('#converter');
const input = document.querySelector('#amount');
const error = document.querySelector('#error');
const total = document.querySelector('#total');
const totalUnit = document.querySelector('#total-unit');
const summary = document.querySelector('#summary');
const coinList = document.querySelector('#coins');

const number = (value) => value.toLocaleString('en-US');
const pluralize = (count, singular, plural) => (count === 1 ? singular : plural);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Build one card per denomination and return a function that updates its count. */
function createCoinCard(coin) {
  const card = element('li', 'coin-card');
  const pile = element('div', 'pile');
  pile.setAttribute('aria-hidden', 'true');
  const count = element('strong', 'coin-card__count', '0');
  const name = element('span', 'coin-card__name', coin.plural);
  const value = element('span', 'coin-card__value', `${coin.value}¢ each`);

  card.append(pile, count, name, value);
  coinList.append(card);

  return (amount) => {
    card.classList.toggle('coin-card--empty', amount === 0);
    count.textContent = number(amount);
    name.textContent = pluralize(amount, coin.singular, coin.plural);

    const drawn = Math.min(amount, MAX_DRAWN_COINS);
    const discs = Array.from({ length: drawn }, () =>
      element('span', `coin coin--${coin.id}`, `${coin.value}¢`),
    );
    if (amount > drawn) {
      discs.push(element('span', 'pile__more', `+${number(amount - drawn)}`));
    }
    pile.replaceChildren(...discs);
  };
}

const updateCard = Object.fromEntries(COINS.map((coin) => [coin.id, createCoinCard(coin)]));

function showChange(cents) {
  const { coins, totalCoins } = makeChange(cents);

  total.textContent = number(cents);
  totalUnit.textContent = pluralize(cents, 'cent', 'cents');
  summary.textContent =
    cents === 0
      ? 'No coins needed.'
      : `${formatDollars(cents)} = ${number(totalCoins)} ${pluralize(totalCoins, 'coin', 'coins')}`;

  for (const coin of coins) updateCard[coin.id](coin.count);
}

function render() {
  const result = parseDollars(input.value);
  const isEmpty = !result.ok && result.reason === 'empty';
  const hasError = !result.ok && !isEmpty;

  input.setAttribute('aria-invalid', String(hasError));
  error.textContent = hasError ? result.message : '';

  // While the input is invalid, keep the last valid breakdown on screen but dim it.
  document.body.classList.toggle('is-stale', hasError);
  if (result.ok) showChange(result.cents);
  else if (isEmpty) showChange(0);
}

input.addEventListener('input', render);
form.addEventListener('submit', (event) => event.preventDefault());

form.addEventListener('click', (event) => {
  const button = event.target.closest('[data-example]');
  if (!button) return;
  input.value = button.dataset.example;
  input.focus();
  render();
});

render();
