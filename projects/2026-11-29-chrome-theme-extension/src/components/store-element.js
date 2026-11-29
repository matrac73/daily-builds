import { store } from '../store.js';

/**
 * Base class for elements that mirror the store.
 * Subclasses build their DOM once in `setup()` and patch it in `update(state)`.
 */
export class StoreElement extends HTMLElement {
  #unsubscribe = null;
  #ready = false;

  connectedCallback() {
    if (!this.#ready) {
      this.setup();
      this.#ready = true;
    }
    this.#unsubscribe = store.subscribe((state) => this.update(state));
  }

  disconnectedCallback() {
    this.#unsubscribe?.();
  }

  setup() {}

  update() {}
}

/** Creates an element with properties and children in one expression. */
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in element) element[key] = value;
    else element.setAttribute(key, value);
  }
  element.append(...children);
  return element;
}
