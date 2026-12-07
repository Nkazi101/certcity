/**
 * A stable shuffle for the options a learner chooses from, so the right one isn't always in the same place (first in a
 * list, last in a row). The order depends only on `seed` (an item id, a setting's kind) and each option's key, so it
 * stays put across renders and reloads but differs from one item or setting to the next.
 */
export function arranged<T>(seed: string, options: readonly T[], keyOf: (option: T) => string): T[] {
  const score = (key: string) => [...`${seed}:${key}`].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 9973, 7);
  return [...options].sort((left, right) => score(keyOf(left)) - score(keyOf(right)));
}
