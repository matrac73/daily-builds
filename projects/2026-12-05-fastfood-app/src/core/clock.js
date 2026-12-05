import { deferred } from './deferred.js';

/**
 * Real-time clock backed by `setTimeout`. The simulation only ever talks to
 * this interface (`now`, `delay`, `cancelAll`), so tests can swap in a
 * virtual clock.
 */
export class TimerClock {
  #pending = new Map();

  now() {
    return performance.now();
  }

  /** Resolves after `ms` milliseconds, or rejects if cancelled first. */
  delay(ms) {
    const { promise, resolve, reject } = deferred();
    const id = setTimeout(() => {
      this.#pending.delete(id);
      resolve();
    }, ms);
    this.#pending.set(id, reject);
    return promise;
  }

  /** Rejects every pending delay with `reason`. */
  cancelAll(reason) {
    for (const [id, reject] of this.#pending) {
      clearTimeout(id);
      reject(reason);
    }
    this.#pending.clear();
  }
}
