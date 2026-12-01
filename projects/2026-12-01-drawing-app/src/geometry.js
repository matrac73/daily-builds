/** Pure geometry helpers. Points are `{ x, y }` in canvas pixel space. */

const round = (value) => Math.round(value * 10) / 10;

/**
 * Convert viewport coordinates to canvas pixel coordinates, accounting for
 * the canvas being scaled by CSS. The result is clamped to the canvas.
 */
export function toCanvasPoint(clientX, clientY, bounds, width, height) {
  const x = ((clientX - bounds.left) / bounds.width) * width;
  const y = ((clientY - bounds.top) / bounds.height) * height;
  return {
    x: round(Math.min(Math.max(x, 0), width)),
    y: round(Math.min(Math.max(y, 0), height)),
  };
}

/** Bounding box of two opposite corners, whatever the drag direction. */
export function boxFromPoints(a, b) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

/**
 * Vertices of a star inscribed in `box`, alternating outer and inner points,
 * starting from the top spike and going clockwise.
 */
export function starPoints(box, spikes = 5, innerRatio = 0.4) {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const rx = box.width / 2;
  const ry = box.height / 2;
  const step = Math.PI / spikes;

  return Array.from({ length: spikes * 2 }, (_, i) => {
    const ratio = i % 2 === 0 ? 1 : innerRatio;
    const angle = i * step - Math.PI / 2;
    return {
      x: round(cx + Math.cos(angle) * rx * ratio),
      y: round(cy + Math.sin(angle) * ry * ratio),
    };
  });
}
