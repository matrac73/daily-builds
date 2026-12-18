/** Splits text into lowercase, accent-free words ("Éclair, 2%" -> ["eclair", "2"]). */
export function tokenize(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9*?]+/)
    .filter(Boolean);
}

/**
 * Turns one search term into a regular expression matched against whole words.
 * A term matches the beginning of a word; `*` stands for any run of characters
 * and `?` for exactly one, so "*berr" matches "strawberries" and "c?ke" "cake".
 * @param {string} term
 * @returns {RegExp}
 */
export function termToRegExp(term) {
  const body = term.replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${body}`);
}

/**
 * Parses the raw text typed by the user into search terms.
 * Terms made only of wildcards are dropped, since they would match everything.
 * @param {string} query
 * @returns {string[]}
 */
export function parseQuery(query) {
  return tokenize(query).filter((term) => /[a-z0-9]/.test(term));
}

/**
 * Inverted index over food names: each word maps to the set of foods containing
 * it, so a search only scans the (small) vocabulary instead of every food.
 */
export class FoodIndex {
  /** @param {import("./foods.js").Food[]} foods */
  constructor(foods) {
    this.foods = foods;
    /** @type {Map<string, Set<number>>} */
    this.words = new Map();
    foods.forEach((food, id) => {
      for (const word of tokenize(food.name)) {
        if (!this.words.has(word)) this.words.set(word, new Set());
        this.words.get(word).add(id);
      }
    });
  }

  /** @returns {Set<number>} ids of foods having a word that matches the term */
  #matchTerm(term) {
    const pattern = termToRegExp(term);
    const ids = new Set();
    for (const [word, foodIds] of this.words) {
      if (pattern.test(word)) foodIds.forEach((id) => ids.add(id));
    }
    return ids;
  }

  /**
   * Returns every food whose name matches all the query terms, best matches
   * first: names starting with the first term, then shorter names, then A-Z.
   * @param {string} query
   * @returns {import("./foods.js").Food[]}
   */
  search(query) {
    const terms = parseQuery(query);
    if (terms.length === 0) return [];

    let ids = this.#matchTerm(terms[0]);
    for (const term of terms.slice(1)) {
      if (ids.size === 0) break;
      const next = this.#matchTerm(term);
      ids = new Set([...ids].filter((id) => next.has(id)));
    }

    const lead = termToRegExp(terms[0]);
    const startsWithLead = (food) => (lead.test(tokenize(food.name)[0] ?? "") ? 0 : 1);
    return [...ids]
      .map((id) => this.foods[id])
      .sort(
        (a, b) =>
          startsWithLead(a) - startsWithLead(b) ||
          a.name.length - b.name.length ||
          a.name.localeCompare(b.name) ||
          a.calories - b.calories
      );
  }
}

/**
 * Paginates results: returns the first `pages * pageSize` items.
 * @template T
 * @param {T[]} results
 * @param {number} pages
 * @param {number} [pageSize]
 * @returns {{ items: T[], hasMore: boolean }}
 */
export function paginate(results, pages, pageSize = 25) {
  const items = results.slice(0, pages * pageSize);
  return { items, hasMore: items.length < results.length };
}
