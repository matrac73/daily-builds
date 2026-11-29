import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROLES,
  PAIRS,
  PRESETS,
  DEFAULT_THEME,
  NAME_MAX_LENGTH,
  normalizeTheme,
  simulateTheme,
  warmTheme,
  worstContrast,
  contrastLevel,
  contrastReport,
  fixContrast,
  encodeTheme,
  decodeTheme,
} from '../src/core/theme.js';
import { parseHex } from '../src/core/color.js';

const withColors = (overrides) => ({
  name: 'Test',
  colors: { ...DEFAULT_THEME.colors, ...overrides },
});

test('every preset defines a valid colour for every role', () => {
  for (const preset of PRESETS) {
    assert.deepEqual(Object.keys(preset.colors), ROLES.map((role) => role.id));
    assert.deepEqual(normalizeTheme(preset), { name: preset.name, colors: { ...preset.colors } });
  }
});

test('every preset is readable (AA) for every vision type', () => {
  for (const preset of PRESETS) {
    for (const { label, worst } of contrastReport(preset)) {
      assert.ok(worst >= 4.5, `${preset.name} / ${label}: ${worst.toFixed(2)}`);
    }
  }
});

test('normalizeTheme falls back to defaults for junk input', () => {
  assert.deepEqual(normalizeTheme(null), { name: DEFAULT_THEME.name, colors: { ...DEFAULT_THEME.colors } });
  const theme = normalizeTheme({ name: 'x'.repeat(100), colors: { frame: 'ABC', toolbar: 'javascript:1' } });
  assert.equal(theme.name.length, NAME_MAX_LENGTH);
  assert.equal(theme.colors.frame, '#aabbcc');
  assert.equal(theme.colors.toolbar, DEFAULT_THEME.colors.toolbar);
});

test('contrastLevel maps ratios to WCAG levels', () => {
  assert.equal(contrastLevel(7), 'AAA');
  assert.equal(contrastLevel(4.5), 'AA');
  assert.equal(contrastLevel(3.2), 'Large text');
  assert.equal(contrastLevel(2.99), 'Fail');
});

test('contrastReport covers every pair and every vision type', () => {
  const report = contrastReport(DEFAULT_THEME);
  assert.equal(report.length, PAIRS.length);
  for (const row of report) {
    assert.equal(Object.keys(row.ratios).length, 5);
    assert.equal(row.worst, Math.min(...Object.values(row.ratios)));
  }
});

test('a red/green pair is flagged as weaker for colour-blind viewers', () => {
  const theme = withColors({ ntpBackground: '#007a00', ntpText: '#ff0000' });
  const row = contrastReport(theme).find((r) => r.id === 'ntp');
  assert.ok(row.worst < row.ratios.normal);
});

test('fixContrast repairs failing pairs for every vision type', () => {
  const broken = withColors({
    frame: '#202020',
    frameText: '#303030',
    ntpBackground: '#ffffff',
    ntpText: '#eeeeee',
    accent: '#ffe08a',
  });
  const fixed = fixContrast(broken);
  for (const { label, worst } of contrastReport(fixed)) {
    assert.ok(worst >= 4.5, `${label}: ${worst.toFixed(2)}`);
  }
  assert.equal(fixed.colors.frame, broken.colors.frame, 'backgrounds are never changed');
});

test('fixContrast leaves a passing theme untouched and does not mutate its input', () => {
  assert.deepEqual(fixContrast(DEFAULT_THEME).colors, DEFAULT_THEME.colors);
  const broken = withColors({ ntpText: DEFAULT_THEME.colors.ntpBackground });
  const snapshot = structuredClone(broken);
  fixContrast(broken);
  assert.deepEqual(broken, snapshot);
});

test('fixContrast does its best when the target is unreachable', () => {
  const theme = withColors({ ntpBackground: '#777777', ntpText: '#787878' });
  const fixed = fixContrast(theme, 21);
  assert.ok(
    worstContrast(fixed.colors.ntpText, '#777777') > worstContrast('#787878', '#777777'),
  );
});

test('simulateTheme is the identity for typical vision', () => {
  assert.deepEqual(simulateTheme(DEFAULT_THEME, 'normal').colors, DEFAULT_THEME.colors);
  assert.notDeepEqual(simulateTheme(DEFAULT_THEME, 'tritanopia').colors, DEFAULT_THEME.colors);
});

test('warmTheme removes blue, keeps red', () => {
  const warm = warmTheme(withColors({ ntpBackground: '#ffffff' }), 1);
  assert.deepEqual(parseHex(warm.colors.ntpBackground), [255, 179, 77]);
  assert.equal(warm.name, 'Test');
});

test('themes survive an encode/decode round trip', () => {
  const theme = { name: 'Été & nuit / 100%', colors: { ...PRESETS[2].colors } };
  const encoded = encodeTheme(theme);
  assert.match(encoded, /^[0-9a-f]{54}\.[\w%.~!*'()-]*$/);
  assert.deepEqual(decodeTheme(encoded), theme);
});

test('decodeTheme rejects malformed input', () => {
  for (const bad of ['', 'abc', 'zz'.repeat(27) + '.x', 'ab'.repeat(27), 'ab'.repeat(27) + '.%E0%A4%A', undefined]) {
    assert.equal(decodeTheme(bad), null);
  }
});
