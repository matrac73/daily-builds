/**
 * <tz-chart> — the stacked time zone table. Set its `chart` property to the
 * model returned by `buildChart()`.
 */

import { columnLabel } from '../core/chart.js';
import { cityOf } from '../core/timezone.js';
import { baseStyles, css, h } from './dom.js';

const styles = css`
  :host {
    display: block;
    max-width: 100%;
  }
  .scroller {
    overflow-x: auto;
    border: 1px solid var(--border);
    border-radius: 10px;
  }
  table {
    width: 100%;
    min-width: 860px;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 13px;
  }
  col.who {
    width: 200px;
  }
  th,
  td {
    padding: 0;
    border-left: 1px solid var(--grid-line);
  }
  thead th {
    padding: 7px 0;
    background: var(--surface-raised);
    border-bottom: 1px solid var(--border);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 500;
  }
  thead th.zero {
    color: var(--text);
    font-weight: 700;
  }
  thead th.you {
    color: var(--accent);
    font-weight: 700;
    box-shadow: inset 0 -2px 0 var(--accent);
  }

  /* Alternate row colours keep long rows easy to follow. */
  tbody tr {
    --row-bg: var(--row);
    background: var(--row-bg);
  }
  tbody tr:nth-child(even) {
    --row-bg: var(--row-alt);
  }
  td {
    position: relative;
    height: 44px;
  }
  td.you {
    background: var(--you);
  }

  th.who {
    position: sticky;
    left: 0;
    z-index: 2;
    border-left: 0;
    border-right: 1px solid var(--border);
    text-align: left;
  }
  thead .who {
    padding-left: 12px;
    font-family: var(--font-sans);
  }
  tbody .who {
    padding: 5px 12px;
    background: var(--row-bg);
    font-weight: 400;
  }
  .name {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
  }
  .name span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .badge {
    flex: none;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--accent-contrast);
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.03em;
  }
  .detail {
    overflow: hidden;
    color: var(--text-muted);
    font-size: 11.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .marker {
    position: absolute;
    top: 50%;
    left: calc(50% + var(--shift) * 100%);
    z-index: 1;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--marker);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
    color: var(--marker-text);
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    transform: translate(-50%, -50%);
    white-space: nowrap;
  }
  .legend {
    margin: 6px 2px 0;
    color: var(--text-muted);
    font-size: 12px;
  }
  .legend b {
    color: var(--accent);
  }
`;

class TzChart extends HTMLElement {
  #chart = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [baseStyles, styles];
  }

  get chart() {
    return this.#chart;
  }

  set chart(value) {
    this.#chart = value;
    this.#render();
  }

  #render() {
    const { columns, rows, viewerColumn } = this.#chart;
    const columnClass = (column) => (column === viewerColumn ? 'you' : null);

    const head = h(
      'tr',
      {},
      h('th', { class: 'who', scope: 'col' }, 'Teammate'),
      columns.map((column) =>
        h(
          'th',
          { scope: 'col', class: columnClass(column) ?? (column === 0 ? 'zero' : null) },
          h('span', { class: 'sr-only' }, 'UTC '),
          columnLabel(column),
        ),
      ),
    );

    const body = rows.map((row) =>
      h(
        'tr',
        {},
        h(
          'th',
          { class: 'who', scope: 'row' },
          h(
            'div',
            { class: 'name' },
            h('span', {}, row.label),
            row.abbreviation && h('span', { class: 'badge', title: row.zone }, row.abbreviation),
          ),
          h('div', { class: 'detail' }, `${row.offsetLabel} · ${cityOf(row.zone)}`),
        ),
        columns.map((column) =>
          h(
            'td',
            { class: columnClass(column) },
            column === row.column &&
              h(
                'span',
                {
                  class: 'marker',
                  style: `--shift: ${row.shift}`,
                  title: `${row.label}: ${row.weekday} ${row.time} (${row.offsetLabel})`,
                },
                h('span', { class: 'sr-only' }, `${row.offsetLabel}, local time ${row.weekday} `),
                row.time,
              ),
          ),
        ),
      ),
    );

    this.shadowRoot.replaceChildren(
      h(
        'div',
        { class: 'scroller', tabindex: '0', role: 'region', 'aria-label': 'Time zone chart' },
        h(
          'table',
          {},
          h('caption', { class: 'sr-only' }, 'UTC offset and current local time per teammate'),
          h('colgroup', {}, h('col', { class: 'who' }), h('col', { span: columns.length })),
          h('thead', {}, head),
          h('tbody', {}, body),
        ),
      ),
      h(
        'p',
        { class: 'legend' },
        'Columns are UTC offsets; each pill shows the current local time.',
        viewerColumn !== null && [' Your own offset is ', h('b', {}, 'highlighted'), '.'],
      ),
    );
  }
}

customElements.define('tz-chart', TzChart);
