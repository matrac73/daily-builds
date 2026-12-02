// JavaScript port of lorem_ipsum/generator.py.
// Both implementations must stay in sync: for a given seed they produce
// byte-identical text (enforced by tests/test_parity.py).

export const MAX_COUNT = 1000;
export const UNITS = ["paragraphs", "sentences", "words"];
export const FORMATS = ["text", "html"];

const CLASSIC_WORDS = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
];
const CLASSIC_SENTENCE = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";

export const WORDS = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
  "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore", "et",
  "dolore", "magna", "aliqua", "enim", "ad", "minim", "veniam", "quis",
  "nostrud", "exercitation", "ullamco", "laboris", "nisi", "aliquip", "ex", "ea",
  "commodo", "consequat", "duis", "aute", "irure", "in", "reprehenderit", "voluptate",
  "velit", "esse", "cillum", "eu", "fugiat", "nulla", "pariatur", "excepteur",
  "sint", "occaecat", "cupidatat", "non", "proident", "sunt", "culpa", "qui",
  "officia", "deserunt", "mollit", "anim", "id", "est", "laborum", "perspiciatis",
  "unde", "omnis", "iste", "natus", "error", "voluptatem", "accusantium", "doloremque",
  "laudantium", "totam", "rem", "aperiam", "eaque", "ipsa", "quae", "ab",
  "illo", "inventore", "veritatis", "quasi", "architecto", "beatae", "vitae", "dicta",
  "explicabo", "nemo", "ipsam", "quia", "voluptas", "aspernatur", "aut", "odit",
  "fugit", "consequuntur", "magni", "dolores", "eos", "ratione", "sequi", "nesciunt",
  "neque", "porro", "quisquam", "dolorem", "adipisci", "numquam", "eius", "modi",
  "tempora", "incidunt", "magnam", "aliquam", "quaerat", "minima", "nostrum", "ullam",
  "corporis", "suscipit", "laboriosam", "harum", "quidem", "rerum", "facilis", "expedita",
  "distinctio", "nam", "libero", "tempore", "cum", "soluta", "nobis", "eligendi",
  "optio", "cumque", "nihil", "impedit", "quo", "minus", "maxime", "placeat",
  "facere", "possimus", "assumenda", "repellendus", "temporibus", "autem", "quibusdam", "officiis",
  "debitis", "necessitatibus", "saepe", "eveniet", "voluptates", "repudiandae", "recusandae", "itaque",
  "earum", "hic", "tenetur", "sapiente", "delectus", "reiciendis", "voluptatibus", "maiores",
  "alias", "perferendis", "doloribus", "asperiores", "repellat",
];

/** mulberry32: returns a function yielding integers in [low, high]. */
function createRandint(seed) {
  let state = seed >>> 0;
  const nextU32 = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  return (low, high) => low + (nextU32() % (high - low + 1));
}

export function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

/** Draw `count` words, never repeating the same word twice in a row. */
function pickWords(randint, count, previous = "") {
  const words = [];
  for (let i = 0; i < count; i++) {
    let word = WORDS[randint(0, WORDS.length - 1)];
    while (word === previous) {
      word = WORDS[randint(0, WORDS.length - 1)];
    }
    words.push(word);
    previous = word;
  }
  return words;
}

function sentence(randint) {
  const words = pickWords(randint, randint(6, 16));
  for (let i = 2; i < words.length - 1; i++) {
    if (randint(0, 7) === 0) words[i] += ",";
  }
  return capitalize(words.join(" ")) + ".";
}

function paragraph(randint, sentenceCount, classic) {
  const sentences = classic ? [CLASSIC_SENTENCE] : [];
  while (sentences.length < sentenceCount) {
    sentences.push(sentence(randint));
  }
  return sentences.join(" ");
}

function wordRun(randint, count, classic) {
  const words = classic ? CLASSIC_WORDS.slice(0, count) : [];
  words.push(...pickWords(randint, count - words.length, words.at(-1) ?? ""));
  return capitalize(words.join(" ")) + ".";
}

/**
 * Generate lorem ipsum as an array of text blocks (paragraphs).
 * Sentences and words come back as a single block.
 */
export function generate(count = 5, unit = "paragraphs", { seed = randomSeed(), classic = true } = {}) {
  if (!UNITS.includes(unit)) {
    throw new RangeError(`unit must be one of ${UNITS.join(", ")}`);
  }
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
    throw new RangeError(`count must be an integer between 1 and ${MAX_COUNT}`);
  }

  const randint = createRandint(seed);
  if (unit === "words") return [wordRun(randint, count, classic)];
  if (unit === "sentences") return [paragraph(randint, count, classic)];
  const blocks = [];
  for (let i = 0; i < count; i++) {
    blocks.push(paragraph(randint, randint(4, 8), classic && i === 0));
  }
  return blocks;
}

/** Join blocks as plain text (blank-line separated) or HTML <p> tags. */
export function render(blocks, format = "text") {
  if (!FORMATS.includes(format)) {
    throw new RangeError(`format must be one of ${FORMATS.join(", ")}`);
  }
  return format === "html"
    ? blocks.map((block) => `<p>${block}</p>`).join("\n")
    : blocks.join("\n\n");
}
