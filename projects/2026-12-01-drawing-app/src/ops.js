/**
 * A drawing is an ordered list of operations ("ops"):
 *
 *   { type: 'stroke', color, size, points: [{x, y}, ...] }
 *   { type: 'line' | 'rect' | 'ellipse' | 'star', color, size, fill, from, to }
 *   { type: 'clear' }
 */

export const BACKGROUND = '#ffffff';

export const SHAPE_TOOLS = ['line', 'rect', 'ellipse', 'star'];
export const TOOLS = ['brush', 'eraser', ...SHAPE_TOOLS];

export const MIN_SIZE = 1;
export const MAX_SIZE = 80;

export function clampSize(size) {
  const value = Number(size);
  if (!Number.isFinite(value)) return MIN_SIZE;
  return Math.min(Math.max(Math.round(value), MIN_SIZE), MAX_SIZE);
}

/** Create the op for a gesture starting at `point` with the given tool. */
export function startOp(tool, { color, size, fill = false }, point) {
  const width = clampSize(size);
  switch (tool) {
    case 'brush':
      return { type: 'stroke', color, size: width, points: [point] };
    case 'eraser':
      return { type: 'stroke', color: BACKGROUND, size: width, points: [point] };
    case 'line':
      return { type: 'line', color, size: width, fill: false, from: point, to: point };
    case 'rect':
    case 'ellipse':
    case 'star':
      return { type: tool, color, size: width, fill, from: point, to: point };
    default:
      throw new Error(`Unknown tool: ${tool}`);
  }
}

/**
 * Extend an in-progress op to `point`. Mutates and returns the op: a stroke
 * gains a point (consecutive duplicates are skipped), a shape moves its end.
 */
export function extendOp(op, point) {
  if (op.type === 'stroke') {
    const last = op.points.at(-1);
    if (last.x !== point.x || last.y !== point.y) op.points.push(point);
  } else {
    op.to = point;
  }
  return op;
}

/** A shape with no extent (a click without a drag) draws nothing. */
export function isDrawable(op) {
  if (op.type === 'stroke') return op.points.length > 0;
  if (op.type === 'clear') return true;
  return op.from.x !== op.to.x || op.from.y !== op.to.y;
}
