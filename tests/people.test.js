import { test } from "node:test";
import assert from "node:assert/strict";
import { people } from "../src/people.js";
import { formatBirthday } from "../src/directory.js";

const FIELDS = ["id", "name", "street", "city", "state", "country", "telephone", "birthday"];

test("every person has all the fields as non-empty strings", () => {
  assert.ok(people.length > 0);
  for (const person of people) {
    for (const field of FIELDS) {
      assert.equal(typeof person[field], "string", `${person.id}.${field}`);
      assert.notEqual(person[field].trim(), "", `${person.id}.${field}`);
    }
  }
});

test("ids are unique and safe to use as URL hashes", () => {
  const ids = people.map((person) => person.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z]+(-[a-z]+)*$/);
});

test("every birthday is a valid ISO date", () => {
  for (const person of people) {
    assert.doesNotThrow(() => formatBirthday(person.birthday), person.id);
  }
});
