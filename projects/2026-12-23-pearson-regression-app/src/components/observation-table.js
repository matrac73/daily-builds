import { attachTemplate, emit, html } from '../lib/dom.js';
import { formatNumber } from '../lib/format.js';

const styles = `
  header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.75rem; }
  h2 { margin: 0; }
  .scroll { max-height: 22rem; overflow: auto; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { padding: 0.4rem 0.6rem; border-bottom: 1px solid var(--border); text-align: right; }
  thead th {
    position: sticky;
    top: 0;
    background: var(--surface);
    font-size: 0.875rem;
    font-weight: 550;
    overflow-wrap: anywhere;
  }
  th:first-child { width: 3rem; color: var(--text-muted); font-weight: 400; text-align: left; }
  th:last-child, td:last-child { width: 3rem; padding: 0; }
  td button { min-height: 2rem; width: 2rem; padding: 0; border: 0; background: none; color: var(--text-muted); }
`;

const markup = `
  <header>
    <h2>Observations <span class="muted" id="count"></span></h2>
    <button type="button" id="clear">Clear all</button>
  </header>
  <p class="muted" id="empty">No pairs yet. Type an x and a y value, or load a data set.</p>
  <div class="scroll" tabindex="0" role="region" aria-label="Observation pairs">
    <table>
      <thead><tr></tr></thead>
      <tbody></tbody>
    </table>
  </div>`;

/**
 * Tabular list of observations.
 * Emits `observation-remove` with the row index, and `dataset-clear`.
 */
class ObservationTable extends HTMLElement {
  #root = attachTemplate(this, styles, markup);
  #body = this.#root.querySelector('tbody');

  constructor() {
    super();
    this.#root.getElementById('clear').addEventListener('click', () => emit(this, 'dataset-clear'));
    this.#body.addEventListener('click', (event) => {
      const row = event.target.closest('button')?.closest('tr');
      if (row) this.#remove(row.sectionRowIndex);
    });
  }

  /** @param {{points: {x: number, y: number}[], labels: {x: string, y: string}}} dataset */
  render({ points, labels }) {
    const isEmpty = points.length === 0;
    this.#root.getElementById('count').textContent = isEmpty ? '' : `(${points.length})`;
    this.#root.getElementById('empty').hidden = !isEmpty;
    this.#root.getElementById('clear').hidden = isEmpty;
    this.#root.querySelector('.scroll').hidden = isEmpty;
    this.#root.querySelector('thead tr').replaceChildren(
      html('th', { scope: 'col' }, '#'),
      html('th', { scope: 'col' }, labels.x),
      html('th', { scope: 'col' }, labels.y),
      html('td'),
    );
    this.#body.replaceChildren(...points.map(createRow));
  }

  #remove(index) {
    emit(this, 'observation-remove', { index });
    // The clicked button is gone after re-rendering: keep keyboard users in place.
    const rows = this.#body.rows;
    rows[Math.min(index, rows.length - 1)]?.querySelector('button').focus();
  }
}

function createRow({ x, y }, index) {
  return html(
    'tr',
    {},
    html('th', { scope: 'row' }, String(index + 1)),
    html('td', {}, formatNumber(x)),
    html('td', {}, formatNumber(y)),
    html('td', {}, html('button', { type: 'button', 'aria-label': `Remove pair ${index + 1}` }, '×')),
  );
}

customElements.define('observation-table', ObservationTable);
