import { describe, expect, it, mock } from "bun:test"

import { by, desc } from "./by"
import { compare } from "./compare"
import { expectComparatorContract } from "./testing"

interface User {
  id: number
  name: string
  createdAt: Date
  score: number | null
  active: boolean
  profile: { label: string }
}

function user(id: number, fields: Partial<User> = {}): User {
  return {
    id,
    name: `user ${id}`,
    createdAt: new Date(id * 1000),
    score: id,
    active: true,
    profile: { label: `${id}` },
    ...fields,
  }
}

const ids = (sorted: { id: number }[]) => sorted.map(item => item.id)

describe("by", () => {
  it("sorts by a key in ascending order", () => {
    const users = [user(3), user(1), user(2)]
    expect(ids(users.toSorted(by("id")))).toEqual([1, 2, 3])
    expect(ids(users.toSorted(by("name")))).toEqual([1, 2, 3])
    expect(ids(users.toSorted(by("createdAt")))).toEqual([1, 2, 3])
  })

  it("sorts in place with sort()", () => {
    const users = [user(2), user(1)]
    users.sort(by("id"))
    expect(ids(users)).toEqual([1, 2])
  })

  it("keeps the order of items with equal values", () => {
    const users = [
      user(1, { name: "b" }),
      user(2, { name: "a" }),
      user(3, { name: "b" }),
      user(4, { name: "a" }),
    ]
    expect(ids(users.toSorted(by("name")))).toEqual([2, 4, 1, 3])
  })

  it("keeps falsy values apart from missing values", () => {
    const users = [
      user(1, { score: null }),
      user(2, { score: 1 }),
      user(3, { score: 0 }),
      user(4, { score: -1 }),
    ]
    expect(ids(users.toSorted(by("score")))).toEqual([4, 3, 2, 1])
    expect(ids([user(1, { name: "a" }), user(2, { name: "" })].toSorted(by("name")))).toEqual([
      2, 1,
    ])
    expect(
      ids([user(1, { active: true }), user(2, { active: false })].toSorted(by("active"))),
    ).toEqual([2, 1])
  })

  it("treats a missing property as a missing value", () => {
    const items: { id: number; name?: string }[] = [
      { id: 1 },
      { id: 2, name: "b" },
      { id: 3, name: "" },
    ]
    expect(ids(items.toSorted(by("name")))).toEqual([3, 2, 1])
  })

  it("sorts by numeric and symbol keys", () => {
    const tuples: [number, string][] = [
      [2, "b"],
      [1, "a"],
    ]
    expect(tuples.toSorted(by(0))).toEqual([
      [1, "a"],
      [2, "b"],
    ])
    const key = Symbol("key")
    expect(
      ids(
        [
          { id: 1, [key]: 2 },
          { id: 2, [key]: 1 },
        ].toSorted(by(key)),
      ),
    ).toEqual([2, 1])
  })

  it("sorts by the value of a selector", () => {
    const users = [user(1, { profile: { label: "b" } }), user(2, { profile: { label: "a" } })]
    expect(ids(users.toSorted(by(item => item.profile.label)))).toEqual([2, 1])
  })

  it("compares values with a custom comparator", () => {
    const sv = new Intl.Collator("sv").compare
    const en = new Intl.Collator("en").compare
    const users = [
      user(1, { name: "ä" }),
      user(2, { name: "z" }),
      user(3, { name: "a" }),
      user(4, { name: "B" }),
    ]
    expect(ids(users.toSorted(by("name", sv)))).toEqual([3, 4, 2, 1])
    expect(ids(users.toSorted(by(item => item.name, sv)))).toEqual([3, 4, 2, 1])
    expect(ids(users.toSorted(by("name", en)))).toEqual([3, 1, 4, 2])
    expect(ids(users.toSorted(by("name")))).toEqual([4, 3, 2, 1])
  })

  it("compares present values with an Intl.Collator", () => {
    const collator = new Intl.Collator("de", { numeric: true })
    // A collator that received null would compare it as "null", which sorts before these labels.
    const users = [user(1, { name: "z10" }), user(2), user(3, { name: "z9" })]
    const label = (item: User) => (item.id === 2 ? null : item.name)
    expect(ids(users.toSorted(by(label, collator)))).toEqual([3, 1, 2])
    expect(ids(users.toSorted(desc(label, collator)))).toEqual([2, 1, 3])
    expect(ids(users.toSorted(by("name", collator)))).toEqual([2, 3, 1])
  })

  it("accepts comparator results of any magnitude", () => {
    const users = [user(1, { score: 30 }), user(2, { score: 10 }), user(3, { score: 20 })]
    expect(ids(users.toSorted(by("score", (a, b) => (a ?? 0) - (b ?? 0))))).toEqual([2, 3, 1])
  })

  it("compares non-primitive values with a custom comparator", () => {
    const users = [user(1, { profile: { label: "b" } }), user(2, { profile: { label: "a" } })]
    expect(ids(users.toSorted(by("profile", (a, b) => compare(a.label, b.label))))).toEqual([2, 1])
  })

  it("passes missing values to a custom comparator", () => {
    const comparator = mock((a: number | null, b: number | null) => compare(a, b))
    by("score", comparator)(user(1), user(2, { score: null }))
    expect(comparator).toHaveBeenCalledWith(1, null)
  })

  it("does not change the compared objects", () => {
    const users = [user(2), user(1)].map(item => Object.freeze(item))
    expect(ids(users.toSorted(by("id")))).toEqual([1, 2])
    expect(ids(users.toSorted(by("score", { nulls: "first" })))).toEqual([1, 2])
  })

  it("satisfies the comparator contract", () => {
    const users = [
      user(1),
      user(2, { score: null }),
      user(3, { score: 1 }),
      user(4, { score: NaN }),
      user(5, { score: -1 }),
    ]
    expectComparatorContract(by("score"), users)
    expectComparatorContract(desc("score"), users)
    expectComparatorContract(by("score", { nulls: "first" }), users)
    expectComparatorContract(desc("score", { nulls: "last" }), users)
  })
})

