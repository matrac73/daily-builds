import { boxFromPoints, starPoints } from './geometry.js';
import { BACKGROUND } from './ops.js';

/** Fill the whole canvas with the paper colour. */
export function paintBackground(ctx, width, height) {
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, width, height);
}

function traceStroke(ctx, points) {
  const [first, ...rest] = points;
  ctx.moveTo(first.x, first.y);
  if (rest.length === 0) {
    // A lone point still leaves a round dot thanks to the round line cap.
    ctx.lineTo(first.x, first.y);
    return;
  }
  // Smooth the polyline by curving through the midpoints of each segment.
  let previous = first;
  for (const point of rest) {
    ctx.quadraticCurveTo(previous.x, previous.y, (previous.x + point.x) / 2, (previous.y + point.y) / 2);
    previous = point;
  }
  ctx.lineTo(previous.x, previous.y);
}

function traceShape(ctx, op) {
  const box = boxFromPoints(op.from, op.to);
  switch (op.type) {
    case 'line':
      ctx.moveTo(op.from.x, op.from.y);
      ctx.lineTo(op.to.x, op.to.y);
      break;
    case 'rect':
      ctx.rect(box.x, box.y, box.width, box.height);
      break;
    case 'ellipse':
      ctx.ellipse(box.x + box.width / 2, box.y + box.height / 2, box.width / 2, box.height / 2, 0, 0, Math.PI * 2);
      break;
    case 'star': {
      const [first, ...rest] = starPoints(box);
      ctx.moveTo(first.x, first.y);
      for (const point of rest) ctx.lineTo(point.x, point.y);
      ctx.closePath();
      break;
    }
    default:
      throw new Error(`Cannot render op of type: ${op.type}`);
  }
}

/** Draw a single stroke or shape op onto a 2D context. */
export function drawOp(ctx, op) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = op.size;
  ctx.strokeStyle = op.color;
  ctx.fillStyle = op.color;
  ctx.beginPath();

  if (op.type === 'stroke') {
    traceStroke(ctx, op.points);
  } else {
    traceShape(ctx, op);
    if (op.fill) ctx.fill();
  }
  ctx.stroke();
}

/** Repaint the canvas from scratch with the given ops. */
export function renderAll(ctx, ops, width, height) {
  paintBackground(ctx, width, height);
  for (const op of ops) drawOp(ctx, op);
}
