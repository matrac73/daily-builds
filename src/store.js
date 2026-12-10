// Persists the whole app state as one JSON document in a Web Storage-like
// object (localStorage in the browser, a fake in tests).

export const STORAGE_KEY = 'voting-app:v1';

const isPoll = (poll) =>
  poll !== null &&
  typeof poll === 'object' &&
  typeof poll.id === 'string' &&
  typeof poll.question === 'string' &&
  Array.isArray(poll.options) &&
  poll.votes !== null &&
  typeof poll.votes === 'object';

export function createStore(storage, { key = STORAGE_KEY, seed = () => [] } = {}) {
  const fresh = () => ({ user: null, polls: seed() });

  return {
    key,

    /** Reads the saved state, falling back to the seed if it is missing or damaged. */
    load() {
      let data;
      try {
        data = JSON.parse(storage.getItem(key));
      } catch {
        return fresh();
      }
      if (data === null || typeof data !== 'object' || !Array.isArray(data.polls)) {
        return fresh();
      }
      return {
        user: typeof data.user === 'string' ? data.user : null,
        polls: data.polls.filter(isPoll),
      };
    },

    save(state) {
      storage.setItem(key, JSON.stringify({ user: state.user, polls: state.polls }));
    },
  };
}
