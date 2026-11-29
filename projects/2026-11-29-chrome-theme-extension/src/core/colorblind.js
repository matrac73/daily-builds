/**
 * Colour-vision-deficiency simulation.
 *
 * Dichromacy matrices are the severity-1.0 values from Machado, Oliveira &
 * Fernandes (2009), applied in linear RGB.
 */
import { srgbToLinear, linearToSrgb, relativeLuminance } from './color.js';

export const VISIONS = Object.freeze([
  { id: 'normal', label: 'Typical', description: 'No colour vision deficiency' },
  { id: 'protanopia', label: 'Protanopia', description: 'No red cones (about 1% of men)' },
  { id: 'deuteranopia', label: 'Deuteranopia', description: 'No green cones (about 1% of men)' },
  { id: 'tritanopia', label: 'Tritanopia', description: 'No blue cones (rare)' },
  { id: 'achromatopsia', label: 'Achromatopsia', description: 'No colour perception (very rare)' },
]);

const MATRICES = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

/** Returns the `[r, g, b]` colour as perceived with the given vision type. */
export function simulate(rgb, vision) {
  if (vision === 'achromatopsia') {
    const grey = Math.round(linearToSrgb(relativeLuminance(rgb)));
    return [grey, grey, grey];
  }
  const matrix = MATRICES[vision];
  if (!matrix) return [...rgb];
  const linear = rgb.map(srgbToLinear);
  return matrix.map((row) =>
    Math.round(linearToSrgb(row[0] * linear[0] + row[1] * linear[1] + row[2] * linear[2])),
  );
}
