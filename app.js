import { NameModel } from "./gru.js";

const DATASETS = {
  people: { model: "./models/people.json", names: "./data/people.txt", example: "ma" },
  dinosaurs: { model: "./models/dinosaurs.json", names: "./data/dinosaurs.txt", example: "tri" },
};
const COUNT = 12;

const form = document.querySelector("#generator");
const datasetInput = document.querySelector("#dataset");
const prefixInput = document.querySelector("#prefix");
const temperatureInput = document.querySelector("#temperature");
const temperatureValue = document.querySelector("#temperature-value");
const novelInput = document.querySelector("#novel");
const message = document.querySelector("#message");
const results = document.querySelector("#results");
const modelInfo = document.querySelector("#model-info");

const cache = new Map();

async function fetchOk(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
  return response;
}

function loadDataset(id) {
  if (!cache.has(id)) {
    const { model, names } = DATASETS[id];
    const loading = Promise.all([
      fetchOk(model).then((response) => response.json()),
      fetchOk(names).then((response) => response.text()),
    ]).then(([payload, text]) => ({
      model: new NameModel(payload),
      meta: payload.meta,
      known: new Set(text.split(/\r?\n/).map((line) => line.trim().toLowerCase()).filter(Boolean)),
    }));
    loading.catch(() => cache.delete(id));
    cache.set(id, loading);
  }
  return cache.get(id);
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

async function copyName(button) {
  try {
    await navigator.clipboard.writeText(button.dataset.name);
    showMessage(`Copied "${button.dataset.name}" to the clipboard.`);
  } catch {
    showMessage("Copying is not available here; select the name instead.", true);
  }
}

function renderNames(names, known) {
  results.replaceChildren(
    ...names.map((name) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "name";
      button.dataset.name = name;
      button.textContent = name;
      button.title = "Click to copy";
      button.addEventListener("click", () => copyName(button));
      item.append(button);
      if (known.has(name.toLowerCase())) {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = "real";
        tag.title = "This name is in the training data";
        item.append(tag);
      }
      return item;
    }),
  );
}

async function generate() {
  const id = datasetInput.value;
  const prefix = prefixInput.value.trim();
  showMessage("Loading model…");
  try {
    const { model, meta, known } = await loadDataset(id);
    if (id !== datasetInput.value) return;
    modelInfo.textContent =
      `GRU with ${model.hiddenSize} hidden units, trained on ${meta.names} names ` +
      `for ${meta.epoch} epochs (validation loss ${meta.validation_loss.toFixed(2)}).`;

    const unknown = model.unknownCharacter(prefix);
    if (unknown !== undefined) {
      results.replaceChildren();
      showMessage(`The model does not know the character "${unknown}". Use plain letters a–z.`, true);
      return;
    }
    const names = model.generateMany(COUNT, novelInput.checked ? known : [], {
      prefix,
      temperature: Number(temperatureInput.value),
    });
    renderNames(names, known);
    showMessage(
      names.length < COUNT
        ? `Only ${names.length} distinct name(s) found — raise the creativity for more variety.`
        : "Click a name to copy it.",
    );
  } catch (error) {
    results.replaceChildren();
    showMessage(error.message, true);
  }
}

function updateTemperatureLabel() {
  temperatureValue.textContent = Number(temperatureInput.value).toFixed(1);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  generate();
});
temperatureInput.addEventListener("input", updateTemperatureLabel);
datasetInput.addEventListener("change", () => {
  prefixInput.value = DATASETS[datasetInput.value].example;
  generate();
});

updateTemperatureLabel();
prefixInput.value = DATASETS[datasetInput.value].example;
generate();
