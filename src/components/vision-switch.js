import { store } from '../store.js';
import { VISIONS } from '../core/colorblind.js';
import { StoreElement, h } from './store-element.js';

/** <vision-switch> — picks which colour-vision type the preview simulates. */
class VisionSwitch extends StoreElement {
  #note;

  setup() {
    const buttons = h('div', { className: 'segmented', role: 'group', ariaLabel: 'Simulated vision' });
    for (const vision of VISIONS) {
      const button = h('button', { type: 'button' }, vision.label);
      button.dataset.vision = vision.id;
      button.addEventListener('click', () => store.update({ vision: vision.id }));
      buttons.append(button);
    }
    this.#note = h('p', { className: 'note' });
    this.append(buttons, this.#note);
  }

  update({ vision }) {
    for (const button of this.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.vision === vision));
    }
    this.#note.textContent = VISIONS.find(({ id }) => id === vision).description;
  }
}

customElements.define('vision-switch', VisionSwitch);
