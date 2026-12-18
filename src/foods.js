/**
 * @typedef {object} Food
 * @property {string} name     Display name, e.g. "Ice cream, regular"
 * @property {number} amount   Portion amount, e.g. 0.5
 * @property {string} unit     Portion unit, e.g. "cup"
 * @property {number} calories Calories for that portion (rounded)
 */

/**
 * Turns one row of the MyPyramid Food_Display_Table into a compact Food record.
 * @param {Record<string, string>} row
 * @returns {Food}
 */
export function toFood(row) {
  const amount = Number(row.Portion_Amount);
  const calories = Number(row.Calories);
  const name = row.Display_Name.trim();
  if (!name || !Number.isFinite(amount) || !Number.isFinite(calories)) {
    throw new Error(`Invalid food row: ${JSON.stringify(row)}`);
  }
  return {
    name,
    amount,
    unit: row.Portion_Display_Name.trim(),
    calories: Math.round(calories),
  };
}

const FRACTIONS = [
  [1 / 4, "1/4"],
  [1 / 3, "1/3"],
  [1 / 2, "1/2"],
  [2 / 3, "2/3"],
  [3 / 4, "3/4"],
];

/**
 * Formats a portion amount the way a recipe would: 0.25 -> "1/4", 1.5 -> "1 1/2".
 * @param {number} amount
 * @returns {string}
 */
export function formatAmount(amount) {
  const whole = Math.floor(amount);
  const rest = amount - whole;
  if (rest < 0.01) return String(whole);
  const fraction = FRACTIONS.find(([value]) => Math.abs(value - rest) < 0.01);
  if (!fraction) return String(Math.round(amount * 100) / 100);
  return whole > 0 ? `${whole} ${fraction[1]}` : fraction[1];
}

/**
 * @param {Food} food
 * @returns {string} e.g. "1/2 cup"
 */
export function formatPortion(food) {
  return `${formatAmount(food.amount)} ${food.unit}`.trim();
}