describe("desc", () => {
  it("sorts in descending order", () => {
    const users = [user(1), user(3), user(2)]
    expect(ids(users.toSorted(desc("id")))).toEqual([3, 2, 1])
    expect(ids(users.toSorted(desc("createdAt")))).toEqual([3, 2, 1])
    expect(ids(users.toSorted(desc(item => item.name)))).toEqual([3, 2, 1])
  })

  it("keeps the order of items with equal values", () => {
    const users = [
      user(1, { name: "a" }),
      user(2, { name: "b" }),
      user(3, { name: "a" }),
      user(4, { name: "b" }),
    ]
    expect(ids(users.toSorted(desc("name")))).toEqual([2, 4, 1, 3])
  })

  it("reverses a custom comparator", () => {
    const sv = new Intl.Collator("sv", { numeric: true }).compare
    const users = [
      user(1, { name: "ä" }),
      user(2, { name: "z" }),
      user(3, { name: "a" }),
      user(4, { name: "B" }),
    ]
    expect(ids(users.toSorted(desc("name", sv)))).toEqual([1, 2, 4, 3])
    const files = [user(1, { name: "file9" }), user(2, { name: "file10" })]
    expect(ids(files.toSorted(desc("name", sv)))).toEqual([2, 1])
    expect(ids(users.toSorted(desc("id", (a, b) => (a - b) * 10)))).toEqual([4, 3, 2, 1])
  })

  it("sorts missing values first", () => {
    const users = [user(1), user(2, { score: null }), user(3)]
    expect(ids(users.toSorted(desc("score")))).toEqual([2, 3, 1])
  })
})

describe("nulls", () => {
  const users = [
    user(1, { score: 1 }),
    user(2, { score: null }),
    user(3, { score: 3 }),
    user(4, { score: NaN }),
    user(5, { score: 2 }),
  ]

  it("places missing values regardless of the direction", () => {
    expect(ids(users.toSorted(by("score", { nulls: "last" })))).toEqual([1, 5, 3, 2, 4])
    expect(ids(users.toSorted(by("score", { nulls: "first" })))).toEqual([2, 4, 1, 5, 3])
    expect(ids(users.toSorted(desc("score", { nulls: "last" })))).toEqual([3, 5, 1, 2, 4])
    expect(ids(users.toSorted(desc("score", { nulls: "first" })))).toEqual([2, 4, 3, 5, 1])
    expect(ids(users.toSorted(by("score", { compare, nulls: "first" })))).toEqual([2, 4, 1, 5, 3])
  })

  it("places missing values by the direction by default", () => {
    expect(ids(users.toSorted(by("score", {})))).toEqual([1, 5, 3, 2, 4])
    expect(ids(users.toSorted(desc("score", {})))).toEqual([2, 4, 3, 5, 1])
  })

  it("passes only present values to the comparator", () => {
    const comparator = mock((a: number, b: number) => b - a)
    expect(ids(users.toSorted(desc("score", { compare: comparator, nulls: "last" })))).toEqual([
      1, 5, 3, 2, 4,
    ])
    expect(comparator).toHaveBeenCalled()
    for (const [a, b] of comparator.mock.calls) {
      expect([a, b]).not.toContain(null)
      expect([a, b]).not.toContain(NaN)
    }
  })

  it("treats an invalid date as a missing value", () => {
    const dates = [user(1), user(2, { createdAt: new Date(Number.NaN) }), user(3)]
    expect(ids(dates.toSorted(desc("createdAt", { nulls: "last" })))).toEqual([3, 1, 2])
    expect(
      ids(
        dates.toSorted(
          by("createdAt", { compare: (a, b) => a.getTime() - b.getTime(), nulls: "first" }),
        ),
      ),
    ).toEqual([2, 1, 3])
  })

  it("places missing values of a selector", () => {
    expect(ids(users.toSorted(by(item => item.score, { nulls: "first" })))).toEqual([2, 4, 1, 5, 3])
    expect(
      ids(users.toSorted(desc(item => item.score, { compare: (a, b) => a - b, nulls: "last" }))),
    ).toEqual([3, 5, 1, 2, 4])
  })
})
