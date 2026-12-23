import { attachTemplate, svg } from '../lib/dom.js';
import { formatEquation, formatNumber, formatTick } from '../lib/format.js';
import { niceAxis, project } from '../lib/scale.js';

const HEIGHT = 380;
const MARGIN = { top: 12, right: 20, bottom: 36 };
const TICK_CHARACTER_WIDTH = 7;
const POINT_RADIUS = 5;
const HOVER_DISTANCE = 24;

const styles = `
  .legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin-bottom: 0.75rem; font-size: 0.875rem; }
  .legend span { display: inline-flex; align-items: center; gap: 0.45rem; }
  .legend i { background: var(--series-points); width: 10px; height: 10px; border-radius: 50%; }
  .legend i.line { background: var(--series-line); width: 18px; height: 2px; border-radius: 1px; }
  .axis-name { color: var(--text-muted); font-size: 0.85rem; overflow-wrap: anywhere; }
  #x-name { text-align: center; }
  .plot { position: relative; height: ${HEIGHT}px; }
  svg { display: block; width: 100%; height: 100%; }
  .grid { stroke: var(--border); stroke-width: 1; }
  text { fill: var(--text-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
  circle { fill: var(--series-points); stroke: var(--surface); stroke-width: 2; }
  circle.active { stroke: var(--text); }
  .regression { stroke: var(--series-line); stroke-width: 2; stroke-linecap: round; }
  #tooltip {
    position: absolute;
    padding: 0.35rem 0.6rem;
    border-radius: 6px;
    background: var(--text);
    color: var(--surface);
    font-size: 0.8rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
  }
`;

const markup = `
  <h2>Scatter plot</h2>
  <p class="muted" id="empty">Your pairs will appear here as you add them.</p>
  <div id="content" hidden>
    <div class="legend" hidden>
      <span><i></i>Observations</span>
      <span><i class="line"></i><span id="equation"></span></span>
    </div>
    <p class="axis-name" id="y-name"></p>
    <div class="plot">
      <svg role="img"></svg>
      <div id="tooltip" hidden></div>
    </div>
    <p class="axis-name" id="x-name"></p>
  </div>`;

/** Scatter plot of the observations, with the regression line once it has been calculated. */
class ScatterPlot extends HTMLElement {
  #root = attachTemplate(this, styles, markup);
  #plot = this.#root.querySelector('.plot');
  #svg = this.#root.querySelector('svg');
  #tooltip = this.#root.getElementById('tooltip');
  #resizeObserver = new ResizeObserver(() => this.#draw());
  #points = [];
  #line = null;
  /** Drawn points with their pixel positions, for hover lookup. */
  #marks = [];

  constructor() {
    super();
    this.#plot.addEventListener('pointermove', (event) => this.#hover(event));
    this.#plot.addEventListener('pointerdown', (event) => this.#hover(event));
    this.#plot.addEventListener('pointerleave', () => this.#highlight(null));
  }

  connectedCallback() {
    this.#resizeObserver.observe(this.#plot);
  }

  disconnectedCallback() {
    this.#resizeObserver.disconnect();
  }

  /**
   * @param {{points: {x: number, y: number}[], labels: {x: string, y: string}}} dataset
   * @param {{slope: number, intercept: number} | null} line
   */
  render({ points, labels }, line) {
    const get = (id) => this.#root.getElementById(id);
    this.#points = points;
    this.#line = line;
    get('empty').hidden = points.length > 0;
    get('content').hidden = points.length === 0;
    get('x-name').textContent = `${labels.x} →`;
    get('y-name').textContent = `↑ ${labels.y}`;
    this.#root.querySelector('.legend').hidden = line === null;
    get('equation').textContent = line === null ? '' : `Regression line, ${formatEquation(line)}`;
    this.#svg.setAttribute(
      'aria-label',
      `Scatter plot of ${labels.y} against ${labels.x}, ${points.length} pairs. The values are in the observations table.`,
    );
    this.#draw();
  }

  #draw() {
    this.#highlight(null);
    this.#marks = [];
    const width = this.#plot.clientWidth;
    if (this.#points.length === 0 || width === 0) return;

    const segment = this.#regressionSegment();
    const xAxis = niceAxis(this.#points.map((point) => point.x), Math.max(2, Math.floor(width / 110)));
    const yAxis = niceAxis([...this.#points, ...segment].map((point) => point.y), 5);

    const yLabels = yAxis.ticks.map((tick) => formatTick(tick, yAxis.step));
    const left = Math.max(...yLabels.map((label) => label.length)) * TICK_CHARACTER_WIDTH + 12;
    const right = width - MARGIN.right;
    const bottom = HEIGHT - MARGIN.bottom;
    const toX = (value) => project(value, xAxis, left, right);
    const toY = (value) => project(value, yAxis, bottom, MARGIN.top);

    const grid = svg('g', { 'aria-hidden': 'true' });
    yAxis.ticks.forEach((tick, i) => {
      const y = toY(tick);
      grid.append(
        svg('line', { class: 'grid', x1: left, x2: right, y1: y, y2: y }),
        svg('text', { x: left - 8, y: y + 4, 'text-anchor': 'end' }, yLabels[i]),
      );
    });
    for (const tick of xAxis.ticks) {
      const x = toX(tick);
      grid.append(
        svg('line', { class: 'grid', x1: x, x2: x, y1: MARGIN.top, y2: bottom }),
        svg('text', { x, y: bottom + 20, 'text-anchor': 'middle' }, formatTick(tick, xAxis.step)),
      );
    }

    this.#marks = this.#points.map((point) => {
      const cx = toX(point.x);
      const cy = toY(point.y);
      return { point, cx, cy, element: svg('circle', { cx, cy, r: POINT_RADIUS }) };
    });

    this.#svg.replaceChildren(grid, ...this.#marks.map((mark) => mark.element));
    if (segment.length > 0) {
      const [start, end] = segment;
      this.#svg.append(
        svg('line', {
          class: 'regression',
          x1: toX(start.x),
          y1: toY(start.y),
          x2: toX(end.x),
          y2: toY(end.y),
        }),
      );
    }
  }

  /** End points of the regression line over the observed x range; it is not extrapolated. */
  #regressionSegment() {
    if (this.#line === null) return [];
    const { slope, intercept } = this.#line;
    const byX = this.#points.toSorted((a, b) => a.x - b.x);
    return [byX[0], byX.at(-1)].map(({ x }) => ({ x, y: slope * x + intercept }));
  }

  #hover(event) {
    const bounds = this.#plot.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    let nearest = null;
    let shortest = HOVER_DISTANCE;
    for (const mark of this.#marks) {
      const distance = Math.hypot(mark.cx - x, mark.cy - y);
      if (distance < shortest) {
        nearest = mark;
        shortest = distance;
      }
    }
    this.#highlight(nearest);
  }

  #highlight(mark) {
    this.#svg.querySelector('.active')?.classList.remove('active');
    this.#tooltip.hidden = mark === null;
    if (mark === null) return;

    mark.element.classList.add('active');
    this.#tooltip.textContent = `x ${formatNumber(mark.point.x)}, y ${formatNumber(mark.point.y)}`;
    const { offsetWidth, offsetHeight } = this.#tooltip;
    const left = Math.min(Math.max(mark.cx - offsetWidth / 2, 0), this.#plot.clientWidth - offsetWidth);
    const above = mark.cy - offsetHeight - 12;
    this.#tooltip.style.left = `${left}px`;
    this.#tooltip.style.top = `${above >= 0 ? above : mark.cy + 12}px`;
  }
}

customElements.define('scatter-plot', ScatterPlot);
