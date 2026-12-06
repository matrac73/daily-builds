import { people } from "./people.js";
import {
  ageOn,
  filterPeople,
  findPerson,
  formatAddress,
  formatBirthday,
  hueFor,
  initials,
  nextIndex,
  telHref,
} from "./directory.js";

const listEl = document.querySelector("#people");
const detailEl = document.querySelector("#detail");
const searchEl = document.querySelector("#search");
const countEl = document.querySelector("#count");

/** Small hyperscript helper: el("a", { href }, "text", childNode). */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** The URL hash is the single source of truth for the selection. */
function selectedId() {
  return decodeURIComponent(location.hash.slice(1));
}

function avatar(person) {
  return el(
    "span",
    { class: "avatar", style: `--hue: ${hueFor(person.name)}`, "aria-hidden": "true" },
    initials(person.name),
  );
}

function renderList() {
  const query = searchEl.value;
  const visible = filterPeople(people, query);
  const current = selectedId();

  listEl.replaceChildren(
    ...visible.map((person) => {
      const link = el(
        "a",
        { href: `#${person.id}`, class: "person" },
        avatar(person),
        el(
          "span",
          { class: "person-text" },
          el("span", { class: "person-name" }, person.name),
          el("span", { class: "person-place" }, `${person.city}, ${person.country}`),
        ),
      );
      if (person.id === current) link.setAttribute("aria-current", "true");
      return el("li", {}, link);
    }),
  );

  countEl.textContent =
    visible.length === 0
      ? `No one matches “${query.trim()}”.`
      : `${visible.length} of ${people.length} people`;
}

function field(label, ...content) {
  return el("div", { class: "field" }, el("dt", {}, label), el("dd", {}, ...content));
}

function renderDetail() {
  const person = findPerson(people, selectedId());

  if (!person) {
    detailEl.replaceChildren(
      el(
        "div",
        { class: "placeholder" },
        el("p", { class: "placeholder-title" }, "No one selected"),
        el("p", {}, "Pick a name from the list to see their details here."),
      ),
    );
    return;
  }

  const addressLines = formatAddress(person).map((line) => el("span", {}, line));
  const card = el(
    "article",
    { class: "card" },
    el("header", { class: "card-header" }, avatar(person), el("h2", {}, person.name)),
    el(
      "dl",
      { class: "fields" },
      field("Address", el("address", {}, ...addressLines)),
      field("Telephone", el("a", { href: telHref(person.telephone) }, person.telephone)),
      field(
        "Birthday",
        el("time", { datetime: person.birthday }, formatBirthday(person.birthday)),
        el("span", { class: "muted" }, ` · age ${ageOn(person.birthday)}`),
      ),
    ),
  );
  detailEl.replaceChildren(card);
}

function render() {
  renderList();
  renderDetail();
}

listEl.addEventListener("keydown", (event) => {
  const links = [...listEl.querySelectorAll("a")];
  const current = links.indexOf(document.activeElement);
  const next = nextIndex(current, event.key, links.length);
  if (next === current) return;
  event.preventDefault();
  links[next].focus();
});

searchEl.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowDown") return;
  const first = listEl.querySelector("a");
  if (!first) return;
  event.preventDefault();
  first.focus();
});

searchEl.addEventListener("input", renderList);
window.addEventListener("hashchange", render);

render();
