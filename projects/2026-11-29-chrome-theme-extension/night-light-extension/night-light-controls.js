/**
 * <night-light-controls> — mode toggle, schedule and warmth slider.
 *
 * Storage-agnostic: assign `.settings`, listen for `change` (detail = new
 * settings). Used by both the extension popup and the Themewright web app.
 * Themeable through --nl-fg, --nl-muted, --nl-surface, --nl-line, --nl-accent.
 */
import { MODES, normalizeSettings, statusText } from './nightlight.js';

const MODE_LABELS = { auto: 'Auto', on: 'On', off: 'Off' };

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: block;
      color: var(--nl-fg, #e8eaf0);
      font: inherit;
    }
    .modes {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      padding: 4px;
      border-radius: 10px;
      background: var(--nl-surface, #11131a);
      border: 1px solid var(--nl-line, #2a2f3d);
    }
    button {
      font: inherit;
      color: inherit;
      padding: 0.45rem 0.5rem;
      border: 0;
      border-radius: 7px;
      background: transparent;
      cursor: pointer;
    }
    button[aria-pressed="true"] {
      background: var(--nl-accent, #ffb45c);
      color: #1a1206;
      font-weight: 600;
    }
    button:focus-visible, input:focus-visible {
      outline: 2px solid var(--nl-accent, #ffb45c);
      outline-offset: 2px;
    }
    .status {
      margin: 0.75rem 0;
      color: var(--nl-muted, #9aa3b5);
      font-size: 0.9em;
      min-height: 1.3em;
    }
    .schedule {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }
    .schedule[aria-disabled="true"] { opacity: 0.5; }
    label {
      display: grid;
      gap: 0.3rem;
      font-size: 0.85em;
      color: var(--nl-muted, #9aa3b5);
    }
    input[type="time"] {
      font: inherit;
      color: var(--nl-fg, #e8eaf0);
      background: var(--nl-surface, #11131a);
      border: 1px solid var(--nl-line, #2a2f3d);
      border-radius: 8px;
      padding: 0.4rem 0.5rem;
      color-scheme: dark;
    }
    .warmth { margin-top: 0.9rem; }
    .warmth span { display: flex; justify-content: space-between; }
    input[type="range"] {
      width: 100%;
      margin: 0;
      accent-color: var(--nl-accent, #ffb45c);
    }
  </style>
  <div class="modes" role="group" aria-label="Night light mode">
    ${MODES.map((mode) => `<button type="button" data-mode="${mode}">${MODE_LABELS[mode]}</button>`).join('')}
  </div>
  <p class="status" role="status"></p>
  <div class="schedule">
    <label>Turns on at <input type="time" name="start" required></label>
    <label>Turns off at <input type="time" name="end" required></label>
  </div>
  <label class="warmth">
    <span>Warmth <output></output></span>
    <input type="range" name="intensity" min="0.1" max="1" step="0.05">
  </label>
`;

class NightLightControls extends HTMLElement {
  #settings = normalizeSettings();
  #timer = null;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));

    root.querySelector('.modes').addEventListener('click', (event) => {
      const mode = event.target.closest('button')?.dataset.mode;
      if (mode) this.#commit({ mode });
    });
    root.addEventListener('input', (event) => {
      const { name, value } = event.target;
      // A half-cleared time field reports ''; wait until it is complete again.
      if (name && value !== '') this.#commit({ [name]: value });
    });
  }

  get settings() {
    return this.#settings;
  }

  set settings(value) {
    this.#settings = normalizeSettings(value);
    this.#render();
  }

  connectedCallback() {
    this.#render();
    // The status line depends on the clock, not only on the settings.
    this.#timer = setInterval(() => this.#render(), 30_000);
  }

  disconnectedCallback() {
    clearInterval(this.#timer);
  }

  #commit(patch) {
    this.#settings = normalizeSettings({ ...this.#settings, ...patch });
    this.#render();
    this.dispatchEvent(new CustomEvent('change', { detail: this.#settings }));
  }

  #render() {
    const root = this.shadowRoot;
    const { mode, start, end, intensity } = this.#settings;
    for (const button of root.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    root.querySelector('.status').textContent = statusText(this.#settings, new Date());
    root.querySelector('.schedule').setAttribute('aria-disabled', String(mode !== 'auto'));
    const values = { start, end, intensity: String(intensity) };
    for (const [name, value] of Object.entries(values)) {
      const input = root.querySelector(`[name="${name}"]`);
      if (input.value !== value) input.value = value;
    }
    root.querySelector('output').textContent = `${Math.round(intensity * 100)}%`;
  }
}

customElements.define('night-light-controls', NightLightControls);
