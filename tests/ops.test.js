import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BACKGROUND, MAX_SIZE, MIN_SIZE, TOOLS, clampSize, extendOp, isDrawable, startOp } from '../src/ops.js';

const style = { color: '#ff0000', size: 12, fill: true };
const origin = { x: 5, y: 5 };

test('clampSize keeps the tool size within bounds', () => {
  assert.equal(clampSize(0), MIN_SIZE);
  assert.equal(clampSize(1000), MAX_SIZE);
  assert.equal(clampSize('12.4'), 12);
  assert.equal(clampSize('nope'), MIN_SIZE);
});

test('every tool can start an op', () => {
  for (const tool of TOOLS) assert.ok(startOp(tool, style, origin).type);
  assert.throws(() => startOp('spray', style, origin), /Unknown tool/);
});

test('the brush starts a stroke in the current color and size', () => {
  assert.deepEqual(startOp('brush', style, origin), {
    type: 'stroke',
    color: '#ff0000',
    size: 12,
    points: [origin],
  });
});

test('the eraser paints with the background color', () => {
  assert.equal(startOp('eraser', style, origin).color, BACKGROUND);
});

test('shapes honour the fill option, lines never fill', () => {
  assert.equal(startOp('rect', style, origin).fill, true);
  assert.equal(startOp('star', { ...style, fill: false }, origin).fill, false);
  assert.equal(startOp('line', style, origin).fill, false);
});

test('extendOp appends stroke points and skips consecutive duplicates', () => {
  const op = startOp('brush', style, origin);
  extendOp(op, { x: 5, y: 5 });
  extendOp(op, { x: 6, y: 7 });
  extendOp(op, { x: 6, y: 7 });
  assert.deepEqual(op.points, [origin, { x: 6, y: 7 }]);
});

test('extendOp moves the end of a shape and keeps its start', () => {
  const op = startOp('ellipse', style, origin);
  extendOp(op, { x: 50, y: 60 });
  extendOp(op, { x: 80, y: 90 });
  assert.deepEqual(op.from, origin);
  assert.deepEqual(op.to, { x: 80, y: 90 });
});

test('a click draws a dot with the brush but nothing with a shape tool', () => {
  assert.equal(isDrawable(startOp('brush', style, origin)), true);
  const rect = startOp('rect', style, origin);
  assert.equal(isDrawable(rect), false);
  assert.equal(isDrawable(extendOp(rect, { x: 9, y: 5 })), true);
});
