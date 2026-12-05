import { layoutFloor } from '../core/floor-layout.js';

const MOVE = { duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
const APPEAR = { duration: 250, easing: 'ease-out' };

const readout = (name, label) => `
  <div class="readout">
    <label for="${name}">${label}</label>
    <output id="${name}"></output>
  </div>`;

const lane = (name, label) => `<div class="lane" data-lane="${name}" role="group" aria-label="${label}"></div>`;

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: block; }
    * { box-sizing: border-box; }
    .floor {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 1rem;
    }
    @media (max-width: 1100px) { .floor { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 600px) { .floor { grid-template-columns: minmax(0, 1fr); } }
    .station {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      padding: 1rem;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--surface);
      box-shadow: var(--shadow);
    }
    h2 { display: flex; align-items: center; gap: 0.5rem; margin: 0 0 0.2rem; font-size: 1.05rem; }
    .step {
      display: grid;
      place-items: center;
      width: 1.5rem;
      height: 1.5rem;
      border-radius: 50%;
      background: var(--accent);
      color: var(--accent-ink);
      font-size: 0.8rem;
    }
    .readout label {
      display: block;
      margin-bottom: 0.2rem;
      color: var(--muted);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    output {
      display: block;
      min-height: 2.2rem;
      max-height: 4.6rem;
      overflow-y: auto;
      padding: 0.35rem 0.6rem;
      border: 1.5px solid var(--line);
      border-radius: 10px;
      background: var(--bg);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .lane {
      display: flex;
      flex-wrap: wrap;
      align-content: flex-start;
      align-items: center;
      gap: 0.35rem;
      min-height: 2.7rem;
      padding: 0.35rem;
      border-radius: 10px;
      background: var(--lane);
    }
    .lane::after {
      content: attr(data-overflow);
      color: var(--muted);
      font-size: 0.8rem;
      font-weight: 700;
    }
    .token {
      display: inline-flex;
      align-items: center;
      gap: 0.2rem;
      height: 2rem;
      padding: 0 0.55rem 0 0.4rem;
      font-size: 0.8rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .token.customer { border-radius: 999px; background: #d9e8ff; color: #10305c; }
    .token.customer::before { content: '🧑'; }
    .token.order { border-radius: 7px; background: var(--mustard); color: var(--mustard-ink); }
    .token.order::before { content: '🍔'; }
  </style>
  <div class="floor">
    <section class="station" aria-labelledby="order-line">
      <h2 id="order-line"><span class="step">1</span>Order line</h2>
      ${readout('orderLineCount', 'Customers waiting to order')}
      ${lane('orderLine', 'Customers in the order line')}
    </section>
    <section class="station" aria-labelledby="order-desk">
      <h2 id="order-desk"><span class="step">2</span>Order desk</h2>
      ${readout('takingOrder', 'Order being taken')}
      ${lane('desk', 'Customer and ticket at the order desk')}
    </section>
    <section class="station" aria-labelledby="kitchen">
      <h2 id="kitchen"><span class="step">3</span>Kitchen</h2>
      ${readout('cooking', 'Order being prepared')}
      ${lane('grill', 'Order on the grill')}
      ${readout('kitchenQueue', 'Waiting orders')}
      ${readout('kitchenQueueCount', 'Number of waiting orders')}
      ${lane('kitchenQueue', 'Orders waiting for the cook')}
    </section>
    <section class="station" aria-labelledby="pickup">
      <h2 id="pickup"><span class="step">4</span>Pickup</h2>
      ${readout('delivering', 'Server is carrying')}
      ${lane('server', 'Cooked orders with the server')}
      ${readout('pickupOrder', 'Order ready for pickup')}
      ${lane('counter', 'Order on the pickup counter')}
      ${readout('servingLineCount', 'Customers in the serving line')}
      ${lane('servingLine', 'Customers in the serving line')}
    </section>
    <section class="station" aria-labelledby="dining">
      <h2 id="dining"><span class="step">5</span>Dining area</h2>
      ${readout('servedCount', 'Customers served')}
      ${lane('dining', 'Most recently served customers')}
    </section>
  </div>`;

const orderNumber = (number) => (number === null ? '—' : `#${number}`);

const readouts = (snapshot) => ({
  orderLineCount: snapshot.orderLine.length,
  takingOrder: orderNumber(snapshot.orderDesk?.orderNumber ?? null),
  cooking: orderNumber(snapshot.cooking),
  kitchenQueue: snapshot.kitchenQueue.map(orderNumber).join(', ') || '—',
  kitchenQueueCount: snapshot.kitchenQueue.length,
  delivering: orderNumber(snapshot.delivering),
  pickupOrder: orderNumber(snapshot.pickup),
  servingLineCount: snapshot.servingLine.length,
  servedCount: snapshot.servedCount,
});

/**
 * The restaurant floor: one station per step of the workflow, each with its
 * text readouts and a lane of tokens. Assign a restaurant snapshot to
 * `state`; customers and orders glide from their old place to the new one.
 */
class FastFoodFloor extends HTMLElement {
  #state = null;
  #frame = 0;
  #tokens = new Map();
  #reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
  }

  /** Renders are batched per frame, so a burst of changes animates once. */
  set state(snapshot) {
    this.#state = snapshot;
    this.#frame ||= requestAnimationFrame(() => {
      this.#frame = 0;
      this.#render(this.#state);
    });
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  #render(snapshot) {
    for (const [id, value] of Object.entries(readouts(snapshot))) {
      this.shadowRoot.getElementById(id).textContent = value;
    }

    const before = new Map();
    for (const [key, element] of this.#tokens) before.set(key, element.getBoundingClientRect());

    const placed = this.#placeTokens(layoutFloor(snapshot));
    for (const [key, element] of this.#tokens) {
      if (!placed.has(key)) {
        element.remove();
        this.#tokens.delete(key);
      }
    }

    if (!this.#reducedMotion.matches) this.#animateFrom(before);
  }

  /** Puts every token in its lane, creating missing ones; returns the keys in use. */
  #placeTokens(layout) {
    const placed = new Set();
    for (const [name, { tokens, overflow }] of Object.entries(layout)) {
      const laneElement = this.shadowRoot.querySelector(`[data-lane="${name}"]`);
      laneElement.dataset.overflow = overflow > 0 ? `+${overflow} more` : '';
      tokens.forEach((token, index) => {
        const element = this.#tokens.get(token.key) ?? this.#createToken(token);
        if (laneElement.children[index] !== element) {
          laneElement.insertBefore(element, laneElement.children[index] ?? null);
        }
        placed.add(token.key);
      });
    }
    return placed;
  }

  #createToken({ key, kind, label }) {
    const element = document.createElement('span');
    element.className = `token ${kind}`;
    element.textContent = label;
    this.#tokens.set(key, element);
    return element;
  }

  /** FLIP: play each token from where it was drawn last to where it is now. */
  #animateFrom(before) {
    for (const [key, element] of this.#tokens) {
      for (const animation of element.getAnimations()) animation.cancel();
      const from = before.get(key);
      if (!from) {
        element.animate([{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], APPEAR);
        continue;
      }
      const to = element.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (dx !== 0 || dy !== 0) {
        element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], MOVE);
      }
    }
  }
}

customElements.define('ff-floor', FastFoodFloor);
