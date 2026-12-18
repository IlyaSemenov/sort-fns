import { expect } from "bun:test"

import type { Comparator } from "./compare"

/**
 * Asserts that `comparator` satisfies the comparator contract on every pair and triple of `values`: reflexive, antisymmetric, and transitive.
 */
export function expectComparatorContract<T>(comparator: Comparator<T>, values: T[]): void {
  const failures: string[] = []
  // `String()` also shows an invalid date, unlike `toISOString()`.
  const show = (value: unknown) => (typeof value === "bigint" ? `${value}n` : String(value))
  for (const a of values) {
    if (Math.sign(comparator(a, a)) !== 0) {
      failures.push(`${show(a)} is not equal to itself`)
    }
    for (const b of values) {
      if (Math.sign(comparator(a, b)) !== -Math.sign(comparator(b, a))) {
        failures.push(`${show(a)} and ${show(b)} are not antisymmetric`)
      }
      for (const c of values) {
        const ab = Math.sign(comparator(a, b))
        const bc = Math.sign(comparator(b, c))
        if (ab === bc && Math.sign(comparator(a, c)) !== ab) {
          failures.push(`${show(a)}, ${show(b)}, and ${show(c)} are not transitive`)
        }
      }
    }
  }
  expect(failures).toEqual([])
}
