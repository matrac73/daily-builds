import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ageOn,
  filterPeople,
  findPerson,
  formatAddress,
  formatBirthday,
  hueFor,
  initials,
  nextIndex,
  telHref,
} from "../src/directory.js";

const sample = [
  { id: "a", name: "Benoît Lefèvre", city: "Lyon", country: "France" },
  { id: "b", name: "Emi Takahashi", city: "Tokyo", country: "Japan" },
  { id: "c", name: "Freya Lindqvist", city: "Uppsala", country: "Sweden" },
];

test("findPerson returns the matching person or null", () => {
  assert.equal(findPerson(sample, "b"), sample[1]);
  assert.equal(findPerson(sample, "missing"), null);
  assert.equal(findPerson(sample, ""), null);
});

test("filterPeople returns everyone for a blank query", () => {
  assert.equal(filterPeople(sample, ""), sample);
  assert.equal(filterPeople(sample, "   "), sample);
});

test("filterPeople matches name, city and country case-insensitively", () => {
  assert.deepEqual(filterPeople(sample, "EMI"), [sample[1]]);
  assert.deepEqual(filterPeople(sample, "uppsala"), [sample[2]]);
  assert.deepEqual(filterPeople(sample, " france "), [sample[0]]);
  assert.deepEqual(filterPeople(sample, "zzz"), []);
});

test("filterPeople ignores diacritics on both sides", () => {
  assert.deepEqual(filterPeople(sample, "benoit lefevre"), [sample[0]]);
  assert.deepEqual(filterPeople(sample, "Tökyo"), [sample[1]]);
});

test("formatAddress builds street / city, state / country lines", () => {
  assert.deepEqual(
    formatAddress({
      street: "1 Main St",
      city: "Boulder",
      state: "Colorado",
      country: "United States",
    }),
    ["1 Main St", "Boulder, Colorado", "United States"],
  );
});

test("formatAddress skips missing parts", () => {
  assert.deepEqual(
    formatAddress({ street: "1 Main St", city: "Monaco", state: "", country: "Monaco" }),
    ["1 Main St", "Monaco", "Monaco"],
  );
});

test("formatBirthday renders a long date regardless of timezone", () => {
  assert.equal(formatBirthday("1988-03-14"), "March 14, 1988");
  assert.equal(formatBirthday("2000-01-01"), "January 1, 2000");
  assert.equal(formatBirthday("1988-03-14", "fr-FR"), "14 mars 1988");
});

test("formatBirthday rejects malformed or impossible dates", () => {
  assert.throws(() => formatBirthday("14/03/1988"), RangeError);
  assert.throws(() => formatBirthday("2001-02-29"), RangeError);
  assert.throws(() => formatBirthday("1988-13-01"), RangeError);
});

test("ageOn counts whole years around the birthday", () => {
  assert.equal(ageOn("1988-03-14", new Date(2026, 2, 13)), 37);
  assert.equal(ageOn("1988-03-14", new Date(2026, 2, 14)), 38);
  assert.equal(ageOn("1988-03-14", new Date(2026, 11, 6)), 38);
});

test("ageOn handles leap-day birthdays", () => {
  assert.equal(ageOn("2000-02-29", new Date(2026, 1, 28)), 25);
  assert.equal(ageOn("2000-02-29", new Date(2026, 2, 1)), 26);
});

test("initials uses the first and last words", () => {
  assert.equal(initials("Amelia Hartwell"), "AH");
  assert.equal(initials("  hannah  o'connell "), "HO");
  assert.equal(initials("Ana Maria da Silva"), "AS");
  assert.equal(initials("Cher"), "C");
  assert.equal(initials(""), "");
});

test("hueFor is deterministic and within the colour wheel", () => {
  assert.equal(hueFor("Emi Takahashi"), hueFor("Emi Takahashi"));
  for (const { name } of sample) {
    const hue = hueFor(name);
    assert.ok(Number.isInteger(hue) && hue >= 0 && hue < 360, `${name} -> ${hue}`);
  }
});

test("telHref keeps only digits and the leading plus", () => {
  assert.equal(telHref("+1 (303) 555-0142"), "tel:+13035550142");
  assert.equal(telHref("055 555 0188"), "tel:0555550188");
});

test("nextIndex moves within bounds", () => {
  assert.equal(nextIndex(0, "ArrowDown", 3), 1);
  assert.equal(nextIndex(2, "ArrowDown", 3), 2);
  assert.equal(nextIndex(1, "ArrowUp", 3), 0);
  assert.equal(nextIndex(0, "ArrowUp", 3), 0);
  assert.equal(nextIndex(1, "Home", 3), 0);
  assert.equal(nextIndex(1, "End", 3), 2);
});

test("nextIndex ignores other keys and empty lists", () => {
  assert.equal(nextIndex(1, "Enter", 3), 1);
  assert.equal(nextIndex(-1, "ArrowDown", 0), -1);
});
