import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCommand } from '../src/core/command.js';

test('parses space-separated user names', () => {
  assert.deepEqual(parseCommand('/tz fred nisha ming'), {
    ok: true,
    names: ['fred', 'nisha', 'ming'],
    everyone: false,
  });
});

test('accepts @mentions, commas, extra whitespace and any command casing', () => {
  assert.deepEqual(parseCommand('  /TZ  @fred,  @nisha ,ming  ').names, ['fred', 'nisha', 'ming']);
});

test('removes duplicates case-insensitively, keeping first spelling', () => {
  assert.deepEqual(parseCommand('/tz Fred @fred FRED nisha').names, ['Fred', 'nisha']);
});

test('recognises broadcast mentions', () => {
  assert.deepEqual(parseCommand('/tz @channel'), { ok: true, names: [], everyone: true });
  assert.deepEqual(parseCommand('/tz @here Europe/Paris'), {
    ok: true,
    names: ['Europe/Paris'],
    everyone: true,
  });
});

test('rejects a command without names', () => {
  for (const input of ['/tz', '/tz   ', '/tz @ ,']) {
    const result = parseCommand(input);
    assert.equal(result.ok, false);
    assert.match(result.error, /Usage/);
  }
});

test('rejects anything that is not /tz', () => {
  for (const input of ['hello', '/tzfred', '/time fred', '', null]) {
    assert.equal(parseCommand(input).ok, false);
  }
});
