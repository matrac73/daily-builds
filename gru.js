// GRU inference in the browser. Mirrors namegen/gru.py and namegen/sampling.py:
// the models in ./models are trained by the Python package and only sampled here.

const BOUNDARY = 0;

const sigmoid = (x) => 1 / (1 + Math.exp(-x));

function matvec(matrix, vec) {
  return matrix.map((row) => {
    let sum = 0;
    for (let j = 0; j < row.length; j++) sum += row[j] * vec[j];
    return sum;
  });
}

function softmax(logits, temperature) {
  const scaled = logits.map((value) => value / temperature);
  const peak = Math.max(...scaled);
  const exps = scaled.map((value) => Math.exp(value - peak));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((value) => value / total);
}

function sampleIndex(weights, random) {
  const total = weights.reduce((a, b) => a + b, 0);
  let threshold = random() * total;
  for (let i = 0; i < weights.length; i++) {
    threshold -= weights[i];
    if (threshold < 0) return i;
  }
  return weights.length - 1;
}

export class NameModel {
  constructor(payload) {
    this.chars = payload.chars;
    this.hiddenSize = payload.hidden_size;
    this.params = payload.params;
    this.ids = new Map(this.chars.map((ch, i) => [ch, i + 1]));
  }

  step(token, h) {
    const p = this.params;
    const uz = matvec(p.Uz, h);
    const ur = matvec(p.Ur, h);
    const q = matvec(p.Un, h);
    return h.map((hi, i) => {
      const z = sigmoid(p.Wz[token][i] + uz[i] + p.bz[0][i]);
      const r = sigmoid(p.Wr[token][i] + ur[i] + p.br[0][i]);
      const n = Math.tanh(p.Wn[token][i] + r * q[i] + p.bn[0][i]);
      return (1 - z) * n + z * hi;
    });
  }

  logits(h) {
    return matvec(this.params.V, h).map((value, i) => value + this.params.c[0][i]);
  }

  /** Returns the first character of `text` the model has never seen, if any. */
  unknownCharacter(text) {
    return [...text.toLowerCase()].find((ch) => !this.ids.has(ch));
  }

  /** Samples one capitalised name starting with `prefix`. */
  generate({ prefix = "", temperature = 0.8, minLength = 3, maxLength = 20, random = Math.random } = {}) {
    const ids = [...prefix.toLowerCase()].map((ch) => {
      if (!this.ids.has(ch)) throw new Error(`Character "${ch}" is not in the vocabulary`);
      return this.ids.get(ch);
    });

    let h = new Array(this.hiddenSize).fill(0);
    for (const token of [BOUNDARY, ...ids]) h = this.step(token, h);

    while (ids.length < maxLength) {
      const weights = softmax(this.logits(h), temperature);
      if (ids.length < minLength) weights[BOUNDARY] = 0;
      const token = sampleIndex(weights, random);
      if (token === BOUNDARY) break;
      ids.push(token);
      h = this.step(token, h);
    }
    const name = ids.map((id) => this.chars[id - 1]).join("");
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  /** Samples up to `count` distinct names that are not in the `exclude` set. */
  generateMany(count, exclude, options) {
    const rejected = new Set(exclude);
    const names = [];
    for (let attempt = 0; attempt < count * 20 && names.length < count; attempt++) {
      const name = this.generate(options);
      const key = name.toLowerCase();
      if (!rejected.has(key)) {
        rejected.add(key);
        names.push(name);
      }
    }
    return names;
  }
}
