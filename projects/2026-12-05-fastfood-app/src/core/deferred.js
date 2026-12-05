/**
 * A Promise together with the functions that settle it, for the cases where
 * the party that settles a promise is not the one that created it.
 */
export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
