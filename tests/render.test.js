import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BACKGROUND } from '../src/ops.js';
import { drawOp, renderAll } from '../src/render.js';

/** A fake 2D context that records method calls and keeps assigned properties. */
function fakeContext() {
  const calls = [];
  const ctx = new Proxy(
    { calls },
    {
      get(target, name) {
        if (name in target) return target[name];
        return (...args) => calls.push([name, ...args]);
      },
    },
  );
  return ctx;
}

const names = (ctx) => ctx.calls.map(([name]) => name);

test('a stroke is drawn as a smoothed, round-capped path', () => {
  const ctx = fakeContext();
  drawOp(ctx, {
    type: 'stroke',
    color: '#123456',
    size: 6,
    points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 10 }],
  });

  assert.equal(ctx.strokeStyle, '#123456');
  assert.equal(ctx.lineWidth, 6);
  assert.equal(ctx.lineCap, 'round');
  assert.deepEqual(names(ctx), ['beginPath', 'moveTo', 'quadraticCurveTo', 'quadraticCurveTo', 'lineTo', 'stroke']);
  assert.deepEqual(ctx.calls.at(-2), ['lineTo', 20, 10]);
});

test('a single-point stroke still produces a dot', () => {
  const ctx = fakeContext();
  drawOp(ctx, { type: 'stroke', color: '#000000', size: 4, points: [{ x: 3, y: 4 }] });
  assert.deepEqual(ctx.calls, [['beginPath'], ['moveTo', 3, 4], ['lineTo', 3, 4], ['stroke']]);
});

test('a rectangle is normalised and only filled when asked', () => {
  const shape = { type: 'rect', color: '#00ff00', size: 2, from: { x: 50, y: 40 }, to: { x: 10, y: 10 } };

  const outlined = fakeContext();
  drawOp(outlined, { ...shape, fill: false });
  assert.deepEqual(outlined.calls, [['beginPath'], ['rect', 10, 10, 40, 30], ['stroke']]);

  const filled = fakeContext();
  drawOp(filled, { ...shape, fill: true });
  assert.deepEqual(names(filled), ['beginPath', 'rect', 'fill', 'stroke']);
  assert.equal(filled.fillStyle, '#00ff00');
});

test('an ellipse is inscribed in the dragged box', () => {
  const ctx = fakeContext();
  drawOp(ctx, { type: 'ellipse', color: '#000', size: 1, fill: false, from: { x: 0, y: 0 }, to: { x: 100, y: 60 } });
  assert.deepEqual(ctx.calls[1], ['ellipse', 50, 30, 50, 30, 0, 0, Math.PI * 2]);
});

test('a star is a closed ten-vertex polygon', () => {
  const ctx = fakeContext();
  drawOp(ctx, { type: 'star', color: '#000', size: 1, fill: false, from: { x: 0, y: 0 }, to: { x: 100, y: 100 } });
  const counts = Object.groupBy(names(ctx), (name) => name);
  assert.equal(counts.moveTo.length, 1);
  assert.equal(counts.lineTo.length, 9);
  assert.equal(counts.closePath.length, 1);
});

test('a line goes straight from start to end', () => {
  const ctx = fakeContext();
  drawOp(ctx, { type: 'line', color: '#000', size: 1, fill: false, from: { x: 1, y: 2 }, to: { x: 3, y: 4 } });
  assert.deepEqual(ctx.calls, [['beginPath'], ['moveTo', 1, 2], ['lineTo', 3, 4], ['stroke']]);
});

test('unknown ops are rejected', () => {
  assert.throws(() => drawOp(fakeContext(), { type: 'blob', from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }), /blob/);
});

test('renderAll paints the background first, then every op in order', () => {
  const ctx = fakeContext();
  const dot = (x) => ({ type: 'stroke', color: '#000', size: 1, points: [{ x, y: 0 }] });
  renderAll(ctx, [dot(1), dot(2)], 320, 200);

  assert.deepEqual(ctx.calls[0], ['fillRect', 0, 0, 320, 200]);
  const moves = ctx.calls.filter(([name]) => name === 'moveTo').map(([, x]) => x);
  assert.deepEqual(moves, [1, 2]);
});

test('renderAll on an empty drawing leaves a blank page', () => {
  const ctx = fakeContext();
  renderAll(ctx, [], 10, 10);
  assert.deepEqual(ctx.calls, [['fillRect', 0, 0, 10, 10]]);
  assert.equal(ctx.fillStyle, BACKGROUND);
});
