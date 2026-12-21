import test from 'node:test';
import assert from 'node:assert/strict';
import { OPERATIONS, applyOperation, describeOperation, resolveCollision } from '../src/boolean.js';

const PAIRS = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];

const EXPECTED = {
  AND: [0, 0, 0, 1],
  OR: [0, 1, 1, 1],
  XOR: [0, 1, 1, 0],
  NOR: [1, 0, 0, 0],
  NOT: [1, 0, 1, 0], // negates the opponent's value
};

test('every operation follows its truth table', () => {
  assert.deepEqual([...OPERATIONS].sort(), Object.keys(EXPECTED).sort());
  for (const op of OPERATIONS) {
    const actual = PAIRS.map(([own, other]) => applyOperation(op, own, other));
    assert.deepEqual(actual, EXPECTED[op], op);
  }
});

test('applyOperation rejects unknown operations and non-bit values', () => {
  assert.throws(() => applyOperation('NAND', 0, 1), /Unknown operation/);
  assert.throws(() => applyOperation('AND', 2, 1), /0 or 1/);
  assert.throws(() => applyOperation('OR', true, 1), /0 or 1/);
});

test('describeOperation renders a readable formula', () => {
  assert.equal(describeOperation('AND', 1, 0), '1 AND 0');
  assert.equal(describeOperation('NOT', 1, 0), 'NOT 0');
});

test('the bot whose result is 1 wins the collision', () => {
  const a = { value: 1, operation: 'OR' }; // 1 OR 0 = 1
  const b = { value: 0, operation: 'AND' }; // 0 AND 1 = 0
  assert.deepEqual(resolveCollision(a, b), { resultA: 1, resultB: 0, winner: 'a' });
  assert.equal(resolveCollision(b, a).winner, 'b');
});

test('equal results are a tie', () => {
  const a = { value: 1, operation: 'AND' }; // 1 AND 1 = 1
  const b = { value: 1, operation: 'OR' }; // 1 OR 1 = 1
  assert.deepEqual(resolveCollision(a, b), { resultA: 1, resultB: 1, winner: null });
  const c = { value: 0, operation: 'AND' };
  const d = { value: 0, operation: 'XOR' };
  assert.equal(resolveCollision(c, d).winner, null);
});
