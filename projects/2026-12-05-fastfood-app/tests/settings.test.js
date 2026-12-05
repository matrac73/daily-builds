import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FIELDS, validateSettings } from '../src/core/settings.js';

const VALID = {
  arrivalInterval: '2',
  fulfilmentInterval: '2.5',
  orderTakingTime: '1',
  deliveryTime: '0',
  duration: '',
};

test('the initial values of the form are valid', () => {
  const initial = Object.fromEntries(FIELDS.map((field) => [field.name, field.initial]));

  assert.equal(validateSettings(initial).valid, true);
});

test('valid input is converted from seconds to milliseconds', () => {
  assert.deepEqual(validateSettings(VALID), {
    valid: true,
    errors: {},
    settings: {
      arrivalInterval: 2000,
      fulfilmentInterval: 2500,
      orderTakingTime: 1000,
      deliveryTime: 0,
      duration: 0,
    },
  });
});

test('whitespace and decimal commas are tolerated', () => {
  const { valid, settings } = validateSettings({ ...VALID, arrivalInterval: ' 0,5 ', duration: '90' });

  assert.equal(valid, true);
  assert.equal(settings.arrivalInterval, 500);
  assert.equal(settings.duration, 90_000);
});

test('a missing required interval gets its own message', () => {
  const { valid, errors } = validateSettings({ ...VALID, arrivalInterval: '   ' });

  assert.equal(valid, false);
  assert.deepEqual(Object.keys(errors), ['arrivalInterval']);
  assert.match(errors.arrivalInterval, /^Customer arrival interval is required/);
});

test('text that is not a number is quoted back to the user', () => {
  const { errors } = validateSettings({ ...VALID, fulfilmentInterval: 'fast', duration: '1e3' });

  assert.match(errors.fulfilmentInterval, /“fast” is not a number/);
  assert.match(errors.fulfilmentInterval, /order fulfilment interval/);
  assert.match(errors.duration, /“1e3” is not a number/);
});

test('out-of-range values report the allowed range', () => {
  const { errors } = validateSettings({
    arrivalInterval: '0',
    fulfilmentInterval: '-3',
    orderTakingTime: '61',
    deliveryTime: '0',
    duration: '0.5',
  });

  assert.deepEqual(errors, {
    arrivalInterval: 'Customer arrival interval must be between 0.1 and 60 seconds.',
    fulfilmentInterval: 'Order fulfilment interval must be between 0.1 and 60 seconds.',
    orderTakingTime: 'Order taking time must be between 0 and 60 seconds.',
    duration: 'Simulation duration must be between 1 and 3600 seconds.',
  });
});

test('valid fields are still returned next to invalid ones', () => {
  const { valid, settings } = validateSettings({ ...VALID, deliveryTime: 'x' });

  assert.equal(valid, false);
  assert.equal(settings.arrivalInterval, 2000);
  assert.equal('deliveryTime' in settings, false);
});
