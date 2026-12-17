import { splitInlineCode } from '../text.js';
import { sharedStyles } from './shared-styles.js';

const styles = new CSSStyleSheet();
styles.replaceSync(`
  :host {
    display: block;
    perspective: 1600px;
  }

  .card {
    display: grid;
    transform-style: preserve-3d;
    transition: transform 0.6s cubic-bezier(0.4, 0.1, 0.2, 1);
  }

  .card.flipped {
    transform: rotateY(180deg);
  }

  /* Both faces share one grid cell, so the card is as tall as the taller one. */
  .face {
    grid-area: 1 / 1;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: clamp(1.25rem, 4vw, 2rem);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }

  .back {
    transform: rotateY(180deg);
  }

  .eyebrow {
    margin: 0;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--accent);
  }

  h2 {
    margin: 0;
    font-size: clamp(1.15rem, 3.2vw, 1.4rem);
    line-height: 1.35;
    text-wrap: balance;
  }

  .choices {
    display: grid;
    gap: 0.6rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .choice {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    width: 100%;
    padding: 0.7rem 0.9rem;
    border-radius: 14px;
    font-weight: 500;
    text-align: left;
  }

  .choice:hover:not(:disabled) {
    background: var(--surface-alt);
  }

  .choice:disabled {
    cursor: default;
    opacity: 1;
    color: var(--muted);
  }

  .letter {
    flex: none;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    background: var(--surface-alt);
    border: 1px solid var(--border);
    font-weight: 700;
    color: var(--text);
  }

  .text {
    flex: 1;
    overflow-wrap: anywhere;
  }

  .choice code {
    background: none;
    border: none;
    padding: 0;
    font-size: 1em;
  }

  .choice.correct,
  .choice.wrong {
    color: var(--text);
    font-weight: 600;
  }

  .choice.correct {
    background: var(--success-bg);
    border-color: var(--success);
  }

  .choice.wrong {
    background: var(--danger-bg);
    border-color: var(--danger);
  }

  .choice.correct .letter {
    background: var(--success);
    border-color: var(--success);
    color: var(--success-bg);
  }

  .choice.wrong .letter {
    background: var(--danger);
    border-color: var(--danger);
    color: var(--danger-bg);
  }

  /* A mark in addition to the colour, so the result never relies on hue alone. */
  .choice.correct::after,
  .choice.wrong::after {
    font-weight: 700;
  }

  .choice.correct::after {
    content: '✓';
    color: var(--success);
  }

  .choice.wrong::after {
    content: '✕';
    color: var(--danger);
  }

  .feedback {
    margin: 0;
    min-height: 2.9rem;
    display: flex;
    align-items: center;
    padding: 0.6rem 0.9rem;
    border-radius: 12px;
    font-weight: 600;
    color: var(--muted);
    background: var(--surface-alt);
  }

  .feedback.success {
    color: var(--success);
    background: var(--success-bg);
  }

  .feedback.error {
    color: var(--danger);
    background: var(--danger-bg);
  }

  .answer {
    margin: 0;
    font-weight: 600;
  }

  .info {
    margin: 0;
    flex: 1;
    line-height: 1.65;
  }

  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.6rem;
    margin-top: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    .card {
      transition: none;
    }
  }
`);

const template = document.createElement('template');
template.innerHTML = `
  <div class="card">
    <section class="face front" aria-label="Question">
      <p class="eyebrow" data-ref="category"></p>
      <h2 data-ref="question"></h2>
      <ol class="choices" data-ref="choices"></ol>
      <p class="feedback" role="status" data-ref="feedback"></p>
      <footer>
        <button type="button" data-ref="more">More info</button>
        <button type="button" class="primary" data-ref="next">Next question</button>
      </footer>
    </section>
    <section class="face back" aria-label="More information" inert>
      <p class="eyebrow">More info</p>
      <h2 data-ref="back-question"></h2>
      <p class="answer" data-ref="answer"></p>
      <p class="info" data-ref="info"></p>
      <footer>
        <button type="button" data-ref="back">Back to question</button>
      </footer>
    </section>
  </div>
`;

