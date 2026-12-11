/**
 * <tz-app> — the Slack-like shell: team sidebar, message feed and composer.
 * It owns the state (the team directory) and wires the other components.
 */

import './tz-chart.js';
import './tz-composer.js';
import './tz-directory.js';

import { runCommand } from '../core/bot.js';
import { loadMembers, saveMembers } from '../storage.js';
import { baseStyles, css, h } from './dom.js';

const styles = css`
  :host {
    display: grid;
    grid-template-columns: 290px minmax(0, 1fr);
    height: 100%;
  }
  main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .channel {
    padding: 12px 20px;
    border-bottom: 1px solid var(--border);
  }
  .channel h2 {
    margin: 0;
    font-size: 16px;
  }
  .channel p {
    margin: 0;
    color: var(--text-muted);
    font-size: 13px;
  }
  .feed {
    flex: 1;
    min-height: 0;
    padding: 12px 20px 16px;
    overflow-y: auto;
  }
  .message {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    gap: 4px 10px;
    padding: 8px 0;
  }
  .avatar {
    display: grid;
    grid-row: span 2;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--surface-raised);
    font-size: 18px;
  }
  .meta {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .meta strong {
    font-size: 15px;
  }
  .meta .app {
    padding: 0 4px;
    border-radius: 3px;
    background: var(--surface-raised);
    color: var(--text-muted);
    font-size: 10px;
    font-weight: 700;
  }
  .meta time {
    color: var(--text-muted);
    font-size: 12px;
  }
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  .body p {
    margin: 0;
  }
  code {
    padding: 1px 5px;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--surface-raised);
    font-family: var(--font-mono);
    font-size: 13px;
  }
  .command {
    font-family: var(--font-mono);
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  .notice {
    padding: 6px 10px;
    border-radius: 6px;
    background: var(--warning-bg);
    color: var(--warning-text);
    font-size: 13.5px;
  }

  @media (max-width: 760px) {
    :host {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 36%) minmax(0, 1fr);
    }
    .feed,
    .channel {
      padding-inline: 12px;
    }
  }
`;

const BOT = { name: 'TZ', avatar: '🌍', app: true };
const YOU = { name: 'You', avatar: '🙂', app: false };

class TzApp extends HTMLElement {
  #members = loadMembers();
  #viewerZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  #feed = h('div', { class: 'feed', role: 'log', 'aria-label': 'Messages' });
  #composer = h('tz-composer', {});
  #directory = h('tz-directory', {});

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [baseStyles, styles];

    this.#directory.members = this.#members;
    this.#directory.addEventListener('tz-mention', (event) => this.#composer.addMention(event.detail.name));
    this.#directory.addEventListener('tz-members-change', (event) => {
      this.#members = event.detail.members;
      this.#directory.members = this.#members;
      saveMembers(this.#members);
    });
    this.#composer.addEventListener('tz-send', (event) => this.#handle(event.detail.text));

    this.shadowRoot.append(
      this.#directory,
      h(
        'main',
        {},
        h(
          'header',
          { class: 'channel' },
          h('h2', {}, '# team-timezones'),
          h('p', {}, 'Ask TZ where — and when — your teammates are.'),
        ),
        this.#feed,
        this.#composer,
      ),
    );

    this.#welcome();
  }

  #welcome() {
    this.#post(
      BOT,
      h(
        'p',
        {},
        'Hi! Type ',
        h('code', {}, '/tz <user-name> <user-name>…'),
        ' to compare time zones. ',
        h('code', {}, '@channel'),
        ' charts the whole team, and raw IANA zones such as ',
        h('code', {}, 'Asia/Tokyo'),
        ' work too. Click a teammate in the sidebar to mention them.',
      ),
    );
    const demo = this.#members.slice(0, 3).map((member) => `@${member.name}`);
    if (demo.length) this.#handle(`/tz ${demo.join(' ')}`);
  }

  #handle(text) {
    this.#post(YOU, h('p', { class: 'command' }, text));

    const reply = runCommand(text, this.#members, { viewerZone: this.#viewerZone });
    if (!reply.ok) {
      this.#post(BOT, h('p', { class: 'notice' }, reply.error));
      return;
    }

    const chart = h('tz-chart', {});
    chart.chart = reply.chart;
    this.#post(
      BOT,
      h('p', {}, reply.summary),
      chart,
      reply.missing.length > 0 &&
        h('p', { class: 'notice' }, `No match for ${reply.missing.map((name) => `@${name}`).join(', ')} — add them in the sidebar.`),
    );
  }

  #post(author, ...content) {
    const now = new Date();
    this.#feed.append(
      h(
        'article',
        { class: 'message' },
        h('div', { class: 'avatar', 'aria-hidden': 'true' }, author.avatar),
        h(
          'div',
          { class: 'meta' },
          h('strong', {}, author.name),
          author.app && h('span', { class: 'app' }, 'APP'),
          h('time', { datetime: now.toISOString() }, now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
        ),
        h('div', { class: 'body' }, content),
      ),
    );
    this.#feed.scrollTop = this.#feed.scrollHeight;
  }
}

customElements.define('tz-app', TzApp);
