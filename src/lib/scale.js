/** Round a raw step up to the nearest 1, 2 or 5 times a power of ten. */
function niceStep(rawStep) {
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const multiple = [1, 2, 5, 10].find((candidate) => rawStep <= candidate * power * (1 + 1e-9));
  return multiple * power;
}

/**
 * Axis bounds and evenly spaced round ticks that enclose all values.
 *
 * @param {number[]} values
 * @param {number} targetIntervals approximate number of intervals wanted
 */
export function niceAxis(values, targetIntervals) {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  if (min === max) {
    const margin = Math.abs(min) * 0.1 || 1;
    min -= margin;
    max += margin;
  }

  const step = niceStep((max - min) / targetIntervals);
  const first = Math.floor(min / step);
  const last = Math.ceil(max / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toPrecision(12)),
  );
  return { min: ticks[0], max: ticks.at(-1), step, ticks };
}

/** Map a value from an axis onto a pixel range (which may be inverted). */
export function project(value, axis, start, end) {
  return start + ((value - axis.min) / (axis.max - axis.min)) * (end - start);
}