/** Sets an element's content from deck text, rendering `backticked` spans as code. */
function fill(element, text) {
  element.replaceChildren(
    ...splitInlineCode(text).map(({ value, code }) => {
      if (!code) return value;
      const node = document.createElement('code');
      node.textContent = value;
      return node;
    }),
  );
}

/**
 * `<flash-card>` — displays one card: the question and its lettered answers on
 * the front, extra information on the back.
 *
 * Purely presentational: assign `view` (`{ card, choices, selected }`) to
 * render, and listen for the `answer` (`detail.index`) and `next` events.
 */
export class FlashCard extends HTMLElement {
  #refs = {};
  #choices = null;
  #answered = false;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [sharedStyles, styles];
    root.append(template.content.cloneNode(true));
    for (const element of root.querySelectorAll('[data-ref]')) {
      this.#refs[element.dataset.ref] = element;
    }
    this.#refs.card = root.querySelector('.card');
    this.#refs.front = root.querySelector('.front');
    this.#refs.backFace = root.querySelector('.back');

    this.#refs.choices.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (button) this.#emit('answer', { index: Number(button.dataset.index) });
    });
    this.#refs.next.addEventListener('click', () => this.#emit('next'));
    this.#refs.more.addEventListener('click', () => this.#flip(true));
    this.#refs.back.addEventListener('click', () => this.#flip(false));
  }

  set view({ card, choices, selected }) {
    // The session creates a new choices array for every card it presents.
    if (choices !== this.#choices) {
      this.#choices = choices;
      this.#answered = false;
      this.#build(card, choices);
    }
    this.#sync(choices, selected);
  }

  #build(card, choices) {
    const refs = this.#refs;
    this.#flip(false, { focus: false });
    refs.category.textContent = card.category;
    fill(refs.question, card.question);
    fill(refs['back-question'], card.question);
    fill(refs.info, card.info);
    refs.answer.replaceChildren('Answer: ');
    const answer = document.createElement('span');
    fill(answer, card.answer);
    refs.answer.append(answer);

    refs.choices.replaceChildren(
      ...choices.map((choice, index) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'choice';
        button.dataset.index = index;
        const letter = document.createElement('span');
        letter.className = 'letter';
        letter.textContent = choice.letter;
        const text = document.createElement('span');
        text.className = 'text';
        fill(text, choice.text);
        button.append(letter, text);
        item.append(button);
        return item;
      }),
    );
  }

  #sync(choices, selected) {
    const refs = this.#refs;
    const answered = selected !== null;
    const buttons = refs.choices.querySelectorAll('button');
    choices.forEach((choice, index) => {
      const button = buttons[index];
      button.disabled = answered;
      button.classList.toggle('correct', answered && choice.correct);
      button.classList.toggle('wrong', answered && index === selected && !choice.correct);
    });

    const success = answered && choices[selected].correct;
    refs.feedback.classList.toggle('success', success);
    refs.feedback.classList.toggle('error', answered && !success);
    if (!answered) {
      refs.feedback.textContent = 'Pick the answer you think is right.';
    } else if (success) {
      refs.feedback.textContent = 'Congratulations, that is correct!';
    } else {
      const correct = choices.find((choice) => choice.correct);
      refs.feedback.textContent = `Wrong answer. The correct one was ${correct.letter}.`;
    }

    refs.more.disabled = !answered;
    refs.more.title = answered ? '' : 'Answer the question to unlock more info';

    if (answered && !this.#answered) refs.next.focus();
    this.#answered = answered;
  }

  #flip(flipped, { focus = true } = {}) {
    const refs = this.#refs;
    refs.card.classList.toggle('flipped', flipped);
    refs.front.inert = flipped;
    refs.backFace.inert = !flipped;
    if (focus) (flipped ? refs.back : refs.more).focus();
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
}

customElements.define('flash-card', FlashCard);
