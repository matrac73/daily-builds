import { test } from 'node:test';
import assert from 'node:assert/strict';

import { Status } from '../src/validate.js';
import { VARIABLES, applyStatus, overridesFor } from '../src/theme.js';

/** Minimal stand-in for a CSSStyleDeclaration. */
function fakeStyle(initial = {}) {
  const properties = new Map(Object.entries(initial));
  return {
    properties,
    setProperty: (name, value) => properties.set(name, value),
    removeProperty: (name) => properties.delete(name),
  };
}

test('the ok status overrides nothing', () => {
  assert.deepEqual(overridesFor(Status.OK), {});
});

test('a warning turns the text box light yellow', () => {
  assert.equal(overridesFor(Status.WARNING)['--field-bg'], 'lightyellow');
});

test('an error turns the text box light red', () => {
  assert.equal(overridesFor(Status.ERROR)['--field-bg'], 'mistyrose');
});

test('warnings and errors also restyle border, font size and font family', () => {
  for (const status of [Status.WARNING, Status.ERROR]) {
    assert.deepEqual(Object.keys(overridesFor(status)).sort(), [...VARIABLES].sort());
  }
  assert.notEqual(
    overridesFor(Status.WARNING)['--field-border'],
    overridesFor(Status.ERROR)['--field-border'],
  );
});

test('overrides only use known variables', () => {
  for (const status of Object.values(Status)) {
    for (const name of Object.keys(overridesFor(status))) {
      assert.ok(VARIABLES.includes(name), `${name} is not declared in VARIABLES`);
    }
  }
});

test('rejects unknown statuses', () => {
  assert.throws(() => overridesFor('fatal'), RangeError);
});

test('applyStatus sets every override on the style', () => {
  const style = fakeStyle();
  applyStatus(style, Status.ERROR);
  assert.deepEqual(Object.fromEntries(style.properties), overridesFor(Status.ERROR));
});

test('applyStatus replaces a previous status', () => {
  const style = fakeStyle();
  applyStatus(style, Status.WARNING);
  applyStatus(style, Status.ERROR);
  assert.deepEqual(Object.fromEntries(style.properties), overridesFor(Status.ERROR));
});

test('applyStatus with ok removes the overrides but leaves other properties', () => {
  const style = fakeStyle({ color: 'red' });
  applyStatus(style, Status.ERROR);
  applyStatus(style, Status.OK);
  assert.deepEqual(Object.fromEntries(style.properties), { color: 'red' });
});
