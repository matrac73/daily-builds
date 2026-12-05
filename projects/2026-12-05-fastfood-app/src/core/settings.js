const MS_PER_SECOND = 1000;
const DECIMAL = /^-?(\d+\.?\d*|\.\d+)$/;

/** The simulation settings a user can enter, in seconds. */
export const FIELDS = Object.freeze([
  {
    name: 'arrivalInterval',
    label: 'Customer arrival interval',
    hint: 'A new customer joins the order line this often.',
    min: 0.1,
    max: 60,
    initial: '2',
  },
  {
    name: 'fulfilmentInterval',
    label: 'Order fulfilment interval',
    hint: 'Time the cook needs to prepare one order ticket.',
    min: 0.1,
    max: 60,
    initial: '2.5',
  },
  {
    name: 'orderTakingTime',
    label: 'Order taking time',
    hint: 'Time the order taker needs to write one ticket.',
    min: 0,
    max: 60,
    initial: '1',
  },
  {
    name: 'deliveryTime',
    label: 'Delivery time',
    hint: 'Time the server needs to bring an order to the counter.',
    min: 0,
    max: 60,
    initial: '1',
  },
  {
    name: 'duration',
    label: 'Simulation duration',
    hint: 'Leave empty to run until you press Stop.',
    min: 1,
    max: 3600,
    initial: '',
    optional: true,
  },
]);

/**
 * Checks raw text input (one string per field name, in seconds).
 * Returns `{ valid, settings, errors }` where `settings` holds milliseconds
 * for every valid field and `errors` a message for every invalid one.
 * An empty optional field becomes 0.
 */
export function validateSettings(raw) {
  const settings = {};
  const errors = {};

  for (const { name, label, min, max, optional } of FIELDS) {
    const text = String(raw[name] ?? '').trim().replace(',', '.');
    if (text === '') {
      if (optional) settings[name] = 0;
      else errors[name] = `${label} is required. Enter a number of seconds, for example 2.`;
    } else if (!DECIMAL.test(text)) {
      errors[name] = `“${text}” is not a number. Enter the ${label.toLowerCase()} in seconds, for example 1.5.`;
    } else if (Number(text) < min || Number(text) > max) {
      errors[name] = `${label} must be between ${min} and ${max} seconds.`;
    } else {
      settings[name] = Math.round(Number(text) * MS_PER_SECOND);
    }
  }

  return { valid: Object.keys(errors).length === 0, settings, errors };
}
