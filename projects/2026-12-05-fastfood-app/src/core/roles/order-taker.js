import { repeat } from '../stop.js';

/** Takes customers from the order line one at a time and writes their ticket. */
export class OrderTaker {
  constructor({ clock, duration, orderLine, orders, placeOrder, notify }) {
    this.clock = clock;
    this.duration = duration;
    this.orderLine = orderLine;
    this.orders = orders;
    this.placeOrder = placeOrder;
    this.notify = notify;
  }

  start() {
    repeat(() =>
      this.orderLine.take().then((customer) => {
        const ticket = this.orders.open(customer);
        this.notify();
        return this.clock.delay(this.duration).then(() => {
          this.placeOrder(ticket);
          this.notify();
        });
      }),
    );
  }
}
