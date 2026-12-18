import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAmount, formatPortion, toFood } from "../src/foods.js";

const row = {
  Food_Code: "12350000",
  Display_Name: "Sour cream dip",
  Portion_Amount: ".25000",
  Portion_Display_Name: "cup ",
  Calories: "133.65000",
};

test("toFood keeps name, portion and rounded calories", () => {
  assert.deepEqual(toFood(row), { name: "Sour cream dip", amount: 0.25, unit: "cup", calories: 134 });
});

test("toFood rejects rows without a name or with invalid numbers", () => {
  assert.throws(() => toFood({ ...row, Display_Name: " " }), /Invalid food row/);
  assert.throws(() => toFood({ ...row, Calories: "n/a" }), /Invalid food row/);
});

test("formatAmount renders common fractions", () => {
  assert.equal(formatAmount(1), "1");
  assert.equal(formatAmount(0.25), "1/4");
  assert.equal(formatAmount(0.33333), "1/3");
  assert.equal(formatAmount(0.5), "1/2");
  assert.equal(formatAmount(1.5), "1 1/2");
  assert.equal(formatAmount(2.66667), "2 2/3");
  assert.equal(formatAmount(0.125), "0.13");
});

test("formatPortion joins amount and unit", () => {
  assert.equal(formatPortion({ amount: 0.5, unit: "cup, cooked" }), "1/2 cup, cooked");
  assert.equal(formatPortion({ amount: 4, unit: "" }), "4");
});
