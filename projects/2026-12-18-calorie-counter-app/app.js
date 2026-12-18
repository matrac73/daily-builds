import { formatPortion } from "./src/foods.js";
import { FoodIndex, paginate, parseQuery } from "./src/search.js";

const PAGE_SIZE = 25;

const $ = (id) => document.getElementById(id);
const form = $("search-form");
const input = $("query");
const clearButton = $("clear");
const message = $("message");
const results = $("results");
const count = $("count");
const body = $("results-body");
const moreButton = $("more");

/** @type {FoodIndex} */
let index;
let matches = [];
let pages = 1;

function showMessage(text, kind = "info") {
  message.textContent = text;
  message.dataset.kind = kind;
}

function renderRow(food) {
  const row = document.createElement("tr");
  for (const [text, className] of [
    [food.name, ""],
    [formatPortion(food), ""],
    [food.calories.toLocaleString("en-US"), "num"],
  ]) {
    const cell = document.createElement("td");
    cell.textContent = text;
    if (className) cell.className = className;
    row.append(cell);
  }
  return row;
}

function renderResults() {
  const { items, hasMore } = paginate(matches, pages, PAGE_SIZE);
  body.replaceChildren(...items.map(renderRow));
  count.textContent = `${matches.length.toLocaleString("en-US")} ${matches.length === 1 ? "match" : "matches"}`;
  moreButton.hidden = !hasMore;
  moreButton.querySelector("span").textContent = `Show ${Math.min(PAGE_SIZE, matches.length - items.length)} more`;
  results.hidden = false;
}

function clearResults() {
  matches = [];
  pages = 1;
  body.replaceChildren();
  results.hidden = true;
}

function search() {
  const query = input.value;
  const terms = parseQuery(query);
  clearResults();
  if (terms.length === 0) {
    showMessage("Please enter a food to search for.", "warning");
    input.focus();
    return;
  }
  matches = index.search(query);
  if (matches.length === 0) {
    const hint = terms[0].startsWith("*") ? "fewer words" : `fewer words, or a wildcard such as “*${terms[0]}”`;
    showMessage(`No foods match “${query.trim()}”. Try ${hint}.`, "warning");
    return;
  }
  showMessage("");
  renderResults();
  results.querySelector(".results__scroll").scrollTop = 0;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  search();
});

clearButton.addEventListener("click", () => {
  input.value = "";
  clearResults();
  showMessage("");
  input.focus();
});

moreButton.addEventListener("click", () => {
  pages += 1;
  renderResults();
});

async function init() {
  try {
    const response = await fetch("./data/foods.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const foods = await response.json();
    index = new FoodIndex(foods);
    $("food-total").textContent = foods.length.toLocaleString("en-US");
    for (const control of form.querySelectorAll("input, button")) control.disabled = false;
    showMessage("");
    input.focus();
  } catch (error) {
    showMessage(`Could not load the food data (${error.message}). Serve this folder over HTTP rather than opening the file directly.`, "error");
  }
}

init();
