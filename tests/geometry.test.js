import assert from 'node:assert/strict';
import { test } from 'node:test';

import { boxFromPoints, starPoints, toCanvasPoint } from '../src/geometry.js';

const bounds = { left: 100, top: 50, width: 800, height: 500 };

test('toCanvasPoint scales viewport coordinates to canvas pixels', () => {
  assert.deepEqual(toCanvasPoint(100, 50, bounds, 1600, 1000), { x: 0, y: 0 });
  assert.deepEqual(toCanvasPoint(500, 300, bounds, 1600, 1000), { x: 800, y: 500 });
  assert.deepEqual(toCanvasPoint(900, 550, bounds, 1600, 1000), { x: 1600, y: 1000 });
});

test('toCanvasPoint clamps points outside the canvas', () => {
  assert.deepEqual(toCanvasPoint(0, 0, bounds, 1600, 1000), { x: 0, y: 0 });
  assert.deepEqual(toCanvasPoint(5000, 5000, bounds, 1600, 1000), { x: 1600, y: 1000 });
});

test('boxFromPoints is independent of the drag direction', () => {
  const expected = { x: 10, y: 20, width: 30, height: 40 };
  assert.deepEqual(boxFromPoints({ x: 10, y: 20 }, { x: 40, y: 60 }), expected);
  assert.deepEqual(boxFromPoints({ x: 40, y: 60 }, { x: 10, y: 20 }), expected);
  assert.deepEqual(boxFromPoints({ x: 40, y: 20 }, { x: 10, y: 60 }), expected);
});

test('starPoints alternates outer and inner vertices starting at the top', () => {
  const box = { x: 0, y: 0, width: 200, height: 200 };
  const points = starPoints(box, 5, 0.5);

  assert.equal(points.length, 10);
  assert.deepEqual(points[0], { x: 100, y: 0 });

  const radii = points.map((p) => Math.hypot(p.x - 100, p.y - 100));
  radii.forEach((radius, i) => {
    assert.ok(Math.abs(radius - (i % 2 === 0 ? 100 : 50)) < 0.1, `vertex ${i} has radius ${radius}`);
  });
});

test('starPoints stays inside its bounding box, even when stretched', () => {
  const box = { x: 50, y: 10, width: 300, height: 80 };
  for (const point of starPoints(box, 7)) {
    assert.ok(point.x >= box.x && point.x <= box.x + box.width);
    assert.ok(point.y >= box.y && point.y <= box.y + box.height);
  }
});
