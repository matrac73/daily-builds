export const FORMATS = {
  png: { mime: 'image/png', extension: 'png' },
  jpg: { mime: 'image/jpeg', extension: 'jpg', quality: 0.92 },
};

const pad = (value) => String(value).padStart(2, '0');

/** e.g. `drawing-20261201-093005.png` (local time). */
export function exportFilename(format, date = new Date()) {
  const { extension } = FORMATS[format];
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `drawing-${day}-${time}.${extension}`;
}

/** Encode a canvas as an image Blob in the given format. */
export function canvasToBlob(canvas, format) {
  const { mime, quality } = FORMATS[format];
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The canvas could not be encoded'))),
      mime,
      quality,
    );
  });
}
