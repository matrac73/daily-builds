import { repeat } from '../stop.js';

export class Customer {
  constructor(id, arrivedAt) {
    this.id = id;
    this.arrivedAt = arrivedAt;
  }

  /** Waits in the serving line until the order on `ticket` is announced. */
  waitFor(ticket) {
    return ticket.ready.then(() => this);
  }
}

/** Sends a new customer to the order line at a constant rate. */
export class CustomerArrivals {
  #lastId = 0;

  constructor({ clock, interval, orderLine, notify }) {
    this.clock = clock;
    this.interval = interval;
    this.orderLine = orderLine;
    this.notify = notify;
  }

  start() {
    repeat(() =>
      this.clock.delay(this.interval).then(() => {
        this.orderLine.put(new Customer(++this.#lastId, this.clock.now()));
        this.notify();
      }),
    );
  }
}
