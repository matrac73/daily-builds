import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AsyncQueue } from '../src/core/async-queue.js';
import { TimerClock } from '../src/core/clock.js';
import { OrderBook, Stage } from '../src/core/order-ticket.js';
import { SimulationStopped, ignoreStop, repeat } from '../src/core/stop.js';

const PENDING = Symbol('pending');
const stateOf = (promise) => Promise.race([promise, Promise.resolve(PENDING)]);

test('AsyncQueue hands out waiting items first in, first out', () => {
  const queue = new AsyncQueue();
  queue.put('a');
  queue.put('b');
  assert.deepEqual(queue.items, ['a', 'b']);

  return Promise.all([queue.take(), queue.take()]).then((taken) => {
    assert.deepEqual(taken, ['a', 'b']);
    assert.deepEqual(queue.items, []);
  });
});

test('AsyncQueue.take waits for the next item when the queue is empty', () => {
  const queue = new AsyncQueue();
  const first = queue.take();
  const second = queue.take();

  return stateOf(first)
    .then((state) => {
      assert.equal(state, PENDING);
      queue.put('a');
      queue.put('b');
      return Promise.all([first, second]);
    })
    .then((taken) => assert.deepEqual(taken, ['a', 'b']));
});

test('AsyncQueue.close rejects pending and future takers', () => {
  const queue = new AsyncQueue();
  const pending = queue.take();
  const reason = new SimulationStopped();
  queue.close(reason);

  return assert
    .rejects(pending, reason)
    .then(() => assert.rejects(queue.take(), reason));
});

test('an order ticket settles one promise for the server and one for the customer', () => {
  const ticket = new OrderBook().open({ id: 7 });
  assert.equal(ticket.stage, Stage.ORDERING);

  ticket.moveTo(Stage.COOKING);
  return Promise.all([stateOf(ticket.cooked), stateOf(ticket.ready)])
    .then((states) => {
      assert.deepEqual(states, [PENDING, PENDING]);
      ticket.moveTo(Stage.COOKED);
      return Promise.all([stateOf(ticket.cooked), stateOf(ticket.ready)]);
    })
    .then((states) => {
      assert.deepEqual(states, [ticket, PENDING]);
      ticket.moveTo(Stage.READY);
      return ticket.ready;
    })
    .then((ready) => assert.equal(ready, ticket));
});

test('OrderBook numbers tickets in sequence and filters open ones by stage', () => {
  const book = new OrderBook();
  const [first, second, third] = [{ id: 1 }, { id: 2 }, { id: 3 }].map((c) => book.open(c));
  assert.deepEqual([first.number, second.number, third.number], [1, 2, 3]);

  second.moveTo(Stage.QUEUED);
  third.moveTo(Stage.COOKING);
  assert.deepEqual(book.inStage(Stage.ORDERING), [first]);
  assert.deepEqual(book.inStage(Stage.QUEUED, Stage.COOKING), [second, third]);

  book.close(second);
  assert.deepEqual(book.inStage(Stage.QUEUED, Stage.COOKING), [third]);
});

test('repeat runs steps back to back until the simulation stops', () => {
  const queue = new AsyncQueue();
  const seen = [];
  repeat(() => queue.take().then((item) => seen.push(item)));

  queue.put(1);
  queue.put(2);
  return stateOf(Promise.resolve())
    .then(() => new Promise((resolve) => setImmediate(resolve)))
    .then(() => {
      assert.deepEqual(seen, [1, 2]);
      queue.close(new SimulationStopped());
    });
});

test('ignoreStop swallows a stop but rethrows anything else', () => {
  assert.equal(ignoreStop(new SimulationStopped()), undefined);
  assert.throws(() => ignoreStop(new TypeError('boom')), TypeError);
});

test('TimerClock resolves delays and rejects the ones it cancels', () => {
  const clock = new TimerClock();
  const reason = new SimulationStopped();
  const startedAt = clock.now();

  return clock
    .delay(20)
    .then(() => {
      assert.ok(clock.now() - startedAt >= 15);
      const cancelled = clock.delay(60_000);
      clock.cancelAll(reason);
      return assert.rejects(cancelled, reason);
    });
});
