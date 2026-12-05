import { AsyncQueue } from './async-queue.js';
import { TimerClock } from './clock.js';
import { OrderBook, Stage } from './order-ticket.js';
import { Cook } from './roles/cook.js';
import { CustomerArrivals } from './roles/customer.js';
import { OrderTaker } from './roles/order-taker.js';
import { PickupCounter, Server } from './roles/server.js';
import { SimulationStopped, ignoreStop } from './stop.js';

/** How many of the most recently served customers a snapshot lists. */
export const RECENT_DINERS = 8;

const number = (ticket) => ticket?.number ?? null;

/**
 * One run of the take-away restaurant. Wires the roles together, and
 * dispatches a `change` event whenever the state returned by `snapshot()`
 * has changed. A restaurant runs once: create a new one to start over.
 *
 * Settings are in milliseconds: `arrivalInterval`, `fulfilmentInterval`,
 * `orderTakingTime`, `deliveryTime` and `duration` (0 means no time limit).
 */
export class Restaurant extends EventTarget {
  #settings;
  #clock;
  #orderLine = new AsyncQueue();
  #kitchenQueue = new AsyncQueue();
  #serverQueue = new AsyncQueue();
  #orders = new OrderBook();
  #counter = new PickupCounter();
  #recentDiners = [];
  #servedCount = 0;
  #totalWaitMs = 0;
  #openedAt = null;
  #closedAt = null;

  constructor(settings, clock = new TimerClock()) {
    super();
    this.#settings = settings;
    this.#clock = clock;
  }

  get running() {
    return this.#openedAt !== null && this.#closedAt === null;
  }

  start() {
    if (this.#openedAt !== null) {
      throw new Error('This restaurant has already run; create a new one to start over.');
    }
    const clock = this.#clock;
    const settings = this.#settings;
    const notify = () => this.#notify();
    this.#openedAt = clock.now();

    new CustomerArrivals({
      clock,
      interval: settings.arrivalInterval,
      orderLine: this.#orderLine,
      notify,
    }).start();
    new OrderTaker({
      clock,
      duration: settings.orderTakingTime,
      orderLine: this.#orderLine,
      orders: this.#orders,
      placeOrder: (ticket) => this.#placeOrder(ticket),
      notify,
    }).start();
    new Cook({
      clock,
      duration: settings.fulfilmentInterval,
      kitchenQueue: this.#kitchenQueue,
      notify,
    }).start();
    new Server({
      clock,
      duration: settings.deliveryTime,
      tickets: this.#serverQueue,
      counter: this.#counter,
      notify,
    }).start();

    if (settings.duration > 0) {
      clock.delay(settings.duration).then(() => this.stop(), ignoreStop);
    }
    notify();
  }

  stop() {
    if (!this.running) return;
    this.#closedAt = this.#clock.now();
    const reason = new SimulationStopped();
    this.#clock.cancelAll(reason);
    for (const queue of [this.#orderLine, this.#kitchenQueue, this.#serverQueue]) {
      queue.close(reason);
    }
    this.#notify();
  }

  /** A plain-data picture of the whole restaurant at this instant. */
  snapshot() {
    const orders = this.#orders;
    const [ordering] = orders.inStage(Stage.ORDERING);
    return {
      running: this.running,
      elapsedMs: this.#openedAt === null ? 0 : (this.#closedAt ?? this.#clock.now()) - this.#openedAt,
      orderLine: this.#orderLine.items.map((customer) => customer.id),
      orderDesk: ordering ? { orderNumber: ordering.number, customerId: ordering.customer.id } : null,
      kitchenQueue: orders.inStage(Stage.QUEUED).map(number),
      cooking: number(orders.inStage(Stage.COOKING)[0]),
      pass: orders.inStage(Stage.COOKED).map(number),
      delivering: number(orders.inStage(Stage.DELIVERING)[0]),
      pickup: this.#counter.nowServing,
      servingLine: orders
        .inStage(Stage.QUEUED, Stage.COOKING, Stage.COOKED, Stage.DELIVERING, Stage.READY)
        .map((ticket) => ({ customerId: ticket.customer.id, orderNumber: ticket.number })),
      recentDiners: [...this.#recentDiners],
      servedCount: this.#servedCount,
      averageWaitMs: this.#servedCount === 0 ? null : this.#totalWaitMs / this.#servedCount,
    };
  }

  /** Hands a freshly written ticket to the kitchen, the server and the customer. */
  #placeOrder(ticket) {
    ticket.moveTo(Stage.QUEUED);
    this.#kitchenQueue.put(ticket);
    this.#serverQueue.put(ticket);
    ticket.customer.waitFor(ticket).then((customer) => this.#seat(customer, ticket));
  }

  #seat(customer, ticket) {
    this.#orders.close(ticket);
    this.#servedCount += 1;
    this.#totalWaitMs += this.#clock.now() - customer.arrivedAt;
    this.#recentDiners = [...this.#recentDiners, customer.id].slice(-RECENT_DINERS);
    this.#notify();
  }

  #notify() {
    this.dispatchEvent(new Event('change'));
  }
}
