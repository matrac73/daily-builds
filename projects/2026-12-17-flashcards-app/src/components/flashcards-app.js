import { deck } from '../deck.js';
import { QuizSession } from '../quiz.js';
import { sharedStyles } from './shared-styles.js';
import './flash-card.js';
import './results-dialog.js';

const styles = new CSSStyleSheet();
styles.replaceSync(`
  :host {
    display: block;
  }

  header {
    text-align: center;
    margin-bottom: 1.5rem;
  }

  h1 {
    margin: 0;
    font-size: clamp(1.8rem, 6vw, 2.4rem);
    letter-spacing: -0.02em;
  }

  .subtitle {
    margin: 0.2rem 0 0;
    color: var(--muted);
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.9rem;
  }

  .progress {
    margin: 0 auto 0 0;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }

  .hint {
    margin: 1.25rem 0 0;
    text-align: center;
    font-size: 0.9rem;
    color: var(--muted);
  }

  kbd {
    font-family: var(--mono);
    font-size: 0.85em;
    padding: 0.1em 0.45em;
    border: 1px solid var(--border);
    border-bottom-width: 2px;
    border-radius: 6px;
    background: var(--surface);
  }

  @media (hover: none) {
    .hint {
      display: none;
    }
  }
`);

const template = document.createElement('template');
template.innerHTML = `
  <header>
    <h1>FlashCards</h1>
    <p class="subtitle" data-ref="subtitle"></p>
  </header>
  <main>
    <div class="toolbar">
      <p class="progress" data-ref="progress"></p>
      <button type="button" data-ref="shuffle">Shuffle</button>
      <button type="button" data-ref="results">Results</button>
    </div>
    <flash-card></flash-card>
    <p class="hint">
      Tip: press <kbd>A</kbd>–<kbd>D</kbd> to answer and <kbd>N</kbd> for the next question.
    </p>
  </main>
  <results-dialog></results-dialog>
`;

/**
 * `<flashcards-app>` — the application shell. Owns the quiz session and wires
 * it to the presentational `<flash-card>` and `<results-dialog>` components.
 */
export class FlashcardsApp extends HTMLElement {
  #session = new QuizSession(deck.cards);
  #refs = {};
  #card;
  #results;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [sharedStyles, styles];
    root.append(template.content.cloneNode(true));
    for (const element of root.querySelectorAll('[data-ref]')) {
      this.#refs[element.dataset.ref] = element;
    }
    this.#card = root.querySelector('flash-card');
    this.#results = root.querySelector('results-dialog');
    this.#refs.subtitle.textContent = deck.title;

    this.#card.addEventListener('answer', (event) => this.#answer(event.detail.index));
    this.#card.addEventListener('next', () => this.#next());
    this.#refs.shuffle.addEventListener('click', () => {
      this.#session.shuffle();
      this.#render();
    });
    this.#refs.results.addEventListener('click', () => {
      this.#results.tally = this.#session.tally;
      this.#results.show();
    });
    this.#results.addEventListener('reset', () => {
      this.#session.reset();
      this.#results.tally = this.#session.tally;
    });

    this.#render();
  }

  connectedCallback() {
    document.addEventListener('keydown', this.#onKeydown);
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this.#onKeydown);
  }

  #onKeydown = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || this.#results.open) return;
    const key = event.key.toUpperCase();
    if (key === 'N') {
      this.#next();
      return;
    }
    const index = this.#session.choices.findIndex((choice) => choice.letter === key);
    if (index !== -1) this.#answer(index);
  };

  #answer(index) {
    if (this.#session.answer(index) !== null) this.#render();
  }

  #next() {
    this.#session.next();
    this.#render();
  }

  #render() {
    const { card, choices, selected, position, size } = this.#session;
    this.#refs.progress.textContent = `Card ${position} of ${size}`;
    this.#card.view = { card, choices, selected };
  }
}

customElements.define('flashcards-app', FlashcardsApp);
