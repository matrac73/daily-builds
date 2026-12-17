import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { LETTERS, QuizSession, buildChoices, shuffle } from '../src/quiz.js';

/** Small deterministic PRNG (mulberry32) so every run sees the same shuffles. */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDeck(size, categoryOf = () => 'general') {
  return Array.from({ length: size }, (_, i) => ({
    id: `card-${i}`,
    category: categoryOf(i),
    question: `Question ${i}?`,
    answer: `Answer ${i}`,
    info: `Info ${i}`,
  }));
}

const correctIndex = (session) => session.choices.findIndex((choice) => choice.correct);
const wrongIndex = (session) => session.choices.findIndex((choice) => !choice.correct);

describe('shuffle', () => {
  it('returns a permutation without mutating its input', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const snapshot = [...items];
    const result = shuffle(items, seeded(1));

    assert.deepEqual(items, snapshot);
    assert.notEqual(result, items);
    assert.deepEqual([...result].sort(), snapshot);
  });

  it('is reproducible for a given random source', () => {
    const items = makeDeck(10);
    assert.deepEqual(shuffle(items, seeded(42)), shuffle(items, seeded(42)));
  });

  it('actually reorders the items', () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    assert.notDeepEqual(shuffle(items, seeded(7)), items);
  });
});

describe('buildChoices', () => {
  it('offers four distinct lettered answers with exactly one correct', () => {
    const deck = makeDeck(10);
    for (let seed = 0; seed < 50; seed++) {
      const card = deck[seed % deck.length];
      const choices = buildChoices(card, deck, { random: seeded(seed) });

      assert.deepEqual(choices.map((choice) => choice.letter), ['A', 'B', 'C', 'D']);
      assert.equal(new Set(choices.map((choice) => choice.text)).size, 4);
      const correct = choices.filter((choice) => choice.correct);
      assert.equal(correct.length, 1);
      assert.equal(correct[0].text, card.answer);
    }
  });

  it('draws the wrong answers from the other cards of the deck', () => {
    const deck = makeDeck(10);
    const answers = new Set(deck.map((card) => card.answer));
    const choices = buildChoices(deck[0], deck, { random: seeded(3) });

    for (const choice of choices) assert.ok(answers.has(choice.text));
  });

  it('puts the correct answer at varying positions', () => {
    const deck = makeDeck(10);
    const positions = new Set();
    for (let seed = 0; seed < 100; seed++) {
      const choices = buildChoices(deck[0], deck, { random: seeded(seed) });
      positions.add(choices.findIndex((choice) => choice.correct));
    }
    assert.equal(positions.size, 4);
  });

  it('prefers distractors from the same category', () => {
    const deck = makeDeck(12, (i) => (i < 6 ? 'first' : 'second'));
    const firstAnswers = new Set(deck.slice(0, 6).map((card) => card.answer));
    for (let seed = 0; seed < 30; seed++) {
      const choices = buildChoices(deck[2], deck, { random: seeded(seed) });
      for (const choice of choices) assert.ok(firstAnswers.has(choice.text));
    }
  });

  it('falls back to other categories when its own is too small', () => {
    const deck = makeDeck(8, (i) => (i < 2 ? 'tiny' : 'big'));
    const choices = buildChoices(deck[0], deck, { random: seeded(5) });

    assert.equal(choices.length, 4);
    assert.ok(choices.some((choice) => choice.text === deck[1].answer));
  });

  it('never repeats an answer shared by several cards', () => {
    const deck = makeDeck(6);
    deck[1].answer = deck[0].answer;
    deck[3].answer = deck[2].answer;
    for (let seed = 0; seed < 30; seed++) {
      const choices = buildChoices(deck[0], deck, { random: seeded(seed) });
      assert.equal(new Set(choices.map((choice) => choice.text)).size, 4);
      assert.equal(choices.filter((choice) => choice.correct).length, 1);
    }
  });

  it('honours a custom number of choices', () => {
    const deck = makeDeck(10);
    const choices = buildChoices(deck[0], deck, { random: seeded(1), count: 6 });
    assert.deepEqual(choices.map((choice) => choice.letter), [...LETTERS.slice(0, 6)]);
  });

  it('throws when the deck cannot supply enough distinct answers', () => {
    const deck = makeDeck(3);
    assert.throws(() => buildChoices(deck[0], deck), RangeError);
  });
});

