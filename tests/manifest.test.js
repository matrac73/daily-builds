import test from 'node:test';
import assert from 'node:assert/strict';
import {
  slugify,
  chromeManifest,
  firefoxManifest,
  buildManifest,
  manifestJson,
  themePackage,
} from '../src/core/manifest.js';
import { PRESETS } from '../src/core/theme.js';

const theme = PRESETS[0];

test('slugify produces safe identifiers', () => {
  assert.equal(slugify('Midnight Ink'), 'midnight-ink');
  assert.equal(slugify('  Été à la plage!  '), 'ete-a-la-plage');
  assert.equal(slugify('日本語'), 'theme');
});

test('chromeManifest is a Manifest V3 theme with RGB triplets', () => {
  const manifest = chromeManifest(theme);
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'Midnight Ink');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  const { colors } = manifest.theme;
  assert.deepEqual(colors.frame, [20, 22, 31]);
  assert.deepEqual(colors.ntp_link, [122, 162, 247]);
  for (const [key, value] of Object.entries(colors)) {
    assert.ok(
      Array.isArray(value) && value.length === 3 && value.every((c) => Number.isInteger(c) && c >= 0 && c <= 255),
      key,
    );
  }
});

test('chromeManifest maps each role onto the matching browser surfaces', () => {
  const { colors } = chromeManifest(theme).theme;
  assert.deepEqual(colors.tab_text, colors.toolbar_text);
  assert.deepEqual(colors.tab_background_text, [169, 177, 198]);
  assert.deepEqual(colors.omnibox_background, [20, 22, 31]);
  assert.deepEqual(colors.ntp_background, [26, 28, 40]);
});

test('firefoxManifest is a static theme with CSS colours and a gecko id', () => {
  const manifest = firefoxManifest(theme);
  assert.equal(manifest.manifest_version, 2);
  assert.equal(manifest.browser_specific_settings.gecko.id, 'midnight-ink@themewright');
  assert.equal(manifest.theme.colors.frame, '#14161f');
  assert.equal(manifest.theme.colors.tab_line, '#7aa2f7');
  for (const value of Object.values(manifest.theme.colors)) assert.match(value, /^#[0-9a-f]{6}$/);
});

test('a blank name falls back to a placeholder', () => {
  const blank = { ...theme, name: '   ' };
  assert.equal(chromeManifest(blank).name, 'Untitled theme');
  assert.equal(themePackage(blank, 'chrome').filename, 'untitled-theme-chrome-theme.zip');
});

test('buildManifest picks the right flavour', () => {
  assert.deepEqual(buildManifest(theme, 'firefox'), firefoxManifest(theme));
  assert.deepEqual(buildManifest(theme, 'chrome'), chromeManifest(theme));
});

test('manifestJson stays valid JSON and keeps RGB triplets on one line', () => {
  const json = manifestJson(theme, 'chrome');
  assert.deepEqual(JSON.parse(json), chromeManifest(theme));
  assert.ok(json.includes('"frame": [20, 22, 31],'));
  assert.ok(json.endsWith('}\n'));
});

test('themePackage bundles a parseable manifest.json', () => {
  const pkg = themePackage(theme, 'firefox');
  assert.equal(pkg.filename, 'midnight-ink-firefox-theme.zip');
  assert.equal(pkg.files.length, 1);
  assert.equal(pkg.files[0].name, 'manifest.json');
  assert.equal(pkg.files[0].data, manifestJson(theme, 'firefox'));
  assert.deepEqual(JSON.parse(pkg.files[0].data), firefoxManifest(theme));
});
