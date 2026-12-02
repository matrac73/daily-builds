import { MAX_COUNT, generate, randomSeed, render } from "./lorem.js";

const MAX_SEED = 0xffffffff;

const form = document.querySelector("#controls");
const countInput = document.querySelector("#count");
const unitSelect = document.querySelector("#unit");
const seedInput = document.querySelector("#seed");
const classicBox = document.querySelector("#classic");
const htmlBox = document.querySelector("#html");
const copyButton = document.querySelector("#copy");
const errorLine = document.querySelector("#error");
const statusLine = document.querySelector("#status");
const output = document.querySelector("#output");
const commandLine = document.querySelector("#command");

let blocks = [];

/** Parse a whole number within [min, max]; returns null when invalid. */
function parseInteger(raw, min, max) {
  if (!/^\d+$/.test(raw.trim())) return null;
  const value = Number(raw);
  return value >= min && value <= max ? value : null;
}

function showError(message) {
  errorLine.textContent = message;
  errorLine.hidden = !message;
}

function update() {
  const count = parseInteger(countInput.value, 1, MAX_COUNT);
  if (count === null) {
    showError(`Enter a whole number between 1 and ${MAX_COUNT}.`);
    countInput.focus();
    return;
  }
  const seedGiven = seedInput.value.trim() !== "";
  const seed = seedGiven ? parseInteger(seedInput.value, 0, MAX_SEED) : randomSeed();
  if (seed === null) {
    showError(`The seed must be a whole number between 0 and ${MAX_SEED}.`);
    seedInput.focus();
    return;
  }
  showError("");

  const unit = unitSelect.value;
  const classic = classicBox.checked;
  blocks = generate(count, unit, { seed, classic });

  output.replaceChildren(
    ...blocks.map((block) => {
      const p = document.createElement("p");
      p.textContent = block;
      return p;
    }),
  );

  const text = render(blocks);
  const words = text.split(/\s+/).length;
  statusLine.textContent =
    `${blocks.length} paragraph${blocks.length > 1 ? "s" : ""} · ${words} words · ` +
    `${text.length} characters · seed ${seed}`;
  commandLine.textContent =
    `python -m lorem_ipsum ${count} --unit ${unit} --seed ${seed}` +
    (classic ? "" : " --no-classic");
}

async function writeClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback for non-secure contexts (e.g. plain http on a LAN).
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("copy command rejected");
}

async function copyOutput() {
  const label = copyButton.textContent;
  try {
    await writeClipboard(render(blocks, htmlBox.checked ? "html" : "text"));
    copyButton.textContent = "Copied!";
  } catch {
    copyButton.textContent = "Copy failed";
  }
  copyButton.disabled = true;
  setTimeout(() => {
    copyButton.textContent = label;
    copyButton.disabled = false;
  }, 1500);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});
copyButton.addEventListener("click", copyOutput);

update();
