import { store, shareUrl } from '../store.js';
import { warmTheme, encodeTheme } from '../core/theme.js';
import { TARGETS, manifestJson, themePackage } from '../core/manifest.js';
import { createZip } from '../core/zip.js';
import { StoreElement, h } from './store-element.js';

const EXTENSION_URL = new URL('../../night-light-extension/', import.meta.url);
const EXTENSION_FILES = [
  'manifest.json',
  'background.js',
  'content.js',
  'nightlight.js',
  'night-light-controls.js',
  'popup.html',
  'popup.js',
];

const INSTALL_STEPS = {
  chrome: [
    'Unzip the download into a folder you will keep.',
    'Open chrome://extensions (or edge://extensions) and switch on Developer mode.',
    'Click “Load unpacked” and choose the folder — the theme is applied immediately.',
    'To go back, open Settings → Appearance and reset the theme.',
  ],
  firefox: [
    'Open about:debugging#/runtime/this-firefox.',
    'Click “Load Temporary Add-on…” and pick the downloaded zip.',
    'The theme stays until Firefox restarts; submit the zip to addons.mozilla.org to sign it for permanent use.',
  ],
};

function download(filename, bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
  h('a', { href: url, download: filename }).click();
  // Give the browser a moment to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The theme as it will be exported, honouring the "bake night light" option. */
function exportedTheme({ theme, bakeNight, night }) {
  if (!bakeNight) return theme;
  const base = theme.name.trim() || 'Untitled theme';
  return { ...warmTheme(theme, night.intensity), name: `${base} (Night)` };
}

/** <export-panel> — manifest preview, downloads, sharing and install steps. */
class ExportPanel extends StoreElement {
  #target = TARGETS[0].id;
  #tabs;
  #code;
  #steps;
  #bake;
  #status;

  setup() {
    this.#tabs = h('div', { className: 'segmented', role: 'group', ariaLabel: 'Target browser' });
    for (const target of TARGETS) {
      const tab = h('button', { type: 'button' }, target.label);
      tab.dataset.target = target.id;
      tab.addEventListener('click', () => {
        this.#target = target.id;
        this.update(store.state);
      });
      this.#tabs.append(tab);
    }

    this.#bake = h('input', { type: 'checkbox', id: 'bake-night' });
    this.#bake.addEventListener('change', () => store.update({ bakeNight: this.#bake.checked }));

    const downloadTheme = h('button', { type: 'button', className: 'button primary' }, 'Download theme (.zip)');
    downloadTheme.addEventListener('click', () => {
      const { filename, files } = themePackage(exportedTheme(store.state), this.#target);
      download(filename, createZip(files));
      this.#say(`Saved ${filename}.`);
    });

    const copyManifest = h('button', { type: 'button', className: 'button' }, 'Copy manifest');
    copyManifest.addEventListener('click', () =>
      this.#copy(this.#code.textContent, 'Manifest copied.'),
    );

    const share = h('button', { type: 'button', className: 'button' }, 'Copy share link');
    share.addEventListener('click', () =>
      this.#copy(shareUrl(encodeTheme(store.state.theme)), 'Share link copied.'),
    );

    const nightExtension = h('button', { type: 'button', className: 'button' }, 'Download night-light extension');
    nightExtension.addEventListener('click', () => this.#downloadExtension());

    this.#code = h('code');
    this.#steps = h('ol');
    this.#status = h('p', { className: 'note', role: 'status' });

    this.append(
      this.#tabs,
      h(
        'label',
        { className: 'check', htmlFor: 'bake-night' },
        this.#bake,
        h('span', {}, 'Bake the night-light warmth into the exported colours'),
      ),
      h('pre', { tabIndex: 0, ariaLabel: 'manifest.json preview' }, this.#code),
      h('div', { className: 'actions' }, downloadTheme, copyManifest, share),
      this.#status,
      h('details', { open: true }, h('summary', {}, 'How to install'), this.#steps),
      h(
        'div',
        { className: 'companion' },
        h(
          'p',
          {},
          'Themes can only recolour the browser itself. To warm up web pages too, add the companion extension (Chromium browsers): it follows the same schedule and has a manual toggle.',
        ),
        nightExtension,
      ),
    );
  }

  update(state) {
    for (const tab of this.#tabs.children) {
      tab.setAttribute('aria-pressed', String(tab.dataset.target === this.#target));
    }
    this.#bake.checked = state.bakeNight;
    this.#code.textContent = manifestJson(exportedTheme(state), this.#target);
    this.#steps.replaceChildren(...INSTALL_STEPS[this.#target].map((step) => h('li', {}, step)));
  }

  #say(message) {
    this.#status.textContent = message;
  }

  async #copy(text, confirmation) {
    try {
      await navigator.clipboard.writeText(text);
      this.#say(confirmation);
    } catch {
      this.#say('Copying is blocked in this browser — select the text and copy it manually.');
    }
  }

  async #downloadExtension() {
    try {
      const files = await Promise.all(
        EXTENSION_FILES.map(async (name) => {
          const response = await fetch(new URL(name, EXTENSION_URL));
          if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
          return { name, data: new Uint8Array(await response.arrayBuffer()) };
        }),
      );
      download('themewright-night-light.zip', createZip(files));
      this.#say('Saved themewright-night-light.zip — unzip it, then “Load unpacked” in chrome://extensions.');
    } catch (error) {
      this.#say(`Could not package the extension (${error.message}).`);
    }
  }
}

customElements.define('export-panel', ExportPanel);
