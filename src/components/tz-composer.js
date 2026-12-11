/**
 * <tz-composer> — the message box. Fires a `tz-send` event with `detail.text`
 * and remembers sent messages (Arrow Up / Arrow Down).
 */

import { baseStyles, css, h } from './dom.js';

const EXAMPLES = ['/tz @fred @nisha @ming', '/tz @channel', '/tz @sofia Europe/Paris'];

const styles = css`
  :host {
    display: block;
    padding: 0 20px 14px;
  }
  form {
    display: flex;
    gap: 8px;
    padding: 6px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface);
  }
  form:focus-within {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
  }
  input {
    flex: 1;
    min-width: 0;
    padding: 8px;
    border: 0;
    outline: 0;
    background: transparent;
    font-family: var(--font-mono);
    font-size: 14px;
  }
  form button {
    padding: 0 16px;
    border: 0;
    border-radius: 6px;
    background: var(--marker);
    color: var(--marker-text);
    font-weight: 700;
  }
  .examples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    color: var(--text-muted);
    font-size: 12px;
  }
  .examples button {
    padding: 2px 8px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--surface-raised);
    font-family: var(--font-mono);
    font-size: 12px;
  }
  .examples button:hover {
    border-color: var(--accent);
  }
`;

class TzComposer extends HTMLElement {
  #input;
  #history = [];
  #cursor = 0;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [baseStyles, styles];

    this.#input = h('input', {
      type: 'text',
      autocomplete: 'off',
      spellcheck: 'false',
      placeholder: '/tz @fred @nisha @ming',
      'aria-label': 'Message TZ bot',
      onkeydown: (event) => this.#browseHistory(event),
    });

    this.shadowRoot.append(
      h(
        'form',
        {
          onsubmit: (event) => {
            event.preventDefault();
            this.#send(this.#input.value);
          },
        },
        this.#input,
        h('button', { type: 'submit' }, 'Send'),
      ),
      h(
        'div',
        { class: 'examples' },
        'Try',
        EXAMPLES.map((example) =>
          h('button', { type: 'button', onclick: () => this.#send(example) }, example),
        ),
      ),
    );
  }

  /** Adds `@name` to the draft, starting a `/tz` command if there is none. */
  addMention(name) {
    const draft = this.#input.value.trim() || '/tz';
    this.#input.value = `${draft} @${name} `;
    this.#input.focus();
  }

  focus() {
    this.#input.focus();
  }

  #send(text) {
    const message = text.trim();
    if (!message) return;
    this.#history.push(message);
    this.#cursor = this.#history.length;
    this.#input.value = '';
    this.#input.focus();
    this.dispatchEvent(new CustomEvent('tz-send', { detail: { text: message } }));
  }

  #browseHistory(event) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step || this.#history.length === 0) return;
    event.preventDefault();
    this.#cursor = Math.min(Math.max(this.#cursor + step, 0), this.#history.length);
    this.#input.value = this.#history[this.#cursor] ?? '';
  }
}

customElements.define('tz-composer', TzComposer);
