import { deferred } from './deferred.js';

/**
 * FIFO queue whose `take()` returns a Promise: it resolves immediately when
 * an item is waiting, or as soon as one is put otherwise.
 */
export class AsyncQueue {
  #items = [];
  #takers = [];
  #closedWith = null;

  /** The items currently waiting, oldest first. */
  get items() {
    return [...this.#items];
  }

  put(item) {
    const taker = this.#takers.shift();
    if (taker) taker.resolve(item);
    else this.#items.push(item);
  }

  take() {
    if (this.#closedWith) return Promise.reject(this.#closedWith);
    if (this.#items.length > 0) return Promise.resolve(this.#items.shift());
    const taker = deferred();
    this.#takers.push(taker);
    return taker.promise;
  }

  /** Rejects pending and future takers with `reason`. */
  close(reason) {
    this.#closedWith = reason;
    for (const taker of this.#takers) taker.reject(reason);
    this.#takers = [];
  }
}
