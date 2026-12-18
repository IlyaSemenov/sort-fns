import { describe, expect, it } from "bun:test"

import { type Comparable, compare, compareMissingFirst } from "./compare"
import { expectComparatorContract } from "./testing"

describe("compare", () => {
  it("orders numbers numerically", () => {
    expect([10, -1, 2, 0, 1.5, -Infinity, Infinity].sort(compare)).toEqual([
      -Infinity,
      -1,
      0,
      1.5,
      2,
      10,
      Infinity,
    ])
  })

  it("orders strings by UTF-16 code units", () => {
    expect(["b", "a", "B", "10", "9", "", "ä"].sort(compare)).toEqual([
      "",
      "10",
      "9",
      "B",
      "a",
      "b",
      "ä",
    ])
  })

  it("orders bigints, also against numbers", () => {
    expect([3n, 1, 2n, -1n, 1.5].sort(compare)).toEqual([-1n, 1, 1.5, 2n, 3n])
  })

  it("orders false before true", () => {
    expect([true, false, true].sort(compare)).toEqual([false, true, true])
  })

  it("orders dates chronologically", () => {
    const early = new Date("2020-01-01")
    const late = new Date("2021-01-01")
    expect([late, early].sort(compare)).toEqual([early, late])
    expect(compare(new Date(early), new Date(early))).toBe(0)
  })

  it("returns zero for equal values", () => {
    expect(compare(1, 1)).toBe(0)
    expect(compare(0, -0)).toBe(0)
    expect(compare("a", "a")).toBe(0)
    expect(compare(1n, 1)).toBe(0)
  })

  it("sorts missing values last and treats them as equal", () => {
    // Arrays sort undefined items last themselves, so they are compared directly.
    expect([null, 2, NaN, 0, -Infinity].sort(compare)).toEqual([-Infinity, 0, 2, null, NaN])
    expect(compare(undefined, -Infinity)).toBe(1)
    expect(compare("", undefined)).toBe(-1)
    expect(compare(null, undefined)).toBe(0)
    expect(compare(NaN, null)).toBe(0)
  })

  it("treats an invalid date as a missing value", () => {
    const invalid = new Date(Number.NaN)
    expect(compare(invalid, new Date(0))).toBe(1)
    expect(compare(invalid, null)).toBe(0)
  })

  it("keeps falsy values apart from missing values", () => {
    expect([null, 0, NaN, -1].sort(compare)).toEqual([-1, 0, null, NaN])
    expect([null, "", "a"].sort(compare)).toEqual(["", "a", null])
    expect([null, true, false].sort(compare)).toEqual([false, true, null])
  })

  it("satisfies the comparator contract within a type and with missing values", () => {
    const missing = [null, undefined, NaN]
    const groups: Comparable[][] = [
      [-Infinity, -1, -0, 0, 0.5, 1, 1n, 2n, Infinity],
      ["", "A", "a", "aa", "b", "ä"],
      [false, true],
      [new Date(0), new Date(1), new Date(1), new Date(Number.NaN)],
    ]
    for (const group of groups) {
      expectComparatorContract(compare, [...group, ...missing])
    }
  })
})

describe("compareMissingFirst", () => {
  it("sorts missing values first and present values in the natural order", () => {
    const invalid = new Date(Number.NaN)
    expect([2, null, 0, NaN].sort(compareMissingFirst)).toEqual([null, NaN, 0, 2])
    expect(compareMissingFirst(invalid, new Date(0))).toBe(-1)
    expect(compareMissingFirst(new Date(1), new Date(0))).toBe(1)
    expect(compareMissingFirst(null, undefined)).toBe(0)
  })

  it("satisfies the comparator contract with missing values", () => {
    expectComparatorContract(compareMissingFirst, [-1, 0, 1n, 2, null, undefined, NaN])
  })
})
