import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CREDENTIALS, FIELDS, Status, validateField, validateLogin } from '../src/validate.js';

test('accepts the expected credentials', () => {
  const result = validateLogin({ ...CREDENTIALS });
  assert.equal(result.ok, true);
  assert.deepEqual(result.messages, []);
  for (const field of FIELDS) {
    assert.equal(result.fields[field].status, Status.OK);
  }
});

test('warns about empty fields', () => {
  const result = validateLogin({ userId: '', password: '' });
  assert.equal(result.ok, false);
  assert.equal(result.fields.userId.status, Status.WARNING);
  assert.equal(result.fields.password.status, Status.WARNING);
  assert.deepEqual(result.messages, ['User ID is required.', 'Password is required.']);
});

test('warns about any whitespace, even around a correct value', () => {
  for (const value of [' ', 'test user', ' testuser', 'testuser ', 'test\tuser', 'test\nuser']) {
    const { status, message } = validateField('userId', value);
    assert.equal(status, Status.WARNING, JSON.stringify(value));
    assert.equal(message, 'User ID must not contain spaces.');
  }
  assert.equal(validateField('password', 'my password').status, Status.WARNING);
});

test('reports a wrong user id as an error', () => {
  const result = validateLogin({ userId: 'someone', password: CREDENTIALS.password });
  assert.equal(result.ok, false);
  assert.equal(result.fields.userId.status, Status.ERROR);
  assert.equal(result.fields.password.status, Status.OK);
  assert.deepEqual(result.messages, ['User ID is incorrect.']);
});

test('reports a wrong password as an error', () => {
  const result = validateLogin({ userId: CREDENTIALS.userId, password: 'nope' });
  assert.equal(result.ok, false);
  assert.equal(result.fields.userId.status, Status.OK);
  assert.equal(result.fields.password.status, Status.ERROR);
  assert.deepEqual(result.messages, ['Password is incorrect.']);
});

test('credentials are case-sensitive', () => {
  assert.equal(validateField('userId', 'TestUser').status, Status.ERROR);
  assert.equal(validateField('password', 'MyPassword').status, Status.ERROR);
});

test('each field is validated independently', () => {
  const result = validateLogin({ userId: 'bad user', password: 'wrong' });
  assert.equal(result.fields.userId.status, Status.WARNING);
  assert.equal(result.fields.password.status, Status.ERROR);
  assert.deepEqual(result.messages, [
    'User ID must not contain spaces.',
    'Password is incorrect.',
  ]);
});

test('rejects unknown field names', () => {
  assert.throws(() => validateField('email', 'x'), RangeError);
});
