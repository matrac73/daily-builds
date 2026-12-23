import { parseDataset } from '../lib/dataset.js';
import { attachTemplate, emit, html } from '../lib/dom.js';

const SAMPLES = [
  { file: 'study-hours.csv', name: 'Study hours and exam score' },
  { file: 'coffee-typing.csv', name: 'Coffee and typing speed' },
  { file: 'temperature-car-price.csv', name: 'Temperature and car price' },
];
const SAMPLES_URL = new URL('../../samples/', import.meta.url);

const styles = `
  h3 { margin: 1.1rem 0 0.3rem; font-size: 0.875rem; font-weight: 550; }
  #samples { display: grid; justify-items: start; }
  #samples button {
    min-height: 2rem;
    padding: 0.2rem 0;
    border: 0;
    background: none;
    color: var(--link);
    text-align: left;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  #samples button:hover { background: none; text-decoration-thickness: 2px; }
  #upload { margin-top: 0.75rem; }
`;

const markup = `
  <h2>Load a data set</h2>
  <p class="muted">CSV or text with two columns, x then y. A header row names the variables. Loading replaces the current pairs.</p>
  <button type="button" id="upload">Choose a file</button>
  <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" aria-label="Data file" hidden>
  <h3>Or try an example (made-up data)</h3>
  <div id="samples"></div>`;

/**
 * Reads observations from a local file or a bundled example.
 * Emits `dataset-load` with the parsed data set and its name, or `dataset-error` with a message.
 */
class DataLoader extends HTMLElement {
  #root = attachTemplate(this, styles, markup);

  constructor() {
    super();
    const fileInput = this.#root.querySelector('input');
    this.#root.getElementById('upload').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const [file] = fileInput.files;
      if (!file) return;
      await this.#load(file.name, () => file.text());
      fileInput.value = ''; // lets the same file be chosen again after an edit
    });

    for (const { file, name } of SAMPLES) {
      const button = html('button', { type: 'button' }, name);
      button.addEventListener('click', () => this.#load(name, () => fetchText(new URL(file, SAMPLES_URL))));
      this.#root.getElementById('samples').append(button);
    }
  }

  async #load(name, read) {
    let text;
    try {
      text = await read();
    } catch {
      emit(this, 'dataset-error', { message: `Could not read ${name}.` });
      return;
    }
    const dataset = parseDataset(text);
    if (dataset.points.length === 0) {
      emit(this, 'dataset-error', {
        message: `${name} has no readable pairs. Each line needs two numbers, such as 12.5,30.`,
      });
      return;
    }
    emit(this, 'dataset-load', { name, ...dataset });
  }
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

customElements.define('data-loader', DataLoader);
