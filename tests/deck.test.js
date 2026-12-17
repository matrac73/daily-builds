import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { deck } from '../src/deck.js';
import { QuizSession } from '../src/quiz.js';

describe('built-in deck', () => {
  it('has a title and enough cards', () => {
    assert.equal(typeof deck.title, 'string');
    assert.ok(deck.title.length > 0);
    assert.ok(deck.cards.length >= 4);
  });

  it('gives every card the required non-empty text fields', () => {
    for (const card of deck.cards) {
      for (const field of ['id', 'category', 'question', 'answer', 'info']) {
        assert.equal(typeof card[field], 'string', `${card.id}.${field}`);
        assert.ok(card[field].trim().length > 0, `${card.id}.${field}`);
      }
    }
  });

  it('uses unique ids and unique answers', () => {
    const ids = deck.cards.map((card) => card.id);
    const answers = deck.cards.map((card) => card.answer);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(new Set(answers).size, answers.length);
  });

  it('balances its backticks so inline code renders correctly', () => {
    for (const card of deck.cards) {
      for (const field of ['question', 'answer', 'info']) {
        const backticks = card[field].split('`').length - 1;
        assert.equal(backticks % 2, 0, `${card.id}.${field}`);
      }
    }
  });

  it('has enough cards per category to keep all wrong answers on topic', () => {
    const sizes = new Map();
    for (const card of deck.cards) {
      sizes.set(card.category, (sizes.get(card.category) ?? 0) + 1);
    }
    for (const [category, size] of sizes) {
      assert.ok(size >= 4, `category "${category}" has only ${size} cards`);
    }
  });

  it('can be played from start to finish', () => {
    const session = new QuizSession(deck.cards);
    for (let i = 0; i < deck.cards.length * 2; i++) {
      assert.equal(session.choices.length, 4);
      assert.equal(session.answer(session.choices.findIndex((choice) => choice.correct)), true);
      session.next();
    }
    assert.deepEqual(session.tally, { correct: deck.cards.length * 2, incorrect: 0 });
  });
});
