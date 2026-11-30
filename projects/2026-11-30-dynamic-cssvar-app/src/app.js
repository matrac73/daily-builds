import { FIELDS, Status, validateLogin } from './validate.js';
import { VARIABLES, applyStatus } from './theme.js';

const form = document.querySelector('#login-form');
const feedback = document.querySelector('#feedback');
const inspector = document.querySelector('#inspector-body');

/** The wrapper element of each field: custom properties are set on it. */
const wrappers = Object.fromEntries(
  FIELDS.map((field) => [field, form.querySelector(`[data-field="${field}"]`)]),
);

function setFieldStatus(field, status) {
  const wrapper = wrappers[field];
  applyStatus(wrapper.style, status);
  wrapper.dataset.status = status;
  wrapper.querySelector('input').setAttribute('aria-invalid', String(status !== Status.OK));
}

function showFeedback(kind, messages) {
  feedback.dataset.kind = kind;
  feedback.replaceChildren(
    ...messages.map((message) => {
      const item = document.createElement('li');
      item.textContent = message;
      return item;
    }),
  );
}

/** Renders the live value of every custom property, per field. */
function renderInspector() {
  inspector.replaceChildren(
    ...FIELDS.flatMap((field) => {
      const wrapper = wrappers[field];
      const computed = getComputedStyle(wrapper);
      return VARIABLES.map((name) => {
        const row = document.createElement('tr');
        const overridden = wrapper.style.getPropertyValue(name) !== '';
        row.classList.toggle('overridden', overridden);
        for (const text of [
          wrapper.querySelector('label').textContent,
          name,
          computed.getPropertyValue(name).trim(),
          overridden ? 'inline override' : ':root default',
        ]) {
          const cell = document.createElement('td');
          cell.textContent = text;
          row.append(cell);
        }
        return row;
      });
    }),
  );
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, form.elements[field].value]),
  );
  const result = validateLogin(values);
  for (const field of FIELDS) {
    setFieldStatus(field, result.fields[field].status);
  }
  if (result.ok) {
    showFeedback('success', ['Login successful. Welcome back!']);
  } else {
    showFeedback('problem', result.messages);
    const firstInvalid = FIELDS.find((field) => result.fields[field].status !== Status.OK);
    form.elements[firstInvalid].focus();
  }
  renderInspector();
});

// The Cancel button is a native reset button: the browser clears the inputs,
// we only have to drop the custom property overrides.
form.addEventListener('reset', () => {
  for (const field of FIELDS) {
    setFieldStatus(field, Status.OK);
  }
  showFeedback('idle', []);
  renderInspector();
  form.elements[FIELDS[0]].focus();
});

renderInspector();
