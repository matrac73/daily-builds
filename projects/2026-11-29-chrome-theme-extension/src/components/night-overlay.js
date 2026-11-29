import { isActive, overlayColor } from '../../night-light-extension/nightlight.js';
import { StoreElement } from './store-element.js';

/**
 * <night-overlay> — the app's own night light: a full-page multiply layer,
 * the same technique the companion extension applies to every website.
 */
class NightOverlay extends StoreElement {
  #settings = null;
  #timer = null;

  connectedCallback() {
    super.connectedCallback();
    // The schedule can flip without any state change, so re-check periodically.
    this.#timer = setInterval(() => this.#paint(), 30_000);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this.#timer);
  }

  setup() {
    this.setAttribute('aria-hidden', 'true');
  }

  update({ night }) {
    this.#settings = night;
    this.#paint();
  }

  #paint() {
    const active = isActive(this.#settings, new Date());
    this.style.backgroundColor = active ? overlayColor(this.#settings.intensity) : 'rgb(255, 255, 255)';
  }
}

customElements.define('night-overlay', NightOverlay);
