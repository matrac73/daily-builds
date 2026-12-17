import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { splitInlineCode } from '../src/text.js';

describe('splitInlineCode', () => {
  it('returns plain text as a single segment', () => {
    assert.deepEqual(splitInlineCode('A closure'), [{ value: 'A closure', code: false }]);
  });

  it('separates backtick-delimited code from the surrounding text', () => {
    assert.deepEqual(splitInlineCode('What does `typeof null` return?'), [
      { value: 'What does ', code: false },
      { value: 'typeof null', code: true },
      { value: ' return?', code: false },
    ]);
  });

  it('handles text made only of code', () => {
    assert.deepEqual(splitInlineCode('`map()`'), [{ value: 'map()', code: true }]);
  });

  it('handles several code spans', () => {
    assert.deepEqual(splitInlineCode('`let` and `const`'), [
      { value: 'let', code: true },
      { value: ' and ', code: false },
      { value: 'const', code: true },
    ]);
  });

  it('keeps markup characters as literal text', () => {
    assert.deepEqual(splitInlineCode('`<script>` & co'), [
      { value: '<script>', code: true },
      { value: ' & co', code: false },
    ]);
  });

  it('returns no segments for an empty string', () => {
    assert.deepEqual(splitInlineCode(''), []);
  });
});
