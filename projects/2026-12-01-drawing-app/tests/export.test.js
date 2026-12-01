import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FORMATS, canvasToBlob, exportFilename } from '../src/export.js';

test('exportFilename is timestamped and zero-padded', () => {
  const date = new Date(2026, 11, 1, 9, 3, 5);
  assert.equal(exportFilename('png', date), 'drawing-20261201-090305.png');
  assert.equal(exportFilename('jpg', date), 'drawing-20261201-090305.jpg');
});

test('canvasToBlob asks the canvas for the right mime type and quality', async () => {
  const requests = [];
  const canvas = {
    toBlob(callback, mime, quality) {
      requests.push([mime, quality]);
      callback({ type: mime });
    },
  };

  assert.deepEqual(await canvasToBlob(canvas, 'png'), { type: 'image/png' });
  assert.deepEqual(await canvasToBlob(canvas, 'jpg'), { type: 'image/jpeg' });
  assert.deepEqual(requests, [
    ['image/png', undefined],
    ['image/jpeg', FORMATS.jpg.quality],
  ]);
});

test('canvasToBlob rejects when the browser cannot encode the canvas', async () => {
  const canvas = { toBlob: (callback) => callback(null) };
  await assert.rejects(canvasToBlob(canvas, 'png'), /could not be encoded/);
});
