import { sharedStyles } from './shared-styles.js';

const styles = new CSSStyleSheet();
styles.replaceSync(`
  dialog {
    width: min(26rem, calc(100vw - 2rem));
    padding: clamp(1.25rem, 4vw, 2rem);
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
  }

  dialog::backdrop {
    background: rgb(12 10 24 / 55%);
    backdrop-filter: blur(3px);
  }

  h2 {
    margin: 0 0 1rem;
    font-size: 1.3rem;
  }

  dl {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.6rem;
    margin: 0 0 1rem;
  }

  .stat {
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    padding: 0.9rem 0.4rem;
    border-radius: 14px;
    background: var(--surface-alt);
  }

  dt {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }

  dd {
    margin: 0;
    font-size: 2rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }

  .correct dd {
    color: var(--success);
  }

  .incorrect dd {
    color: var(--danger);
  }

  .summary {
    margin: 0 0 1.25rem;
    color: var(--muted);
  }

  form {
    display: flex;
    justify-content: space-between;
    gap: 0.6rem;
  }
`);

const template = document.createElement('template');
template.innerHTML = `
  <dialog aria-labelledby="title">
    <h2 id="title">Results</h2>
    <dl>
      <div class="stat correct"><dt>Correct</dt><dd data-ref="correct"></dd></div>
      <div class="stat incorrect"><dt>Incorrect</dt><dd data-ref="incorrect"></dd></div>
      <div class="stat"><dt>Accuracy</dt><dd data-ref="accuracy"></dd></div>
    </dl>
    <p class="summary" data-ref="summary"></p>
    <form method="dialog">
      <button type="button" data-ref="reset">Reset</button>
      <button class="primary" autofocus>Keep going</button>
    </form>
  </dialog>
`;

/**
 * `<results-dialog>` — a modal showing the tallies of correct and incorrect
 * answers. Assign `tally` (`{ correct, incorrect }`), call `show()` to open it
 * and listen for the `reset` event fired by its Reset button.
 */
export class ResultsDialog extends HTMLElement {
  #dialog;
  #refs = {};

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [sharedStyles, styles];
    root.append(template.content.cloneNode(true));
    this.#dialog = root.querySelector('dialog');
    for (const element of root.querySelectorAll('[data-ref]')) {
      this.#refs[element.dataset.ref] = element;
    }
    this.#refs.reset.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('reset', { bubbles: true, composed: true }));
    });
  }

  get open() {
    return this.#dialog.open;
  }

  set tally({ correct, incorrect }) {
    const total = correct + incorrect;
    this.#refs.correct.textContent = correct;
    this.#refs.incorrect.textContent = incorrect;
    this.#refs.accuracy.textContent = total ? `${Math.round((correct / total) * 100)}%` : '–';
    this.#refs.summary.textContent = total
      ? `You answered ${total} ${total === 1 ? 'card' : 'cards'} so far.`
      : 'No cards answered yet. Pick an answer to get started.';
    this.#refs.reset.disabled = total === 0;
  }

  show() {
    if (!this.#dialog.open) this.#dialog.showModal();
  }
}

customElements.define('results-dialog', ResultsDialog);
