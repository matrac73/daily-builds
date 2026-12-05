import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_VISIBLE, layoutFloor } from '../src/core/floor-layout.js';
import { Restaurant } from '../src/core/restaurant.js';

const idle = () => new Restaurant({}).snapshot();
const keys = (lane) => lane.tokens.map((token) => token.key);

test('an idle restaurant has eight empty lanes', () => {
  const layout = layoutFloor(idle());

  assert.equal(Object.keys(layout).length, 8);
  for (const lane of Object.values(layout)) {
    assert.deepEqual(lane, { tokens: [], overflow: 0 });
  }
});

test('customers and orders are placed in the lane matching their progress', () => {
  const layout = layoutFloor({
    ...idle(),
    orderLine: [7, 8],
    orderDesk: { orderNumber: 6, customerId: 6 },
    kitchenQueue: [5],
    cooking: 4,
    pass: [3],
    delivering: 2,
    pickup: 1,
    servingLine: [2, 3, 4, 5].map((n) => ({ customerId: n, orderNumber: n })),
    recentDiners: [1],
  });

  assert.deepEqual(keys(layout.orderLine), ['customer-7', 'customer-8']);
  assert.deepEqual(keys(layout.desk), ['customer-6', 'order-6']);
  assert.deepEqual(keys(layout.kitchenQueue), ['order-5']);
  assert.deepEqual(keys(layout.grill), ['order-4']);
  assert.deepEqual(keys(layout.server), ['order-2', 'order-3']);
  assert.deepEqual(keys(layout.counter), ['order-1']);
  assert.deepEqual(keys(layout.servingLine), ['customer-2', 'customer-3', 'customer-4', 'customer-5']);
  assert.deepEqual(keys(layout.dining), ['customer-1']);
  assert.deepEqual(layout.grill.tokens[0], { key: 'order-4', kind: 'order', label: '#4' });
  assert.deepEqual(layout.dining.tokens[0], { key: 'customer-1', kind: 'customer', label: '1' });
});

test('a long lane is truncated and reports how many tokens are hidden', () => {
  const orderLine = Array.from({ length: MAX_VISIBLE + 5 }, (_, index) => index + 1);
  const { tokens, overflow } = layoutFloor({ ...idle(), orderLine }).orderLine;

  assert.equal(tokens.length, MAX_VISIBLE);
  assert.equal(tokens[0].key, 'customer-1');
  assert.equal(overflow, 5);
});
