import { simulateTheme } from '../core/theme.js';
import { StoreElement } from './store-element.js';

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: block; }
    .window {
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgb(255 255 255 / 0.12);
      box-shadow: 0 18px 40px rgb(0 0 0 / 0.45);
      font: 12px/1.3 system-ui, sans-serif;
      user-select: none;
    }
    .frame {
      display: flex;
      align-items: flex-end;
      gap: 2px;
      padding: 8px 10px 0;
      background: var(--frame);
      color: var(--frameText);
    }
    .dots { display: flex; gap: 6px; align-self: center; margin: 0 10px 8px 2px; }
    .dots i { width: 10px; height: 10px; border-radius: 50%; background: currentColor; opacity: 0.45; }
    .tab {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      padding: 7px 12px;
      border-radius: 8px 8px 0 0;
      white-space: nowrap;
    }
    .tab span { overflow: hidden; text-overflow: ellipsis; }
    .tab.active {
      flex: 0 1 190px;
      background: var(--toolbar);
      color: var(--toolbarText);
      box-shadow: inset 0 2px var(--accent);
    }
    .favicon { flex: none; width: 10px; height: 10px; border-radius: 3px; background: var(--accent); }
    .toolbar, .bookmarks {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 7px 12px;
      background: var(--toolbar);
      color: var(--toolbarText);
    }
    .glyphs { letter-spacing: 8px; font-size: 14px; }
    .omnibox {
      flex: 1;
      min-width: 0;
      padding: 6px 14px;
      border-radius: 999px;
      background: var(--omnibox);
      color: var(--omniboxText);
      box-shadow: 0 0 0 2px var(--accent);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .bookmarks { padding-top: 0; gap: 16px; font-size: 11px; }
    .page {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 30px 16px 34px;
      background: var(--ntpBackground);
      color: var(--ntpText);
    }
    .page h3 { margin: 0; font-size: 24px; font-weight: 650; letter-spacing: -0.02em; }
    .search {
      width: min(100%, 300px);
      box-sizing: border-box;
      padding: 9px 16px;
      border-radius: 999px;
      border: 1px solid currentColor;
      opacity: 0.75;
    }
    .page p { margin: 0; }
    .link { color: var(--accent); text-decoration: underline; }
    .tiles { display: flex; gap: 14px; }
    .tiles i {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--ntpText);
      opacity: 0.16;
    }
    .tiles i:first-child { background: var(--accent); opacity: 1; }
  </style>
  <div class="window" role="img" aria-label="Preview of a browser window using your theme">
    <div class="frame">
      <span class="dots"><i></i><i></i><i></i></span>
      <div class="tab active"><i class="favicon"></i><span id="name"></span></div>
      <div class="tab"><span>Inbox (3)</span></div>
      <div class="tab"><span>Docs</span></div>
    </div>
    <div class="toolbar">
      <span class="glyphs">←→↻</span>
      <div class="omnibox">example.com/new-tab</div>
      <span class="glyphs">☆⋮</span>
    </div>
    <div class="bookmarks"><span>★ Reading list</span><span>News</span><span>Mail</span><span>Maps</span></div>
    <div class="page">
      <h3>New Tab</h3>
      <div class="search">Search the web</div>
      <p>Body text sits on the page, next to <span class="link">a link</span>.</p>
      <div class="tiles"><i></i><i></i><i></i><i></i></div>
    </div>
  </div>
`;

/** <browser-preview> — a mock browser window painted with the (simulated) theme. */
class BrowserPreview extends StoreElement {
  #window;
  #name;

  setup() {
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#window = root.querySelector('.window');
    this.#name = root.getElementById('name');
  }

  update({ theme, vision }) {
    const { colors } = simulateTheme(theme, vision);
    for (const [role, hex] of Object.entries(colors)) {
      this.#window.style.setProperty(`--${role}`, hex);
    }
    this.#name.textContent = theme.name.trim() || 'Untitled theme';
  }
}

customElements.define('browser-preview', BrowserPreview);
