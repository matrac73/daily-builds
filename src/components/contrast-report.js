import { store } from '../store.js';
import { contrastReport, contrastLevel, fixContrast, simulateTheme } from '../core/theme.js';
import { VISIONS } from '../core/colorblind.js';
import { StoreElement, h } from './store-element.js';

const AA = 4.5;

/** <contrast-report> — WCAG contrast per text pair, with a one-click repair. */
class ContrastReport extends StoreElement {
  #list;
  #summary;
  #fix;

  setup() {
    this.#list = h('ul', { className: 'pairs' });
    this.#summary = h('p', { className: 'note', role: 'status' });
    this.#fix = h('button', { type: 'button', className: 'button' }, 'Fix contrast');
    this.#fix.addEventListener('click', () => store.setTheme(fixContrast(store.state.theme, AA)));
    this.append(this.#list, h('div', { className: 'report-footer' }, this.#summary, this.#fix));
  }

  update({ theme, vision }) {
    const report = contrastReport(theme);
    const seen = simulateTheme(theme, vision).colors;

    this.#list.replaceChildren(
      ...report.map((pair) => {
        const ratio = pair.ratios[vision];
        const level = contrastLevel(ratio);
        const chip = h('span', { className: 'chip', ariaHidden: 'true' }, 'Aa');
        chip.style.color = seen[pair.fg];
        chip.style.background = seen[pair.bg];
        const badge = h('span', { className: 'badge' }, level);
        badge.dataset.level = level === 'Fail' ? 'fail' : level === 'Large text' ? 'warn' : 'pass';
        return h(
          'li',
          {},
          chip,
          h('span', { className: 'pair-label' }, pair.label),
          h('span', { className: 'ratio' }, `${ratio.toFixed(2)}:1`),
          badge,
        );
      }),
    );

    const failing = report.filter((pair) => pair.worst < AA);
    this.#fix.disabled = failing.length === 0;
    this.#summary.textContent = failing.length
      ? `${failing.length} of ${report.length} pairs drop below AA (4.5:1) for ${this.#affected(failing)}.`
      : 'Every pair reaches AA (4.5:1) for all five vision types.';
  }

  /** Names the vision types under which at least one of `pairs` fails. */
  #affected(pairs) {
    const labels = VISIONS.filter(({ id }) => pairs.some((pair) => pair.ratios[id] < AA)).map(
      ({ label }) => label.toLowerCase(),
    );
    return labels.length === VISIONS.length ? 'every vision type' : `${labels.join(', ')} vision`;
  }
}

customElements.define('contrast-report', ContrastReport);
