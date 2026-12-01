import assert from 'node:assert/strict';
import { test } from 'node:test';

import { History } from '../src/history.js';

const op = (id) => ({ type: 'stroke', id });
const clear = { type: 'clear' };

test('a new history is blank with nothing to undo or redo', () => {
  const history = new History();
  assert.equal(history.isBlank, true);
  assert.equal(history.canUndo, false);
  assert.equal(history.canRedo, false);
  assert.equal(history.undo(), false);
  assert.equal(history.redo(), false);
});

test('undo and redo walk back and forth through ops', () => {
  const history = new History();
  history.push(op(1));
  history.push(op(2));

  assert.equal(history.undo(), true);
  assert.deepEqual(history.visibleOps(), [op(1)]);
  assert.equal(history.canRedo, true);

  assert.equal(history.redo(), true);
  assert.deepEqual(history.visibleOps(), [op(1), op(2)]);
  assert.equal(history.canRedo, false);
});

test('pushing a new op discards the redo stack', () => {
  const history = new History();
  history.push(op(1));
  history.undo();
  history.push(op(2));

  assert.equal(history.canRedo, false);
  assert.deepEqual(history.visibleOps(), [op(2)]);
});

test('clear hides earlier ops and can be undone', () => {
  const history = new History();
  history.push(op(1));
  history.push(clear);
  assert.equal(history.isBlank, true);

  history.push(op(2));
  assert.deepEqual(history.visibleOps(), [op(2)]);

  history.undo();
  history.undo();
  assert.deepEqual(history.visibleOps(), [op(1)]);
  assert.equal(history.isBlank, false);
});
