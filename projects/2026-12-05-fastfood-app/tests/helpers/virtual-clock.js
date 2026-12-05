import { deferred } from '../../src/core/deferred.js';

/** Lets every promise reaction queued so far run before continuing. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/**
 * Drop-in replacement for `TimerClock` where time only moves when the test
 * says so, which makes the simulation fully deterministic.
 */
export class VirtualClock {
  #now = 0;
  #sequence = 0;
  #timers = [];

  now() {
    return this.#now;
  }

  delay(ms) {
    const timer = { at: this.#now + ms, order: this.#sequence++, ...deferred() };
    this.#timers.push(timer);
    return timer.promise;
  }

  cancelAll(reason) {
    for (const timer of this.#timers) timer.reject(reason);
    this.#timers = [];
  }

  /**
   * Moves time forward by `ms`, firing due timers one at a time in order and
   * letting the code they wake up run (and schedule new timers) in between.
   */
  advance(ms) {
    const target = this.#now + ms;
    const step = () =>
      settle().then(() => {
        const due = this.#timers
          .filter((timer) => timer.at <= target)
          .sort((a, b) => a.at - b.at || a.order - b.order)[0];
        if (!due) {
          this.#now = target;
          return undefined;
        }
        this.#timers = this.#timers.filter((timer) => timer !== due);
        this.#now = due.at;
        due.resolve();
        return step();
      });
    return step();
  }
}
