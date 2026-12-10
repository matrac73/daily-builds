// Pure poll logic: no DOM, no storage. Every function returns new data
// instead of mutating its arguments, so state changes are easy to test.

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 8;
export const MAX_NAME_LENGTH = 30;
export const MAX_TEXT_LENGTH = 120;

const clean = (text) => String(text ?? '').trim().replace(/\s+/g, ' ');

/** Returns the display form of a voter name, or throws if it is unusable. */
export function cleanName(name) {
  const cleaned = clean(name);
  if (!cleaned) throw new Error('Enter a name to sign in.');
  if (cleaned.length > MAX_NAME_LENGTH) {
    throw new Error(`Names are limited to ${MAX_NAME_LENGTH} characters.`);
  }
  return cleaned;
}

/** Case-insensitive identity of a voter: "Ada" and "ada" are the same person. */
export function voterKey(name) {
  return cleanName(name).toLowerCase();
}

export function createPoll(
  { question, options, createdBy = null },
  { id = crypto.randomUUID(), now = Date.now() } = {},
) {
  const cleanedQuestion = clean(question);
  if (!cleanedQuestion) throw new Error('A poll needs a question.');
  if (cleanedQuestion.length > MAX_TEXT_LENGTH) {
    throw new Error(`Questions are limited to ${MAX_TEXT_LENGTH} characters.`);
  }

  const labels = (options ?? []).map(clean).filter(Boolean);
  if (labels.length < MIN_OPTIONS) {
    throw new Error(`A poll needs at least ${MIN_OPTIONS} options.`);
  }
  if (labels.length > MAX_OPTIONS) {
    throw new Error(`A poll can have at most ${MAX_OPTIONS} options.`);
  }
  if (labels.some((label) => label.length > MAX_TEXT_LENGTH)) {
    throw new Error(`Options are limited to ${MAX_TEXT_LENGTH} characters.`);
  }
  if (new Set(labels.map((label) => label.toLowerCase())).size !== labels.length) {
    throw new Error('Options must be different from each other.');
  }

  return {
    id,
    question: cleanedQuestion,
    options: labels.map((label, index) => ({ id: `o${index + 1}`, label })),
    votes: {},
    createdBy: createdBy === null ? null : voterKey(createdBy),
    createdAt: now,
  };
}

/** The option id this voter picked, or null if they have not voted. */
export function voteOf(poll, voter) {
  const key = voterKey(voter);
  return Object.hasOwn(poll.votes, key) ? poll.votes[key] : null;
}

/** Records one vote per voter; voting again replaces the previous choice. */
export function castVote(poll, voter, optionId) {
  const key = voterKey(voter);
  if (!poll.options.some((option) => option.id === optionId)) {
    throw new Error('That option does not exist in this poll.');
  }
  return { ...poll, votes: { ...poll.votes, [key]: optionId } };
}

export function retractVote(poll, voter) {
  const key = voterKey(voter);
  const votes = Object.fromEntries(
    Object.entries(poll.votes).filter(([voterId]) => voterId !== key),
  );
  return { ...poll, votes };
}

export function isOwner(poll, voter) {
  return poll.createdBy !== null && poll.createdBy === voterKey(voter);
}

/**
 * Counts the votes of a poll. Percentages are whole numbers that always add
 * up to 100 (largest-remainder method), so the bars never show 33/33/33.
 */
export function tally(poll) {
  const counts = new Map(poll.options.map((option) => [option.id, 0]));
  for (const optionId of Object.values(poll.votes)) {
    if (counts.has(optionId)) counts.set(optionId, counts.get(optionId) + 1);
  }

  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  const top = Math.max(...counts.values());
  const results = poll.options.map((option) => {
    const votes = counts.get(option.id);
    const exact = total === 0 ? 0 : (votes * 100) / total;
    return {
      id: option.id,
      label: option.label,
      votes,
      percent: Math.floor(exact),
      remainder: exact - Math.floor(exact),
      leading: votes > 0 && votes === top,
    };
  });

  const missing = total === 0 ? 0 : 100 - results.reduce((sum, r) => sum + r.percent, 0);
  [...results]
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, missing)
    .forEach((result) => {
      result.percent += 1;
    });

  return {
    total,
    results: results.map(({ remainder, ...result }) => result),
  };
}
