import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, createZip } from '../src/core/zip.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Independent reader: walks the central directory like an unzip tool would. */
function readZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50, 'end-of-central-directory signature');
  const count = view.getUint16(end + 10, true);
  const directorySize = view.getUint32(end + 12, true);
  let cursor = view.getUint32(end + 16, true);
  assert.equal(cursor + directorySize, end, 'central directory sits right before the end record');

  const entries = [];
  for (let i = 0; i < count; i++) {
    assert.equal(view.getUint32(cursor, true), 0x02014b50, 'central header signature');
    const crc = view.getUint32(cursor + 16, true);
    const size = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));

    assert.equal(view.getUint32(localOffset, true), 0x04034b50, 'local header signature');
    assert.equal(view.getUint16(localOffset + 8, true), 0, 'stored, not compressed');
    const dataStart = localOffset + 30 + view.getUint16(localOffset + 26, true);
    const data = bytes.subarray(dataStart, dataStart + size);
    assert.equal(crc32(data), crc, `crc of ${name}`);

    entries.push({ name, text: decoder.decode(data), date: view.getUint16(cursor + 14, true) });
    cursor += 46 + nameLength;
  }
  return entries;
}

test('crc32 matches the standard check value', () => {
  assert.equal(crc32(encoder.encode('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array()), 0);
});

test('createZip writes entries that read back intact', () => {
  const files = [
    { name: 'manifest.json', data: '{"name":"Thème ☾"}\n' },
    { name: 'images/raw.bin', data: new Uint8Array([0, 1, 2, 255]) },
  ];
  const entries = readZip(createZip(files, new Date(2026, 10, 29, 21, 30, 10)));
  assert.deepEqual(entries.map((e) => e.name), ['manifest.json', 'images/raw.bin']);
  assert.equal(entries[0].text, '{"name":"Thème ☾"}\n');
  // DOS date: (2026 - 1980) << 9 | 11 << 5 | 29
  assert.equal(entries[0].date, (46 << 9) | (11 << 5) | 29);
});

test('createZip handles non-ASCII names and an empty archive', () => {
  const [entry] = readZip(createZip([{ name: 'thème.txt', data: '' }]));
  assert.equal(entry.name, 'thème.txt');
  assert.equal(entry.text, '');
  const empty = createZip([]);
  assert.equal(empty.length, 22);
  assert.deepEqual(readZip(empty), []);
});
