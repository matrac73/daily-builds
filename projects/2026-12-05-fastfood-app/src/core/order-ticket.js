import { deferred } from './deferred.js';

/** The lifecycle of an order, in sequence. */
export const Stage = Object.freeze({
  ORDERING: 'ordering',
  QUEUED: 'queued',
  COOKING: 'cooking',
  COOKED: 'cooked',
  DELIVERING: 'delivering',
  READY: 'ready',
});

/**
 * An order ticket carries two promises:
 * - `cooked`, which the Server waits on while the Cook prepares the order;
 * - `ready`, which the Customer waits on while standing in the serving line.
 */
export class OrderTicket {
  #cooked = deferred();
  #ready = deferred();

  stage = Stage.ORDERING;

  constructor(number, customer) {
    this.number = number;
    this.customer = customer;
  }

  get cooked() {
    return this.#cooked.promise;
  }

  get ready() {
    return this.#ready.promise;
  }

  /** Moves the order along its lifecycle, settling the matching promise. */
  moveTo(stage) {
    this.stage = stage;
    if (stage === Stage.COOKED) this.#cooked.resolve(this);
    if (stage === Stage.READY) this.#ready.resolve(this);
  }
}

/** Numbers the tickets and keeps track of the orders still in progress. */
export class OrderBook {
  #lastNumber = 0;
  #open = [];

  open(customer) {
    const ticket = new OrderTicket(++this.#lastNumber, customer);
    this.#open.push(ticket);
    return ticket;
  }

  close(ticket) {
    this.#open = this.#open.filter((open) => open !== ticket);
  }

  /** Open tickets currently in any of the given stages, oldest first. */
  inStage(...stages) {
    return this.#open.filter((ticket) => stages.includes(ticket.stage));
  }
}
