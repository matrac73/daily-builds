/** Minimal ZIP writer (stored, no compression) — enough to package small text files. */

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const UTF8_FLAG = 0x0800;
const VERSION = 20;

function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

/** Writes little-endian fields given as `[byteSize, value]` pairs, then raw tails. */
function record(fields, ...tails) {
  const fixed = fields.reduce((sum, [size]) => sum + size, 0);
  const out = new Uint8Array(fixed + tails.reduce((sum, tail) => sum + tail.length, 0));
  const view = new DataView(out.buffer);
  let offset = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
    offset += size;
  }
  for (const tail of tails) {
    out.set(tail, offset);
    offset += tail.length;
  }
  return out;
}

/**
 * Builds a ZIP archive.
 * @param {{name: string, data: string | Uint8Array}[]} files
 * @param {Date} [date] modification time stamped on every entry
 * @returns {Uint8Array}
 */
export function createZip(files, date = new Date()) {
  const encoder = new TextEncoder();
  const { time, day } = dosDateTime(date);
  const locals = [];
  const directory = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = typeof file.data === 'string' ? encoder.encode(file.data) : file.data;
    const shared = [
      [2, VERSION],
      [2, UTF8_FLAG],
      [2, 0], // method: stored
      [2, time],
      [2, day],
      [4, crc32(data)],
      [4, data.length],
      [4, data.length],
      [2, name.length],
      [2, 0], // extra field length
    ];
    const local = record([[4, 0x04034b50], ...shared], name, data);
    directory.push(
      record(
        [[4, 0x02014b50], [2, VERSION], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]],
        name,
      ),
    );
    locals.push(local);
    offset += local.length;
  }

  const directorySize = directory.reduce((sum, entry) => sum + entry.length, 0);
  const end = record([
    [4, 0x06054b50],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, directorySize],
    [4, offset],
    [2, 0],
  ]);

  const archive = new Uint8Array(offset + directorySize + end.length);
  let cursor = 0;
  for (const part of [...locals, ...directory, end]) {
    archive.set(part, cursor);
    cursor += part.length;
  }
  return archive;
}
