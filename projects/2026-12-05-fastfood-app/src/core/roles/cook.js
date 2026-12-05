import { Stage } from '../order-ticket.js';
import { repeat } from '../stop.js';

/** Prepares queued orders one at a time, each taking a fixed amount of time. */
export class Cook {
  constructor({ clock, duration, kitchenQueue, notify }) {
    this.clock = clock;
    this.duration = duration;
    this.kitchenQueue = kitchenQueue;
    this.notify = notify;
  }

  start() {
    repeat(() =>
      this.kitchenQueue.take().then((ticket) => {
        ticket.moveTo(Stage.COOKING);
        this.notify();
        return this.clock.delay(this.duration).then(() => {
          ticket.moveTo(Stage.COOKED);
          this.notify();
        });
      }),
    );
  }
}
