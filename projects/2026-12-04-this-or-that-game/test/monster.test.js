import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createMonster, createRoster, renderMonster } from '../src/monster.js';

const count = (text, pattern) => (text.match(pattern) ?? []).length;

test('createMonster is deterministic', () => {
  assert.deepEqual(createMonster(12), createMonster(12));
});

test('createMonster derives id, name and traits from the seed', () => {
  const monster = createMonster(5);
  assert.equal(monster.id, 'm5');
  assert.match(monster.name, /^[A-Z][a-z]+$/);
  assert.ok(monster.traits.hue >= 0 && monster.traits.hue < 360);
  assert.ok([1, 2, 3].includes(monster.traits.eyes));
});

test('different seeds give visibly different monsters', () => {
  const drawings = new Set(Array.from({ length: 40 }, (_, i) => createMonster(i + 1).svg));
  assert.ok(drawings.size >= 38);
});

test('every generated SVG is self-contained and well formed', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { svg } = createMonster(seed);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"'));
    assert.ok(svg.endsWith('</svg>'));
    assert.equal(count(svg, /<g[ >]/g), count(svg, /<\/g>/g), `unbalanced groups for seed ${seed}`);
    assert.doesNotMatch(svg, /NaN|undefined|null/);
    assert.doesNotMatch(svg, /<script|href|on\w+=/i);
  }
});

test('renderMonster draws one white eyeball per eye', () => {
  const base = createMonster(1).traits;
  for (const eyes of [1, 2, 3]) {
    const svg = renderMonster({ ...base, eyes, mouth: 'smile' });
    assert.equal(count(svg, /r="(21|14|11|12)" fill="#fff"/g), eyes);
  }
});

test('renderMonster reflects optional traits', () => {
  const base = { ...createMonster(1).traits, topper: 'none', pattern: 'plain', cheeks: false, mouth: 'smile' };
  const plain = renderMonster(base);
  assert.ok(renderMonster({ ...base, topper: 'horns' }).length > plain.length);
  assert.ok(renderMonster({ ...base, pattern: 'spots' }).length > plain.length);
  assert.ok(renderMonster({ ...base, cheeks: true }).length > plain.length);
  assert.notEqual(renderMonster({ ...base, mouth: 'fangs' }), plain);
  assert.notEqual(renderMonster({ ...base, body: base.body === 'tall' ? 'round' : 'tall' }), plain);
});

test('createRoster returns the requested number of uniquely named monsters', () => {
  const roster = createRoster(16);
  assert.equal(roster.length, 16);
  assert.equal(new Set(roster.map((monster) => monster.name)).size, 16);
  assert.equal(new Set(roster.map((monster) => monster.id)).size, 16);
});

test('createRoster is stable between calls', () => {
  assert.deepEqual(createRoster(16), createRoster(16));
});
