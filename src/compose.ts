import type { Comparator } from "./compare"

/**
 * The items that all comparators of a union accept: the intersection of their item types.
 */
type ItemOf<C> = [C] extends [Comparator<infer T>] ? T : never

/**
 * Creates a comparator that tries the comparators in order and returns the first non-zero result.
 */
export function chain<T>(...comparators: Comparator<T>[]): Comparator<T>
/**
 * Creates a comparator that tries the comparators in order and returns the first non-zero result, accepting the items that all comparators accept.
 */
export function chain<C extends Comparator<never>[]>(
  ...comparators: C
): Comparator<ItemOf<C[number]>>
export function chain<T>(...comparators: Comparator<T>[]): Comparator<T> {
  const first = comparators[0]!
  const second = comparators[1]!
  const third = comparators[2]!
  // Direct calls make short chains with frequent ties faster than the loop.
  switch (comparators.length) {
    case 1:
      return first
    case 2:
      return (a, b) => first(a, b) || second(a, b)
    case 3:
      return (a, b) => first(a, b) || second(a, b) || third(a, b)
  }
  return (a, b) => {
    for (const comparator of comparators) {
      const result = comparator(a, b)
      if (result) {
        return result
      }
    }
    return 0
  }
}

/**
 * Creates a comparator that sorts in the opposite order of `comparator`.
 */
export function reverse<T>(comparator: Comparator<T>): Comparator<T> {
  // Swapping the arguments keeps zero for equal values and works with any magnitude of the result.
  return (a, b) => comparator(b, a)
}
