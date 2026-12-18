// Converts the USDA MyPyramid Food_Display_Table (saved as CSV) into the
// compact JSON file loaded by the app at startup.
//
// Usage: node scripts/build-data.mjs [input.csv] [output.json]
import { readFileSync, writeFileSync } from "node:fs";
import { parseCSV } from "../src/csv.js";
import { toFood } from "../src/foods.js";

const [input = "data/Food_Display_Table.csv", output = "data/foods.json"] = process.argv.slice(2);

const foods = parseCSV(readFileSync(input, "utf8"))
  .map(toFood)
  .sort((a, b) => a.name.localeCompare(b.name) || a.calories - b.calories);

// One food per line: small diffs when the data changes, still compact.
writeFileSync(output, `[\n${foods.map((food) => JSON.stringify(food)).join(",\n")}\n]\n`);
console.log(`Wrote ${foods.length} foods to ${output}`);
