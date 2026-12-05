import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RECENT_DINERS, Restaurant } from '../src/core/restaurant.js';
import { VirtualClock } from './helpers/virtual-clock.js';

const SETTINGS = {
  arrivalInterval: 1000,
  orderTakingTime: 200,
  fulfilmentInterval: 500,
  deliveryTime: 100,
  duration: 0,
};

function open(overrides = {}) {
  const clock = new VirtualClock();
  const restaurant = new Restaurant({ ...SETTINGS, ...overrides }, clock);
  restaurant.start();
  return { clock, restaurant };
}

test('a restaurant that has not opened is empty and idle', () => {
  const snapshot = new Restaurant(SETTINGS, new VirtualClock()).snapshot();

  assert.deepEqual(snapshot, {
    running: false,
    elapsedMs: 0,
    orderLine: [],
    orderDesk: null,
    kitchenQueue: [],
    cooking: null,
    pass: [],
    delivering: null,
    pickup: null,
    servingLine: [],
    recentDiners: [],
    servedCount: 0,
    averageWaitMs: null,
  });
});

test('a customer moves through every station in turn', () => {
  const { clock, restaurant } = open();

  return clock
    .advance(999)
    .then(() => {
      const snapshot = restaurant.snapshot();
      assert.equal(snapshot.running, true);
      assert.equal(snapshot.orderDesk, null, 'nobody has arrived yet');
      return clock.advance(1);
    })
    .then(() => {
      const snapshot = restaurant.snapshot();
      assert.deepEqual(snapshot.orderDesk, { orderNumber: 1, customerId: 1 });
      assert.deepEqual(snapshot.orderLine, []);
      assert.deepEqual(snapshot.servingLine, []);
      return clock.advance(200);
    })
    .then(() => {
      const snapshot = restaurant.snapshot();
      assert.equal(snapshot.orderDesk, null);
      assert.equal(snapshot.cooking, 1);
      assert.deepEqual(snapshot.servingLine, [{ customerId: 1, orderNumber: 1 }]);
      return clock.advance(500);
    })
    .then(() => {
      const snapshot = restaurant.snapshot();
      assert.equal(snapshot.cooking, null);
      assert.equal(snapshot.delivering, 1);
      assert.equal(snapshot.pickup, null);
      assert.equal(snapshot.servingLine.length, 1, 'still waiting for the announcement');
      return clock.advance(100);
    })
    .then(() => {
      const snapshot = restaurant.snapshot();
      assert.equal(snapshot.delivering, null);
      assert.equal(snapshot.pickup, 1);
      assert.deepEqual(snapshot.servingLine, []);
      assert.deepEqual(snapshot.recentDiners, [1]);
      assert.equal(snapshot.servedCount, 1);
      assert.equal(snapshot.averageWaitMs, 800);
    });
});

test('customers arrive at a constant rate and queue while the order taker is busy', () => {
  const { clock, restaurant } = open({ arrivalInterval: 100, orderTakingTime: 10_000 });

  return clock.advance(550).then(() => {
    const snapshot = restaurant.snapshot();
    assert.deepEqual(snapshot.orderDesk, { orderNumber: 1, customerId: 1 });
    assert.deepEqual(snapshot.orderLine, [2, 3, 4, 5]);
  });
});

test('orders wait in sequence when the kitchen is the bottleneck', () => {
  const { clock, restaurant } = open({
    arrivalInterval: 100,
    orderTakingTime: 0,
    fulfilmentInterval: 1000,
  });

  return clock.advance(550).then(() => {
    const snapshot = restaurant.snapshot();
    assert.equal(snapshot.cooking, 1);
    assert.deepEqual(snapshot.kitchenQueue, [2, 3, 4, 5]);
    assert.equal(snapshot.servingLine.length, 5);
    assert.equal(snapshot.servedCount, 0);
  });
});

test('orders are fulfilled at a constant rate and served in the order they were placed', () => {
  const { clock, restaurant } = open({
    arrivalInterval: 100,
    orderTakingTime: 0,
    fulfilmentInterval: 1000,
    deliveryTime: 0,
  });
  const announced = [];
  restaurant.addEventListener('change', () => {
    const { pickup } = restaurant.snapshot();
    if (pickup !== null && announced.at(-1) !== pickup) announced.push(pickup);
  });

  // The first order reaches the cook at t=100; one more is done every second.
  return clock.advance(3150).then(() => {
    assert.deepEqual(announced, [1, 2, 3]);
    assert.equal(restaurant.snapshot().servedCount, 3);
  });
});

test('cooked orders wait on the pass while the server is busy', () => {
  const { clock, restaurant } = open({
    arrivalInterval: 100,
    orderTakingTime: 0,
    fulfilmentInterval: 100,
    deliveryTime: 1000,
  });

  return clock.advance(450).then(() => {
    const snapshot = restaurant.snapshot();
    assert.equal(snapshot.delivering, 1);
    assert.deepEqual(snapshot.pass, [2, 3]);
    assert.equal(snapshot.cooking, 4);
  });
});

test('only the most recent diners are listed', () => {
  const { clock, restaurant } = open({
    arrivalInterval: 10,
    orderTakingTime: 0,
    fulfilmentInterval: 1,
    deliveryTime: 0,
  });

  return clock.advance(205).then(() => {
    const snapshot = restaurant.snapshot();
    assert.equal(snapshot.servedCount, 20);
    assert.equal(snapshot.recentDiners.length, RECENT_DINERS);
    assert.equal(snapshot.recentDiners.at(-1), 20);
  });
});

test('stopping freezes the restaurant', () => {
  const { clock, restaurant } = open();

  return clock
    .advance(1100)
    .then(() => {
      restaurant.stop();
      return clock.advance(60_000);
    })
    .then(() => {
      const snapshot = restaurant.snapshot();
      assert.equal(snapshot.running, false);
      assert.equal(snapshot.elapsedMs, 1100);
      assert.deepEqual(snapshot.orderDesk, { orderNumber: 1, customerId: 1 });
      assert.deepEqual(snapshot.orderLine, []);
      assert.equal(snapshot.servedCount, 0);
    });
});

test('the simulation stops by itself after the requested duration', () => {
  const { clock, restaurant } = open({ duration: 2500 });

  return clock.advance(10_000).then(() => {
    const snapshot = restaurant.snapshot();
    assert.equal(snapshot.running, false);
    assert.equal(snapshot.elapsedMs, 2500);
    assert.equal(snapshot.servedCount, 1);
    assert.equal(snapshot.cooking, 2, 'the second order was left on the grill');
  });
});

test('a change event is dispatched on start, on every move and on stop', () => {
  const clock = new VirtualClock();
  const restaurant = new Restaurant(SETTINGS, clock);
  let changes = 0;
  restaurant.addEventListener('change', () => {
    changes += 1;
  });

  restaurant.start();
  assert.equal(changes, 1);

  return clock.advance(1000).then(() => {
    const beforeStop = changes;
    assert.ok(beforeStop > 1);
    restaurant.stop();
    assert.equal(changes, beforeStop + 1);
    restaurant.stop();
    assert.equal(changes, beforeStop + 1, 'stopping twice is a no-op');
  });
});

test('a restaurant cannot be started twice', () => {
  const { restaurant } = open();

  assert.throws(() => restaurant.start(), /already run/);
  restaurant.stop();
  assert.throws(() => restaurant.start(), /already run/);
});
