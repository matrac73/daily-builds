import { attachTemplate, html } from '../lib/dom.js';
import { formatCorrelation, formatNumber } from '../lib/format.js';
import { interpret, THRESHOLDS } from '../lib/stats.js';

const SMALL_SAMPLE = 10;

/** Position of a correlation on the -1 to +1 gauge, as a CSS percentage. */
const gaugePosition = (r) => `${((r + 1) / 2) * 100}%`;

const boundaries = [-THRESHOLDS.some, -THRESHOLDS.neutral, THRESHOLDS.neutral, THRESHOLDS.some];

const styles = `
  .verdict { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 1rem; }
  #r { font-size: 2.75rem; font-weight: 650; line-height: 1.1; letter-spacing: -0.02em; }
  #interpretation { font-size: 1.25rem; font-weight: 600; }
  #explanation { margin-top: 0.4rem; max-width: 65ch; }
  .gauge { margin: 1.4rem 0.5rem 1.5rem; }
  .track { position: relative; height: 8px; border-radius: 4px; background: var(--track); }
  .boundary { position: absolute; top: 0; width: 2px; height: 100%; margin-left: -1px; background: var(--surface); }
  #marker {
    position: absolute;
    top: 50%;
    width: 18px;
    height: 18px;
    border: 3px solid var(--surface);
    border-radius: 50%;
    background: var(--series-line);
    transform: translate(-50%, -50%);
  }
  .scale { position: relative; height: 1.25rem; margin-top: 0.5rem; color: var(--text-muted); font-size: 0.8rem; }
  .scale span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { padding: 0.5rem 0.6rem; border-top: 1px solid var(--border); text-align: right; }
  th { font-weight: 550; overflow-wrap: anywhere; }
  th:first-child { padding-left: 0; text-align: left; }
  thead :is(th, td) { border-top: 0; font-size: 0.875rem; }
  @media (max-width: 30rem) { .scale { font-size: 0.68rem; } }
`;

const markup = `
  <h2>Results</h2>
  <p class="muted" id="empty">Press Calculate to see the means, standard deviations and correlation.</p>
  <div id="content" hidden>
    <div aria-live="polite">
      <div class="verdict"><span id="r"></span><span id="interpretation"></span></div>
      <p id="explanation"></p>
    </div>
    <div class="gauge" aria-hidden="true">
      <div class="track">
        ${boundaries.map((r) => `<span class="boundary" style="left: ${gaugePosition(r)}"></span>`).join('')}
        <span id="marker"></span>
      </div>
      <div class="scale">
        ${[-1, ...boundaries, 1]
          .map((r) => `<span style="left: ${gaugePosition(r)}">${String(r).replace('-', '\u2212')}</span>`)
          .join('')}
      </div>
    </div>
    <table>
      <thead><tr></tr></thead>
      <tbody></tbody>
    </table>
  </div>`;

/** Shows the outcome of `analyze()`, or a prompt while there is none. */
class ResultsPanel extends HTMLElement {
  #root = attachTemplate(this, styles, markup);

  /**
   * @param {ReturnType<typeof import('../lib/stats.js').analyze> | null} analysis
   * @param {{x: string, y: string}} labels
   */
  render(analysis, labels) {
    const get = (id) => this.#root.getElementById(id);
    get('empty').hidden = analysis !== null;
    get('content').hidden = analysis === null;
    if (analysis === null) return;

    const { r, x, y } = analysis;
    get('r').textContent = r === null ? 'r = n/a' : `r = ${formatCorrelation(r)}`;
    get('interpretation').textContent = interpret(r);
    get('explanation').textContent = explain(analysis, labels);
    this.#root.querySelector('.gauge').hidden = r === null;
    if (r !== null) get('marker').style.left = gaugePosition(r);

    this.#root.querySelector('thead tr').replaceChildren(
      html('td'),
      html('th', { scope: 'col' }, labels.x),
      html('th', { scope: 'col' }, labels.y),
    );
    this.#root.querySelector('tbody').replaceChildren(
      createRow('Mean', x.mean, y.mean),
      createRow('Standard deviation (sample)', x.standardDeviation, y.standardDeviation),
    );
  }
}

function createRow(name, x, y) {
  return html(
    'tr',
    {},
    html('th', { scope: 'row' }, name),
    html('td', {}, formatNumber(x)),
    html('td', {}, formatNumber(y)),
  );
}

function explain({ count, r, line }, labels) {
  if (r === null) {
    const constant = line === null ? labels.x : labels.y;
    return `Every value of ${constant} is the same, so there is no variation to correlate.`;
  }
  const sentences = [];
  if (interpret(r) === 'No correlation') {
    sentences.push(`${labels.x} tells you little about ${labels.y} in a linear sense.`);
  } else {
    sentences.push(`As ${labels.x} increases, ${labels.y} tends to ${r > 0 ? 'increase' : 'decrease'}.`);
  }
  if (count === 2) {
    sentences.push('Two points always lie on a line, so add more pairs before reading anything into r.');
  } else if (count < SMALL_SAMPLE) {
    sentences.push(`With only ${count} pairs, r can change a lot as you add data.`);
  }
  return sentences.join(' ');
}

customElements.define('results-panel', ResultsPanel);
