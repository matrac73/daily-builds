import { store } from '../store.js';
import { PRESETS } from '../core/theme.js';
import { StoreElement, h } from './store-element.js';

const SWATCH_ROLES = ['frame', 'toolbar', 'ntpBackground', 'accent'];

/** <preset-gallery> — one-click starting points. */
class PresetGallery extends StoreElement {
  setup() {
    this.setAttribute('role', 'group');
    this.setAttribute('aria-label', 'Presets');
    for (const preset of PRESETS) {
      const swatches = h(
        'span',
        { className: 'swatches', ariaHidden: 'true' },
        ...SWATCH_ROLES.map((role) => {
          const swatch = h('i');
          swatch.style.background = preset.colors[role];
          return swatch;
        }),
      );
      const button = h('button', { type: 'button', className: 'preset' }, swatches, preset.name);
      button.addEventListener('click', () => store.setTheme(preset));
      this.append(button);
    }
  }

  update({ theme }) {
    [...this.children].forEach((button, i) => {
      const colors = PRESETS[i].colors;
      const selected = Object.keys(colors).every((role) => colors[role] === theme.colors[role]);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
}

customElements.define('preset-gallery', PresetGallery);
