import { store } from '../store.js';
import { ROLES, NAME_MAX_LENGTH } from '../core/theme.js';
import { normalizeHex } from '../core/color.js';
import { StoreElement, h } from './store-element.js';

/** <theme-editor> — the theme name plus a colour picker and hex field per role. */
class ThemeEditor extends StoreElement {
  #name;
  #rows = new Map();

  setup() {
    this.#name = h('input', {
      type: 'text',
      id: 'theme-name',
      maxLength: NAME_MAX_LENGTH,
      autocomplete: 'off',
      spellcheck: false,
    });
    this.#name.addEventListener('input', () => this.#patch({ name: this.#name.value }));
    this.append(
      h('div', { className: 'field' }, h('label', { htmlFor: 'theme-name' }, 'Theme name'), this.#name),
    );

    const list = h('div', { className: 'roles' });
    for (const role of ROLES) {
      const picker = h('input', { type: 'color', id: `color-${role.id}` });
      const hex = h('input', {
        type: 'text',
        className: 'hex',
        maxLength: 7,
        spellcheck: false,
        autocomplete: 'off',
        ariaLabel: `${role.label} hex value`,
      });
      picker.addEventListener('input', () => this.#setColor(role.id, picker.value));
      hex.addEventListener('input', () => {
        const value = normalizeHex(hex.value);
        hex.toggleAttribute('aria-invalid', !value);
        if (value) this.#setColor(role.id, value);
      });
      hex.addEventListener('blur', () => {
        hex.removeAttribute('aria-invalid');
        hex.value = store.state.theme.colors[role.id];
      });
      this.#rows.set(role.id, { picker, hex });
      list.append(
        h(
          'div',
          { className: 'role' },
          picker,
          h(
            'label',
            { htmlFor: picker.id },
            h('strong', {}, role.label),
            h('small', {}, role.hint),
          ),
          hex,
        ),
      );
    }
    this.append(list);
  }

  update({ theme }) {
    if (this.#name.value !== theme.name) this.#name.value = theme.name;
    for (const [role, { picker, hex }] of this.#rows) {
      const value = theme.colors[role];
      if (picker.value !== value) picker.value = value;
      // Never rewrite a field the user is typing in ("#abc" is valid but not canonical).
      if (document.activeElement !== hex) hex.value = value;
    }
  }

  #setColor(role, value) {
    const { theme } = store.state;
    this.#patch({ colors: { ...theme.colors, [role]: value } });
  }

  #patch(patch) {
    store.setTheme({ ...store.state.theme, ...patch });
  }
}

customElements.define('theme-editor', ThemeEditor);
