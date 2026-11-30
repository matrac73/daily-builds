/** The only credentials the demo accepts. */
export const CREDENTIALS = Object.freeze({
  userId: 'testuser',
  password: 'mypassword',
});

export const Status = Object.freeze({
  OK: 'ok',
  WARNING: 'warning',
  ERROR: 'error',
});

const LABELS = Object.freeze({
  userId: 'User ID',
  password: 'Password',
});

/** Field names, in the order they appear in the form. */
export const FIELDS = Object.freeze(Object.keys(LABELS));

/**
 * Validates a single field.
 *
 * An empty value or one containing whitespace is a warning (the input is
 * malformed); a well-formed value that doesn't match the expected credential
 * is an error.
 *
 * @param {'userId' | 'password'} field
 * @param {string} value
 * @returns {{ status: string, message: string }}
 */
export function validateField(field, value) {
  const label = LABELS[field];
  if (label === undefined) {
    throw new RangeError(`Unknown field: ${field}`);
  }
  if (value === '') {
    return { status: Status.WARNING, message: `${label} is required.` };
  }
  if (/\s/.test(value)) {
    return { status: Status.WARNING, message: `${label} must not contain spaces.` };
  }
  if (value !== CREDENTIALS[field]) {
    return { status: Status.ERROR, message: `${label} is incorrect.` };
  }
  return { status: Status.OK, message: '' };
}

/**
 * Validates the whole login form.
 *
 * @param {{ userId: string, password: string }} values
 * @returns {{
 *   ok: boolean,
 *   fields: Record<string, { status: string, message: string }>,
 *   messages: string[],
 * }}
 */
export function validateLogin(values) {
  const fields = Object.fromEntries(
    FIELDS.map((field) => [field, validateField(field, values[field])]),
  );
  const messages = FIELDS.map((field) => fields[field].message).filter(Boolean);
  return { ok: messages.length === 0, fields, messages };
}