describe('QuizSession', () => {
  it('rejects decks that are too small to build a card', () => {
    assert.throws(() => new QuizSession(makeDeck(3)), RangeError);
    const duplicated = makeDeck(5).map((card) => ({ ...card, answer: 'same' }));
    assert.throws(() => new QuizSession(duplicated), RangeError);
  });

  it('rejects an unsupported number of choices', () => {
    assert.throws(() => new QuizSession(makeDeck(20), { choiceCount: 1 }), RangeError);
    assert.throws(() => new QuizSession(makeDeck(20), { choiceCount: 9 }), RangeError);
  });

  it('starts on a card of the deck with fresh tallies', () => {
    const deck = makeDeck(8);
    const session = new QuizSession(deck, { random: seeded(1) });

    assert.ok(deck.includes(session.card));
    assert.equal(session.choices.length, 4);
    assert.equal(session.position, 1);
    assert.equal(session.size, 8);
    assert.equal(session.selected, null);
    assert.equal(session.answered, false);
    assert.deepEqual(session.tally, { correct: 0, incorrect: 0 });
  });

  it('picks a different starting card depending on the random source', () => {
    const deck = makeDeck(8);
    const starts = new Set();
    for (let seed = 0; seed < 40; seed++) {
      starts.add(new QuizSession(deck, { random: seeded(seed) }).card.id);
    }
    assert.ok(starts.size > 1);
  });

  it('counts a correct answer', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(2) });
    const index = correctIndex(session);

    assert.equal(session.answer(index), true);
    assert.equal(session.selected, index);
    assert.equal(session.answered, true);
    assert.deepEqual(session.tally, { correct: 1, incorrect: 0 });
  });

  it('counts an incorrect answer', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(2) });

    assert.equal(session.answer(wrongIndex(session)), false);
    assert.deepEqual(session.tally, { correct: 0, incorrect: 1 });
  });

  it('only accepts one answer per card', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(2) });
    const wrong = wrongIndex(session);
    session.answer(wrong);

    assert.equal(session.answer(correctIndex(session)), null);
    assert.equal(session.selected, wrong);
    assert.deepEqual(session.tally, { correct: 0, incorrect: 1 });
  });

  it('throws on an answer index that is not on the card', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(2) });
    assert.throws(() => session.answer(4), RangeError);
    assert.throws(() => session.answer(-1), RangeError);
    assert.equal(session.answered, false);
  });

  it('moves to an unanswered card with new choices on next()', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(3) });
    const firstCard = session.card;
    const firstChoices = session.choices;
    session.answer(0);
    session.next();

    assert.notEqual(session.card, firstCard);
    assert.notEqual(session.choices, firstChoices);
    assert.equal(session.position, 2);
    assert.equal(session.answered, false);
    assert.ok(session.choices.some((choice) => choice.text === session.card.answer));
  });

  it('shows every card once before reshuffling', () => {
    const deck = makeDeck(8);
    const session = new QuizSession(deck, { random: seeded(4) });
    const seen = [];
    for (let i = 0; i < deck.length; i++) {
      seen.push(session.card.id);
      session.next();
    }

    assert.equal(new Set(seen).size, deck.length);
    assert.equal(session.position, 1);
  });

  it('never shows the same card twice in a row, even across reshuffles', () => {
    const session = new QuizSession(makeDeck(4), { random: seeded(5) });
    for (let i = 0; i < 400; i++) {
      const previous = session.card;
      session.next();
      assert.notEqual(session.card, previous);
    }
  });

  it('keeps the tallies across cards', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(6) });
    session.answer(correctIndex(session));
    session.next();
    session.answer(wrongIndex(session));
    session.next();
    session.answer(correctIndex(session));

    assert.deepEqual(session.tally, { correct: 2, incorrect: 1 });
  });

  it('re-randomizes the deck on shuffle() while keeping the tallies', () => {
    const deck = makeDeck(8);
    const session = new QuizSession(deck, { random: seeded(7) });
    session.answer(correctIndex(session));
    session.next();
    session.next();
    const before = session.card;
    session.shuffle();

    assert.notEqual(session.card, before);
    assert.equal(session.position, 1);
    assert.equal(session.answered, false);
    assert.deepEqual(session.tally, { correct: 1, incorrect: 0 });

    const seen = new Set();
    for (let i = 0; i < deck.length; i++) {
      seen.add(session.card.id);
      session.next();
    }
    assert.equal(seen.size, deck.length);
  });

  it('clears the tallies on reset() without changing the card', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(8) });
    session.answer(wrongIndex(session));
    const card = session.card;
    session.reset();

    assert.deepEqual(session.tally, { correct: 0, incorrect: 0 });
    assert.equal(session.card, card);
    assert.equal(session.answered, true);
  });

  it('exposes the tally as a copy', () => {
    const session = new QuizSession(makeDeck(8), { random: seeded(9) });
    session.tally.correct = 99;
    assert.deepEqual(session.tally, { correct: 0, incorrect: 0 });
  });

  it('does not let later changes to the source array affect the session', () => {
    const deck = makeDeck(8);
    const session = new QuizSession(deck, { random: seeded(10) });
    deck.length = 0;
    session.next();
    assert.equal(session.size, 8);
  });
});
