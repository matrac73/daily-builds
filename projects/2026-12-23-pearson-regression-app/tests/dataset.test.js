import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parseDataset, parseReal, validateField } from '../src/lib/dataset.js';
import { analyze, interpret } from '../src/lib/stats.js';

test('parseReal accepts real numbers', () => {
  const cases = { 12: 12, ' -3.5 ': -3.5, '+.5': 0.5, '4.': 4, '1e3': 1000, '2E-2': 0.02 };
  for (const [text, value] of Object.entries(cases)) assert.equal(parseReal(text), value, text);
});

test('parseReal rejects everything else', () => {
  for (const text of ['', ' ', 'abc', '12px', '1,5', '1 2', '-', '.', '0x1F', 'NaN', 'Infinity', '1e999']) {
    assert.equal(parseReal(text), null, JSON.stringify(text));
  }
});

test('validateField tells empty and invalid values apart', () => {
  assert.match(validateField('x', '  '), /Enter a value for x/);
  assert.match(validateField('y', 'abc'), /y must be a real number/);
  assert.equal(validateField('x', '0'), null);
});

test('parses comma, tab, semicolon and space separated columns', () => {
  const expected = [{ x: 1.5, y: 2 }, { x: -3, y: 4 }];
  for (const text of ['1.5,2\n-3,4', '1.5\t2\n-3\t4', '1.5;2\n-3;4', '1.5 2\n-3   4']) {
    assert.deepEqual(parseDataset(text).points, expected, JSON.stringify(text));
  }
});

test('reads decimal commas in semicolon separated files', () => {
  assert.deepEqual(parseDataset('1,5;2,25').points, [{ x: 1.5, y: 2.25 }]);
});

test('uses a header row as labels, including quoted delimiters', () => {
  const result = parseDataset('\uFEFF"Height, cm",Weight\r\n180,75\r\n');
  assert.deepEqual(result.labels, { x: 'Height, cm', y: 'Weight' });
  assert.deepEqual(result.points, [{ x: 180, y: 75 }]);
  assert.deepEqual(result.skippedLines, []);
});

test('reports unreadable lines by number and keeps the rest', () => {
  const result = parseDataset('1,2\n\n3\nfour,5\n6,7,8\n9,10');
  assert.deepEqual(result.points, [{ x: 1, y: 2 }, { x: 9, y: 10 }]);
  assert.deepEqual(result.skippedLines, [3, 4, 5]);
  assert.equal(result.labels, null);
});

test('an empty file yields nothing', () => {
  assert.deepEqual(parseDataset(' \n\n'), { points: [], labels: null, skippedLines: [] });
});

test('the bundled examples cover all three interpretations', async () => {
  const samples = {
    'study-hours.csv': 'Some correlation',
    'coffee-typing.csv': 'Neutral',
    'temperature-car-price.csv': 'No correlation',
  };
  for (const [file, expected] of Object.entries(samples)) {
    const text = await readFile(new URL(`../samples/${file}`, import.meta.url), 'utf8');
    const { points, labels, skippedLines } = parseDataset(text);
    assert.ok(labels, file);
    assert.deepEqual(skippedLines, [], file);
    const { r } = analyze(points);
    assert.equal(interpret(r), expected, `${file}: r = ${r}`);
  }
});
