/**
 * <tz-directory> — sidebar listing the team. A controlled component: set
 * `members`, then listen for
 *   - `tz-members-change` (detail.members) when someone is added or removed
 *   - `tz-mention` (detail.name) when a teammate is clicked
 */

import { addMember, removeMember } from '../core/directory.js';
import { abbreviation, cityOf, formatOffset, offsetMinutes } from '../core/timezone.js';
import { baseStyles, css, h } from './dom.js';

const styles = css`
  :host {
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--sidebar);
    color: var(--sidebar-text);
  }
  header {
    padding: 16px 16px 12px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  }
  h1 {
    margin: 0;
    font-size: 18px;
  }
  header p {
    margin: 2px 0 0;
    color: var(--sidebar-muted);
    font-size: 12.5px;
  }
  h2 {
    margin: 14px 16px 6px;
    color: var(--sidebar-muted);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  ul {
    flex: 1;
    min-height: 60px;
    margin: 0;
    padding: 0 8px;
    overflow-y: auto;
    list-style: none;
  }
  li {
    display: flex;
    border-radius: 6px;
  }
  li:hover,
  li:focus-within {
    background: var(--sidebar-hover);
  }
  li button {
    border: 0;
    background: none;
  }
  .pick {
    display: flex;
    flex: 1;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    padding: 5px 8px;
    text-align: left;
  }
  .pick strong {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pick small {
    flex: none;
    margin-left: auto;
    color: var(--sidebar-muted);
    font-size: 11.5px;
  }
  .remove {
    padding: 0 10px;
    border-radius: 6px;
    color: var(--sidebar-muted);
    font-size: 16px;
    opacity: 0;
  }
  li:hover .remove,
  .remove:focus-visible {
    opacity: 1;
  }
  .remove:hover {
    color: #fff;
  }
  .empty {
    padding: 6px 8px;
    color: var(--sidebar-muted);
    font-size: 13px;
  }
  form {
    display: grid;
    gap: 6px;
    padding: 12px 16px 16px;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }
  form h2 {
    margin: 0 0 2px;
  }
  input {
    width: 100%;
    padding: 7px 9px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 6px;
    background: var(--sidebar-field);
    font-size: 13px;
  }
  input::placeholder {
    color: var(--sidebar-muted);
  }
  form button {
    padding: 7px;
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 6px;
    background: transparent;
    font-size: 13px;
    font-weight: 600;
  }
  form button:hover {
    background: var(--sidebar-hover);
  }
  .error {
    margin: 0;
    color: #ffb4c0;
    font-size: 12px;
  }
  .error:empty {
    display: none;
  }

  /* Stacked above the channel on narrow screens: scroll the sidebar as a whole. */
  @media (max-width: 760px) {
    :host {
      overflow-y: auto;
    }
    ul {
      flex: none;
      overflow: visible;
    }
  }
`;

function zoneOptions() {
  const zones = Intl.supportedValuesOf?.('timeZone') ?? [];
  return zones.map((zone) => h('option', { value: zone }));
}

class TzDirectory extends HTMLElement {
  #members = [];
  #list = h('ul', { 'aria-label': 'Team members' });
  #name = h('input', { name: 'name', placeholder: 'user-name', 'aria-label': 'User name', autocomplete: 'off', required: true });
  #zone = h('input', { name: 'zone', list: 'zones', placeholder: 'Time zone, e.g. Europe/Paris', 'aria-label': 'IANA time zone', autocomplete: 'off', required: true });
  #error = h('p', { class: 'error', role: 'alert' });

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).adoptedStyleSheets = [baseStyles, styles];
    this.shadowRoot.append(
      h('header', {}, h('h1', {}, '🌍 TZ'), h('p', {}, 'Timezone Slackbot playground')),
      h('h2', {}, 'Team directory'),
      this.#list,
      h(
        'form',
        { onsubmit: (event) => this.#add(event) },
        h('h2', {}, 'Add a teammate'),
        this.#name,
        this.#zone,
        h('datalist', { id: 'zones' }, zoneOptions()),
        this.#error,
        h('button', { type: 'submit' }, 'Add to team'),
      ),
    );
  }

  get members() {
    return this.#members;
  }

  set members(value) {
    this.#members = value;
    this.#renderList();
  }

  #renderList() {
    const now = new Date();
    const items = this.#members.map(({ name, zone }) =>
      h(
        'li',
        {},
        h(
          'button',
          {
            class: 'pick',
            type: 'button',
            title: `${zone} — click to mention`,
            onclick: () => this.#emit('tz-mention', { name }),
          },
          h('strong', {}, `@${name}`),
          h('small', {}, `${abbreviation(zone, now) ?? formatOffset(offsetMinutes(zone, now))} · ${cityOf(zone)}`),
        ),
        h(
          'button',
          {
            class: 'remove',
            type: 'button',
            'aria-label': `Remove ${name}`,
            title: `Remove @${name}`,
            onclick: () => this.#emit('tz-members-change', { members: removeMember(this.#members, name) }),
          },
          '×',
        ),
      ),
    );
    this.#list.replaceChildren(
      ...(items.length ? items : [h('li', { class: 'empty' }, 'Nobody here yet — add a teammate below.')]),
    );
  }

  #add(event) {
    event.preventDefault();
    const result = addMember(this.#members, { name: this.#name.value, zone: this.#zone.value });
    this.#error.textContent = result.ok ? '' : result.error;
    if (!result.ok) return;
    event.target.reset();
    this.#name.focus();
    this.#emit('tz-members-change', { members: result.members });
  }

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}

customElements.define('tz-directory', TzDirectory);
