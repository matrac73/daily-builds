import { validateSettings } from './validation.js';

const FIELDS = ['name', 'startDate', 'endDate', 'teamCount'];

/**
 * Wires the tournament settings form. Warnings appear once a field has been
 * visited, then stay in sync while the user corrects it.
 */
export function createSettingsForm(form, onSubmit) {
  const touched = new Set();

  const readSettings = () => ({
    name: form.elements.name.value,
    startDate: form.elements.startDate.value,
    endDate: form.elements.endDate.value,
    teamCount: form.elements.teamCount.valueAsNumber,
  });

  function showWarnings() {
    const errors = validateSettings(readSettings());
    for (const field of FIELDS) {
      const message = touched.has(field) ? (errors[field] ?? '') : '';
      form.elements[field].setAttribute('aria-invalid', String(message !== ''));
      form.querySelector(`#${field}-warning`).textContent = message;
    }
    return errors;
  }

  function touch({ target }) {
    if (!FIELDS.includes(target.name)) return;
    touched.add(target.name);
    showWarnings();
  }

  form.addEventListener('input', showWarnings);
  form.addEventListener('change', touch);
  form.addEventListener('focusout', (event) => {
    // Switching windows also fires focusout, but leaves the field active.
    if (event.target !== document.activeElement) touch(event);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    FIELDS.forEach((field) => touched.add(field));
    const errors = showWarnings();
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) form.elements[firstInvalid].focus();
    else onSubmit(readSettings());
  });

  /** Fills the form from a tournament, or empties it when given null. */
  return function fill(tournament) {
    form.reset();
    if (tournament) {
      form.elements.name.value = tournament.name;
      form.elements.startDate.value = tournament.startDate;
      form.elements.endDate.value = tournament.endDate;
      form.elements.teamCount.value = tournament.teams.length;
    }
    touched.clear();
    showWarnings();
  };
}
