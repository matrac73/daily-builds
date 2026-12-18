import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FoodIndex, paginate, parseQuery, termToRegExp, tokenize } from "../src/search.js";

const food = (name, calories = 100) => ({ name, amount: 1, unit: "cup", calories });

const sample = new FoodIndex([
  food("Apple pie, two crust", 356),
  food("Apple juice", 114),
  food("Pineapple (raw)", 82),
  food("Strawberries (raw)", 49),
  food("Blueberries (raw)", 84),
  food("Cake, chocolate", 352),
  food("Coke (cola)", 136),
  food("Cream puff or éclair", 267),
]);

const names = (results) => results.map((f) => f.name);

test("tokenize lowercases, strips accents and punctuation", () => {
  assert.deepEqual(tokenize("Cream puff or Éclair, 2%"), ["cream", "puff", "or", "eclair", "2"]);
});

test("parseQuery keeps wildcards but drops wildcard-only terms", () => {
  assert.deepEqual(parseQuery("  Straw*  ?  *  "), ["straw*"]);
  assert.deepEqual(parseQuery("   "), []);
  assert.deepEqual(parseQuery("!!!"), []);
});

test("termToRegExp anchors at word start and expands wildcards", () => {
  assert.ok(termToRegExp("app").test("apple"));
  assert.ok(!termToRegExp("app").test("pineapple"));
  assert.ok(termToRegExp("*app").test("pineapple"));
  assert.ok(termToRegExp("c?ke").test("coke"));
  assert.ok(!termToRegExp("c?ke").test("cooke"));
});

test("plain terms match the start of words", () => {
  assert.deepEqual(names(sample.search("apple")), ["Apple juice", "Apple pie, two crust"]);
});

test("all terms must match", () => {
  assert.deepEqual(names(sample.search("apple pie")), ["Apple pie, two crust"]);
  assert.deepEqual(sample.search("apple chocolate"), []);
});

test("* matches any run of characters", () => {
  assert.deepEqual(names(sample.search("*berr")), ["Blueberries (raw)", "Strawberries (raw)"]);
  assert.deepEqual(names(sample.search("*apple")), ["Apple juice", "Pineapple (raw)", "Apple pie, two crust"]);
});

test("? matches exactly one character", () => {
  assert.deepEqual(names(sample.search("c?ke")), ["Coke (cola)", "Cake, chocolate"]);
});

test("search is case- and accent-insensitive", () => {
  assert.deepEqual(names(sample.search("ÉCLAIR")), ["Cream puff or éclair"]);
});

test("names starting with the first term rank first", () => {
  assert.deepEqual(names(sample.search("raw")), ["Pineapple (raw)", "Blueberries (raw)", "Strawberries (raw)"]);
  const index = new FoodIndex([food("Raw sugar"), food("Pineapple (raw)")]);
  assert.deepEqual(names(index.search("raw")), ["Raw sugar", "Pineapple (raw)"]);
});

test("empty and unmatched queries return no results", () => {
  assert.deepEqual(sample.search(""), []);
  assert.deepEqual(sample.search("*"), []);
  assert.deepEqual(sample.search("zucchini"), []);
});

test("paginate returns 25 items per page and reports more", () => {
  const items = Array.from({ length: 60 }, (_, i) => i);
  assert.deepEqual(paginate(items, 1), { items: items.slice(0, 25), hasMore: true });
  assert.equal(paginate(items, 2).items.length, 50);
  assert.deepEqual(paginate(items, 3), { items, hasMore: false });
  assert.deepEqual(paginate([], 1), { items: [], hasMore: false });
});

test("the bundled foods.json is valid and searchable", () => {
  const foods = JSON.parse(readFileSync(new URL("../data/foods.json", import.meta.url), "utf8"));
  assert.ok(foods.length > 2000);
  for (const f of foods) {
    assert.equal(typeof f.name, "string");
    assert.ok(f.amount > 0 && Number.isInteger(f.calories) && f.calories >= 0, f.name);
  }
  const results = new FoodIndex(foods).search("apple pie");
  assert.ok(results.some((f) => f.name === "Apple pie, two crust" && f.calories === 356));
});
