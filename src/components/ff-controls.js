import { FIELDS, validateSettings } from '../core/settings.js';

const fieldMarkup = ({ name, label, hint, initial, optional }) => `
  <div class="field">
    <label for="${name}">${label}</label>
    <div class="input">
      <input id="${name}" name="${name}" type="text" inputmode="decimal" autocomplete="off"
        value="${initial}" placeholder="${optional ? 'no limit' : ''}"
        aria-describedby="${name}-hint ${name}-error" />
      <span class="unit" aria-hidden="true">s</span>
    </div>
    <p class="hint" id="${name}-hint">${hint}</p>
    <p class="error" id="${name}-error" role="alert"></p>
  </div>`;

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: block; }
    * { box-sizing: border-box; }
    form {
      padding: 1.25rem;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--surface);
      box-shadow: var(--shadow);
    }
    .fields {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
      gap: 1rem 1.25rem;
    }
    label { display: block; margin-bottom: 0.3rem; font-size: 0.9rem; font-weight: 650; }
    .input { position: relative; }
    input {
      width: 100%;
      padding: 0.55rem 2rem 0.55rem 0.7rem;
      border: 1.5px solid var(--line);
      border-radius: 10px;
      background: var(--bg);
      color: inherit;
      font: inherit;
      font-variant-numeric: tabular-nums;
    }
    input:focus-visible, button:focus-visible { outline: 3px solid var(--mustard); outline-offset: 2px; }
    input[aria-invalid='true'] { border-color: var(--danger); }
    input:disabled { opacity: 0.6; }
    .unit {
      position: absolute;
      inset: 0 0.75rem 0 auto;
      display: flex;
      align-items: center;
      color: var(--muted);
      pointer-events: none;
    }
    .hint, .error { margin: 0.3rem 0 0; font-size: 0.8rem; }
    .hint { color: var(--muted); }
    .error { color: var(--danger); font-weight: 600; }
    .error:empty { display: none; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.25rem; }
    button {
      padding: 0.6rem 1.4rem;
      border: 1.5px solid var(--accent);
      border-radius: 999px;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .start { background: var(--accent); color: var(--accent-ink); }
    .stop { background: transparent; color: var(--accent); }
    button:disabled { opacity: 0.4; cursor: not-allowed; }
  </style>
  <form novalidate aria-label="Simulation settings">
    <div class="fields">${FIELDS.map(fieldMarkup).join('')}</div>
    <div class="actions">
      <button type="submit" class="start">▶ Start</button>
      <button type="button" class="stop" disabled>■ Stop</button>
    </div>
  </form>`;

/**
 * The settings form. Dispatches `simulation-start` (detail: validated
 * settings in milliseconds) and `simulation-stop`. Set `running` to switch
 * between the editable and the locked state.
 */
class FastFoodControls extends HTMLElement {
  #form;
  #startButton;
  #stopButton;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#form = root.querySelector('form');
    this.#startButton = root.querySelector('.start');
    this.#stopButton = root.querySelector('.stop');

    this.#form.addEventListener('submit', (event) => this.#submit(event));
    this.#form.addEventListener('input', (event) => this.#setError(event.target, ''));
    this.#stopButton.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('simulation-stop'));
    });
  }

  set running(running) {
    this.#startButton.disabled = running;
    this.#stopButton.disabled = !running;
    for (const input of this.#form.querySelectorAll('input')) input.disabled = running;
  }

  #submit(event) {
    event.preventDefault();
    const raw = Object.fromEntries(new FormData(this.#form));
    const { valid, settings, errors } = validateSettings(raw);

    for (const input of this.#form.querySelectorAll('input')) {
      this.#setError(input, errors[input.name] ?? '');
    }
    if (valid) {
      this.dispatchEvent(new CustomEvent('simulation-start', { detail: settings }));
    } else {
      this.#form.querySelector('[aria-invalid="true"]').focus();
    }
  }

  #setError(input, message) {
    input.setAttribute('aria-invalid', String(message !== ''));
    this.shadowRoot.getElementById(`${input.name}-error`).textContent = message;
  }
}

customElements.define('ff-controls', FastFoodControls);
