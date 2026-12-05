import './ff-controls.js';
import './ff-floor.js';
import { Restaurant } from '../core/restaurant.js';

/** How often the elapsed time is refreshed between two simulation events. */
const TICK_MS = 250;

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: grid; gap: 1rem; }
    dl {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 2rem;
      margin: 0;
      padding: 0.8rem 1.25rem;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--surface);
      box-shadow: var(--shadow);
    }
    dt {
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    dd { margin: 0; font-size: 1.15rem; font-weight: 700; font-variant-numeric: tabular-nums; }
    #status::before {
      content: '';
      display: inline-block;
      width: 0.6rem;
      height: 0.6rem;
      margin-right: 0.4rem;
      border-radius: 50%;
      background: var(--muted);
    }
    #status.running::before { background: var(--ok); }
  </style>
  <ff-controls></ff-controls>
  <dl aria-label="Simulation statistics">
    <div><dt>Status</dt><dd id="status" role="status"></dd></div>
    <div><dt>Elapsed</dt><dd id="elapsed"></dd></div>
    <div><dt>Customers served</dt><dd id="served"></dd></div>
    <div><dt>Average wait</dt><dd id="wait"></dd></div>
  </dl>
  <ff-floor></ff-floor>`;

const formatClock = (ms) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

/** Root component: runs a `Restaurant` for each press of Start and displays it. */
class FastFoodApp extends HTMLElement {
  #restaurant = null;
  #ticker = 0;
  #controls;
  #floor;
  #stats;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#controls = root.querySelector('ff-controls');
    this.#floor = root.querySelector('ff-floor');
    this.#stats = Object.fromEntries(
      ['status', 'elapsed', 'served', 'wait'].map((id) => [id, root.getElementById(id)]),
    );

    this.#controls.addEventListener('simulation-start', (event) => this.#start(event.detail));
    this.#controls.addEventListener('simulation-stop', () => this.#restaurant?.stop());
  }

  connectedCallback() {
    this.#show(new Restaurant({}).snapshot(), 'Ready');
  }

  disconnectedCallback() {
    this.#restaurant?.stop();
  }

  #start(settings) {
    const restaurant = new Restaurant(settings);
    const refresh = () => {
      const snapshot = restaurant.snapshot();
      this.#show(snapshot, snapshot.running ? 'Running' : 'Stopped');
      if (!snapshot.running) {
        clearInterval(this.#ticker);
        this.#controls.running = false;
      }
    };

    this.#restaurant = restaurant;
    this.#controls.running = true;
    this.#ticker = setInterval(refresh, TICK_MS);
    restaurant.addEventListener('change', refresh);
    restaurant.start();
  }

  #show(snapshot, status) {
    this.#floor.state = snapshot;
    this.#stats.status.textContent = status;
    this.#stats.status.classList.toggle('running', snapshot.running);
    this.#stats.elapsed.textContent = formatClock(snapshot.elapsedMs);
    this.#stats.served.textContent = snapshot.servedCount;
    this.#stats.wait.textContent =
      snapshot.averageWaitMs === null ? '—' : `${(snapshot.averageWaitMs / 1000).toFixed(1)} s`;
  }
}

customElements.define('ff-app', FastFoodApp);
