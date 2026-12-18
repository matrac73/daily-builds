import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCSV } from "../src/csv.js";

test("parses rows into objects keyed by the header", () => {
  assert.deepEqual(parseCSV("a,b\n1,2\n3,4\n"), [
    { a: "1", b: "2" },
    { a: "3", b: "4" },
  ]);
});

test("handles quoted fields with commas, quotes and newlines", () => {
  const csv = 'name,note\r\n"Ice cream, regular","say ""hi"""\r\n"two\nlines",x\r\n';
  assert.deepEqual(parseCSV(csv), [
    { name: "Ice cream, regular", note: 'say "hi"' },
    { name: "two\nlines", note: "x" },
  ]);
});

test("accepts a missing trailing newline and blank lines", () => {
  assert.deepEqual(parseCSV("a,b\n\n1,2"), [{ a: "1", b: "2" }]);
});

test("fills missing trailing cells with empty strings", () => {
  assert.deepEqual(parseCSV("a,b,c\n1"), [{ a: "1", b: "", c: "" }]);
});

test("returns an empty list for empty input", () => {
  assert.deepEqual(parseCSV(""), []);
});

test("rejects an unterminated quoted field", () => {
  assert.throws(() => parseCSV('a\n"oops'), /Unterminated/);
});
