/**
 * Parsing of the `/tz` slash command.
 */

const COMMAND = /^\/tz(?:\s+(.*))?$/is;
const BROADCAST = new Set(['@channel', '@here', '@everyone']);

/**
 * Parses `/tz <user-name> <user-name>…`.
 *
 * Names may be separated by spaces or commas and may carry a leading "@".
 * `@channel`, `@here` and `@everyone` select the whole team.
 *
 * @returns {{ ok: true, names: string[], everyone: boolean } | { ok: false, error: string }}
 */
export function parseCommand(input) {
  const match = COMMAND.exec(String(input ?? '').trim());
  if (!match) {
    return { ok: false, error: 'I only understand the /tz command. Try: /tz @fred @nisha' };
  }

  const tokens = (match[1] ?? '').split(/[\s,]+/).filter(Boolean);
  let everyone = false;
  const names = [];
  const seen = new Set();

  for (const token of tokens) {
    if (BROADCAST.has(token.toLowerCase())) {
      everyone = true;
      continue;
    }
    const name = token.replace(/^@+/, '');
    const key = name.toLowerCase();
    if (name && !seen.has(key)) {
      seen.add(key);
      names.push(name);
    }
  }

  if (!everyone && names.length === 0) {
    return { ok: false, error: 'Tell me who to look up. Usage: /tz <user-name> <user-name>…' };
  }
  return { ok: true, names, everyone };
}
