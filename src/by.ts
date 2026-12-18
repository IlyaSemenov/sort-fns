import {
  type Comparable,
  type Comparator,
  compare,
  compareMissingFirst,
  isMissing,
} from "./compare"

/**
 * Where to place missing values (`null`, `undefined`, `NaN`, and invalid dates), regardless of the sort direction.
 */
export type Nulls = "first" | "last"

/**
 * Options of `by` and `desc` for values of type `V`; `compare` is required when `compare()` does not support the present values.
 *
 * An `Intl.Collator` matches this type with its `compare` method, so it can be passed as options for strings.
 */
export type ByOptions<V> = {
  /**
   * Where to place missing values; by default, last in ascending order and first in descending order.
   */
  nulls?: Nulls
} & ([NonNullable<V>] extends [Comparable]
  ? {
      /**
       * Compares present values; missing values never reach it.
       */
      compare?: Comparator<NonNullable<V>>
    }
  : {
      /**
       * Compares present values; missing values never reach it.
       */
      compare: Comparator<NonNullable<V>>
    })

/**
 * The comparator argument of `by` and `desc` for values of type `V`: optional when `compare()` supports them, required otherwise.
 */
export type ByArgument<V> = [V] extends [Comparable]
  ? [compare?: Comparator<V> | ByOptions<V>]
  : [compare: Comparator<V> | ByOptions<V>]

/**
 * Rejects a key of a wide type, such as `string`, by evaluating to `never` for it.
 *
 * An object type without an index signature is assignable to `{ [key: string]: V }`, so a comparator by a wide key would accept objects that lack the key.
 */
type RejectWideKey<K extends PropertyKey> = {} extends Record<K, unknown> ? never : unknown

/**
 * The signature of `by` and `desc`.
 */
// Keys precede selectors: an earlier selector signature breaks key autocomplete, and a later key signature types an inline selector as `any`.
export interface By {
  /**
   * Creates a comparator of objects by the value of `key`, inferring the object type from where the comparator is used, such as `sort()` or `chain()`.
   */
  <T, K extends keyof T>(key: K, ...compare: NoInfer<ByArgument<T[K]>>): Comparator<T>
  /**
   * Creates a comparator of any objects that have `key`.
   */
  <K extends PropertyKey>(
    key: K & RejectWideKey<K>,
    options?: ByOptions<Comparable>,
  ): Comparator<{ [P in K]: Comparable }>
  /**
   * Creates a comparator of any objects that have `key`, compared with a custom comparator or options.
   */
  <K extends PropertyKey, V>(
    key: K & RejectWideKey<K>,
    compare: Comparator<V> | ByOptions<V>,
  ): Comparator<{ [P in K]: V }>
  /**
   * Creates a comparator of items by the value that `select` returns, compared with a custom comparator or options.
   */
  // Options without `compare` fail here before the selector gets its type, so the next signature types it.
  <T, V>(
    select: (item: T) => V,
    compare: Comparator<V> | (ByOptions<V> & { compare: unknown }),
  ): Comparator<T>
  /**
   * Creates a comparator of items by the value that `select` returns.
   */
  <T, V extends Comparable>(
    select: (item: T) => V,
    options?: ByOptions<NonNullable<V>>,
  ): Comparator<T>
}

type Criterion = PropertyKey | ((item: any) => unknown)

/**
 * Creates the comparator of `by` or `desc`, choosing the comparison and the order of its arguments once rather than on every call.
 */
function createComparator(
  criterion: Criterion,
  compareOrOptions: Comparator<any> | ByOptions<any> | undefined,
  descending: boolean,
): Comparator<any> {
  let cmp: Comparator<any> = compare
  if (typeof compareOrOptions === "function") {
    cmp = compareOrOptions
  } else if (compareOrOptions) {
    const { compare: present, nulls } = compareOrOptions
    // Descending comparators swap their arguments, which also flips the placement of missing values, so the placement is flipped here in advance.
    const missing = nulls === undefined || (nulls === "last") !== descending ? 1 : -1
    if (present === undefined || present === compare) {
      // The natural order places missing values itself, so a wrapper would check them twice.
      cmp = missing === 1 ? compare : compareMissingFirst
    } else {
      cmp = (a, b) =>
        isMissing(a) ? (isMissing(b) ? 0 : missing) : isMissing(b) ? -missing : present(a, b)
    }
  }
  if (typeof criterion === "function") {
    return descending
      ? (a, b) => cmp(criterion(b), criterion(a))
      : (a, b) => cmp(criterion(a), criterion(b))
  }
  // A direct call of `compare` keeps a mixed workload of comparators by different keys faster than a call through `cmp`.
  if (cmp === compare) {
    return descending
      ? (a, b) => compare(b[criterion], a[criterion])
      : (a, b) => compare(a[criterion], b[criterion])
  }
  return descending
    ? (a, b) => cmp(b[criterion], a[criterion])
    : (a, b) => cmp(a[criterion], b[criterion])
}

/**
 * Creates a comparator that sorts in ascending order by a key or by the value of a selector.
 *
 * Pass a comparator to compare the values, or options, such as an `Intl.Collator`, to place missing values and compare the present ones.
 */
export const by = ((criterion: Criterion, compareOrOptions?: Comparator<any> | ByOptions<any>) =>
  createComparator(criterion, compareOrOptions, false)) as By

/**
 * Creates a comparator that sorts in descending order by a key or by the value of a selector.
 *
 * It reverses the comparison of the values, while the `nulls` option places missing values the same way as in `by`.
 */
export const desc = ((criterion: Criterion, compareOrOptions?: Comparator<any> | ByOptions<any>) =>
  createComparator(criterion, compareOrOptions, true)) as By
