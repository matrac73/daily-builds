/** Letters used to identify the answers on a card, in display order. */
export const LETTERS = 'ABCDEFGH';

/**
 * Returns a shuffled copy of `items` (Fisher–Yates), leaving the input untouched.
 * `random` must behave like `Math.random`; inject a seeded generator for
 * reproducible results.
 */
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Builds the lettered answers for `card`: its own answer plus distractors
 * borrowed from the answers of other cards in `deck`. Cards sharing the
 * card's category are preferred so the wrong answers stay plausible.
 */
export function buildChoices(card, deck, { random = Math.random, count = 4 } = {}) {
  const seen = new Set([card.answer]);
  const related = [];
  const unrelated = [];
  for (const other of shuffle(deck, random)) {
    if (seen.has(other.answer)) continue;
    seen.add(other.answer);
    (other.category === card.category ? related : unrelated).push(other.answer);
  }

  const distractors = [...related, ...unrelated].slice(0, count - 1);
  if (distractors.length < count - 1) {
    throw new RangeError(`Not enough distinct answers in the deck to offer ${count} choices.`);
  }

  const choices = shuffle([card.answer, ...distractors], random).map((text, index) =>
    Object.freeze({ letter: LETTERS[index], text, correct: text === card.answer }),
  );
  return Object.freeze(choices);
}

/**
 * A quiz over a deck of cards: deals one card at a time in random order,
 * records the answer given to it and keeps the tallies of right and wrong
 * answers. Once the deck is exhausted it is reshuffled and dealt again.
 */
export class QuizSession {
  #deck;
  #random;
  #choiceCount;
  #order = [];
  #position = 0;
  #choices = [];
  #selected = null;
  #tally = { correct: 0, incorrect: 0 };

  constructor(deck, { random = Math.random, choiceCount = 4 } = {}) {
    if (choiceCount < 2 || choiceCount > LETTERS.length) {
      throw new RangeError(`choiceCount must be between 2 and ${LETTERS.length}.`);
    }
    const distinctAnswers = new Set(deck.map((card) => card.answer)).size;
    if (distinctAnswers < choiceCount) {
      throw new RangeError(
        `A deck needs at least ${choiceCount} distinct answers, got ${distinctAnswers}.`,
      );
    }
    this.#deck = [...deck];
    this.#random = random;
    this.#choiceCount = choiceCount;
    this.#deal();
  }

  /** The card currently displayed. */
  get card() {
    return this.#order[this.#position];
  }

  /** The lettered answers of the current card (a new array for every card). */
  get choices() {
    return this.#choices;
  }

  /** Index of the answer picked for the current card, or `null`. */
  get selected() {
    return this.#selected;
  }

  get answered() {
    return this.#selected !== null;
  }

  /** 1-based position of the current card in the current pass over the deck. */
  get position() {
    return this.#position + 1;
  }

  get size() {
    return this.#deck.length;
  }

  get tally() {
    return { ...this.#tally };
  }

  /**
   * Records the answer at `index` for the current card and returns whether it
   * is correct. A card can only be answered once: later calls return `null`.
   */
  answer(index) {
    if (this.answered) return null;
    const choice = this.#choices[index];
    if (!choice) throw new RangeError(`No answer at index ${index}.`);
    this.#selected = index;
    this.#tally[choice.correct ? 'correct' : 'incorrect']++;
    return choice.correct;
  }

  /** Moves to the next card, reshuffling when the deck is exhausted. */
  next() {
    if (this.#position + 1 < this.#order.length) {
      this.#position++;
      this.#present();
    } else {
      this.#deal();
    }
  }

  /** Re-randomizes the deck and starts a new pass. Tallies are kept. */
  shuffle() {
    this.#deal();
  }

  /** Clears the tallies without changing the current card. */
  reset() {
    this.#tally = { correct: 0, incorrect: 0 };
  }

  #deal() {
    const previous = this.card;
    this.#order = shuffle(this.#deck, this.#random);
    if (this.#order.length > 1 && this.#order[0] === previous) {
      // Never show the same card twice in a row across a reshuffle.
      this.#order.push(this.#order.shift());
    }
    this.#position = 0;
    this.#present();
  }

  #present() {
    this.#choices = buildChoices(this.card, this.#deck, {
      random: this.#random,
      count: this.#choiceCount,
    });
    this.#selected = null;
  }
}
