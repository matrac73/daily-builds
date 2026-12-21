/**
 * Boolean rules of the game.
 *
 * Every bot carries a boolean value (0 or 1) and an operation. When two bots
 * collide, each one applies its own operation to (its value, the opponent's
 * value). A bot whose result is 1 beats a bot whose result is 0; equal results
 * are a tie.
 */

export const OPERATIONS = Object.freeze(['AND', 'OR', 'XOR', 'NOR', 'NOT']);

const TRUTH_TABLES = {
  AND: (own, other) => own & other,
  OR: (own, other) => own | other,
  XOR: (own, other) => own ^ other,
  NOR: (own, other) => 1 - (own | other),
  // NOT is unary: it negates the value of the bot it collides with.
  NOT: (_own, other) => 1 - other,
};

/** Human-readable formula, e.g. "1 AND 0" or "NOT 0". */
export function describeOperation(operation, own, other) {
  return operation === 'NOT' ? `NOT ${other}` : `${own} ${operation} ${other}`;
}

export function applyOperation(operation, own, other) {
  const table = TRUTH_TABLES[operation];
  if (!table) throw new Error(`Unknown operation: ${operation}`);
  if (!isBit(own) || !isBit(other)) {
    throw new Error(`Boolean values must be 0 or 1 (got ${own}, ${other})`);
  }
  return table(own, other);
}

/**
 * Resolve a collision between two bots ({ value, operation }).
 * Returns each side's result and the winner: 'a', 'b' or null for a tie.
 */
export function resolveCollision(a, b) {
  const resultA = applyOperation(a.operation, a.value, b.value);
  const resultB = applyOperation(b.operation, b.value, a.value);
  let winner = null;
  if (resultA !== resultB) winner = resultA === 1 ? 'a' : 'b';
  return { resultA, resultB, winner };
}

function isBit(value) {
  return value === 0 || value === 1;
}
