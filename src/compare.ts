/**
 * A comparator for `Array.prototype.sort()` and `Array.prototype.toSorted()`: returns a negative number when `a` sorts before `b`, a positive number when after, and zero when they are equal.
 */
export type Comparator<T> = (a: T, b: T) => number

/**
 * A value that `compare` orders without a custom comparator.
 */
export type Comparable = string | number | bigint | boolean | Date | null | undefined

/**
 * Checks whether a value is `null`, `undefined`, or `NaN`.
 */
function isNullOrNaN(value: unknown): boolean {
  // Only NaN is not equal to itself.
  return value == null || value !== value
}

/**
 * Checks whether a value is missing: `null`, `undefined`, `NaN`, or an invalid date.
 */
export function isMissing(value: unknown): boolean {
  return isNullOrNaN(value instanceof Date ? value.getTime() : value)
}

/**
 * Compares two values in their natural order: numbers and bigints numerically, strings by UTF-16 code units, `false` before `true`, and dates chronologically.
 *
 * Missing values (`null`, `undefined`, `NaN`, and invalid dates) are equal to each other and greater than any other value, so they sort last.
 *
 * Compare values of one type, or numbers with bigints; missing values can occur in either case.
 * For other combinations of types, such as strings and numbers, the comparison may be inconsistent.
 *
 * It recognizes the dates of its own realm only: a date from another realm, such as an iframe or a `vm` context, compares with `<`, so an invalid one breaks the order.
 */
export function compare(a: Comparable, b: Comparable): number {
  return compareValues(a, b, 1)
}

/**
 * Compares two values in their natural order like `compare`, but with missing values less than any other value.
 */
export function compareMissingFirst(a: Comparable, b: Comparable): number {
  return compareValues(a, b, -1)
}

/**
 * Compares two values in their natural order, with `missing` as the result for a missing `a` and a present `b`.
 */
function compareValues(a: Comparable, b: Comparable, missing: 1 | -1): number {
  // Relational operators convert dates to primitives several times slower than `getTime()`, which also turns an invalid date into NaN.
  if (a instanceof Date) {
    a = a.getTime()
  }
  if (b instanceof Date) {
    b = b.getTime()
  }
  if (isNullOrNaN(a)) {
    return isNullOrNaN(b) ? 0 : missing
  }
  if (isNullOrNaN(b)) {
    return -missing
  }
  return a! < b! ? -1 : a! > b! ? 1 : 0
}
