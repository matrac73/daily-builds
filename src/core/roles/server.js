import { Stage } from '../order-ticket.js';
import { repeat } from '../stop.js';

/** The counter where orders are announced; remembers the latest one. */
export class PickupCounter {
  nowServing = null;

  announce(ticket) {
    this.nowServing = ticket.number;
    ticket.moveTo(Stage.READY);
  }
}

/**
 * Waits on each ticket's `cooked` promise in the order the tickets were
 * placed, then carries the order to the pickup counter and announces it.
 */
export class Server {
  constructor({ clock, duration, tickets, counter, notify }) {
    this.clock = clock;
    this.duration = duration;
    this.tickets = tickets;
    this.counter = counter;
    this.notify = notify;
  }

  start() {
    repeat(() =>
      this.tickets
        .take()
        .then((ticket) => ticket.cooked)
        .then((ticket) => {
          ticket.moveTo(Stage.DELIVERING);
          this.notify();
          return this.clock.delay(this.duration).then(() => {
            this.counter.announce(ticket);
            this.notify();
          });
        }),
    );
  }
}
