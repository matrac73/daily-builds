import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseHex,
  toHex,
  normalizeHex,
  relativeLuminance,
  contrastRatio,
  rgbToHsl,
  hslToRgb,
} from '../src/core/color.js';
import { VISIONS, simulate } from '../src/core/colorblind.js';

test('parseHex accepts short, long and hash-less notation', () => {
  assert.deepEqual(parseHex('#ff8000'), [255, 128, 0]);
  assert.deepEqual(parseHex('FF8000'), [255, 128, 0]);
  assert.deepEqual(parseHex(' #f80 '), [255, 136, 0]);
});

test('parseHex rejects malformed input', () => {
  for (const bad of ['', '#ff', '#ggg', '#1234567', 'red', null, 42]) {
    assert.equal(parseHex(bad), null);
  }
});

test('toHex rounds and clamps channels', () => {
  assert.equal(toHex([255.4, -3, 15.5]), '#ff0010');
  assert.equal(toHex([300, 0, 0]), '#ff0000');
});

test('normalizeHex canonicalises to lowercase #rrggbb', () => {
  assert.equal(normalizeHex('ABC'), '#aabbcc');
  assert.equal(normalizeHex('nope'), null);
});

test('relativeLuminance matches the WCAG reference points', () => {
  assert.equal(relativeLuminance([0, 0, 0]), 0);
  assert.ok(Math.abs(relativeLuminance([255, 255, 255]) - 1) < 1e-9);
});

test('contrastRatio is symmetric and matches known values', () => {
  const black = [0, 0, 0];
  const white = [255, 255, 255];
  assert.ok(Math.abs(contrastRatio(black, white) - 21) < 1e-9);
  assert.equal(contrastRatio(black, white), contrastRatio(white, black));
  assert.equal(contrastRatio(white, white), 1);
  // #767676 on white is the classic "just passes AA" grey.
  assert.ok(Math.abs(contrastRatio([118, 118, 118], white) - 4.54) < 0.01);
});

test('HSL conversion round-trips', () => {
  for (const rgb of [[255, 0, 0], [18, 52, 86], [122, 162, 247], [128, 128, 128], [0, 0, 0], [255, 255, 255]]) {
    assert.deepEqual(hslToRgb(rgbToHsl(rgb)), rgb);
  }
  assert.deepEqual(rgbToHsl([0, 0, 255]), [240, 1, 0.5]);
});

test('simulate leaves colours untouched for typical vision', () => {
  assert.deepEqual(simulate([12, 200, 99], 'normal'), [12, 200, 99]);
});

test('simulate keeps greys neutral for every vision type', () => {
  for (const { id } of VISIONS) {
    for (const [r, g, b] of [simulate([128, 128, 128], id), simulate([255, 255, 255], id)]) {
      assert.ok(Math.abs(r - g) <= 1 && Math.abs(g - b) <= 1, `${id}: ${r},${g},${b}`);
    }
  }
});

test('red and green collapse towards each other for red-green deficiencies', () => {
  const distance = (a, b) => Math.hypot(...a.map((channel, i) => channel - b[i]));
  const red = [220, 40, 40];
  const green = [60, 160, 60];
  for (const vision of ['protanopia', 'deuteranopia']) {
    assert.ok(
      distance(simulate(red, vision), simulate(green, vision)) < distance(red, green) / 2,
      vision,
    );
  }
});

test('achromatopsia removes all colour', () => {
  const [r, g, b] = simulate([200, 30, 90], 'achromatopsia');
  assert.equal(r, g);
  assert.equal(g, b);
});
