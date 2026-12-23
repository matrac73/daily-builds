import { parseReal, validateField } from '../lib/dataset.js';
import { attachTemplate, emit } from '../lib/dom.js';
import { MIN_OBSERVATIONS } from '../lib/stats.js';

const styles = `
  .fields { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  label { display: block; margin-bottom: 0.3rem; font-size: 0.875rem; font-weight: 550; }
  input {
    width: 100%;
    min-height: 2.5rem;
    padding: 0.45rem 0.7rem;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
    font-variant-numeric: tabular-nums;
  }
  input[aria-invalid="true"] { border-color: var(--error); }
  .error { margin-top: 0.3rem; color: var(--error); font-size: 0.85rem; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin: 1rem 0 0.6rem; }
`;

const field = (name) => `
  <div>
    <label for="${name}">${name} value</label>
    <input id="${name}" name="${name}" type="text" inputmode="text" autocomplete="off"
      aria-describedby="${name}-error">
    <p class="error" id="${name}-error" role="alert" hidden></p>
  </div>`;

const markup = `
  <h2>Add an observation</h2>
  <form novalidate>
    <div class="fields">${field('x')}${field('y')}</div>
    <div class="actions">
      <button type="submit">Add</button>
      <button type="button" class="primary" id="calculate" disabled>Calculate</button>
    </div>
    <p class="muted" id="hint"></p>
  </form>`;

/**
 * Entry form for one (x, y) pair.
 * Emits `observation-add` with the parsed pair, and `calculate`.
 */
class ObservationForm extends HTMLElement {
  #root = attachTemplate(this, styles, markup);
  #inputs = [this.#root.querySelector('#x'), this.#root.querySelector('#y')];
  #calculate = this.#root.querySelector('#calculate');
  #count = 0;

  constructor() {
    super();
    this.#root.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      this.#submit();
    });
    this.#calculate.addEventListener('click', () => emit(this, 'calculate'));
    for (const input of this.#inputs) {
      // Judge a value once the user leaves the field, but clear errors as soon as they are fixed.
      input.addEventListener('change', () => {
        if (input.value.trim() !== '') this.#validate(input);
      });
      input.addEventListener('input', () => this.#recheck());
    }
    this.#refresh();
  }

  /** Number of observations already recorded; Calculate needs at least two. */
  set count(value) {
    this.#count = value;
    this.#refresh();
  }

  /** Empty both fields and drop any error. */
  reset() {
    for (const input of this.#inputs) {
      input.value = '';
      this.#showError(input, null);
    }
  }

  #submit() {
    const invalid = this.#inputs.filter((input) => !this.#validate(input));
    if (invalid.length > 0) {
      invalid[0].focus();
      return;
    }
    const [x, y] = this.#inputs.map((input) => parseReal(input.value));
    this.reset();
    this.#inputs[0].focus();
    emit(this, 'observation-add', { x, y });
  }

  #recheck() {
    const abandoned = this.#inputs.every((input) => input.value.trim() === '');
    for (const input of this.#inputs) {
      if (abandoned) this.#showError(input, null);
      else if (this.#hasError(input)) this.#validate(input);
    }
  }

  #validate(input) {
    const error = validateField(input.name, input.value);
    this.#showError(input, error);
    return error === null;
  }

  #hasError(input) {
    return input.getAttribute('aria-invalid') === 'true';
  }

  #showError(input, message) {
    const output = this.#root.getElementById(`${input.name}-error`);
    input.setAttribute('aria-invalid', String(message !== null));
    output.textContent = message ?? '';
    output.hidden = message === null;
    this.#refresh();
  }

  #refresh() {
    const hasErrors = this.#inputs.some((input) => this.#hasError(input));
    const missing = MIN_OBSERVATIONS - this.#count;
    this.#calculate.disabled = hasErrors || missing > 0;

    const hint = this.#root.getElementById('hint');
    if (hasErrors) hint.textContent = 'Correct the fields above to calculate.';
    else if (missing > 0) hint.textContent = `Add ${missing} more ${missing === 1 ? 'pair' : 'pairs'} to calculate.`;
    else hint.textContent = `Ready to calculate from ${this.#count} pairs.`;
  }
}

customElements.define('observation-form', ObservationForm);
