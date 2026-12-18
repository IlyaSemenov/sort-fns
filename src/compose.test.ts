import { describe, expect, it, mock } from "bun:test"

import { by, desc } from "./by"
import type { Comparator } from "./compare"
import { chain, reverse } from "./compose"

interface Row {
  id: number
  group: string
  rank: number
}

const rows: Row[] = [
  { id: 1, group: "b", rank: 2 },
  { id: 2, group: "a", rank: 2 },
  { id: 3, group: "b", rank: 1 },
  { id: 4, group: "a", rank: 2 },
  { id: 5, group: "a", rank: 1 },
]

const ids = (sorted: Row[]) => sorted.map(row => row.id)

describe("chain", () => {
  it("breaks ties with the next comparators in order", () => {
    expect(ids(rows.toSorted(chain(by("group"), by("rank"))))).toEqual([5, 2, 4, 3, 1])
    expect(ids(rows.toSorted(chain(by("group"), desc("rank"), desc("id"))))).toEqual([
      4, 2, 5, 1, 3,
    ])
  })

  it("composes native comparators", () => {
    const byRank: Comparator<Row> = (a, b) => (a.rank - b.rank) * 100
    expect(ids(rows.toSorted(chain(byRank, (a, b) => b.id - a.id)))).toEqual([5, 3, 4, 2, 1])
  })

  it("stops at the first non-zero result", () => {
    const next = mock((_a: Row, _b: Row) => 0)
    chain<Row>(() => -5, next)(rows[0]!, rows[1]!)
    expect(next).not.toHaveBeenCalled()
  })

  it("tries more than three comparators in order", () => {
    const calls: number[] = []
    const record = (index: number, result: number) => () => {
      calls.push(index)
      return result
    }
    const comparator = chain<Row>(
      record(1, 0),
      record(2, 0),
      record(3, 0),
      record(4, -7),
      record(5, 1),
    )
    expect(comparator(rows[0]!, rows[1]!)).toBe(-7)
    expect(calls).toEqual([1, 2, 3, 4])
    expect(
      chain<Row>(record(1, 0), record(2, 0), record(3, 0), record(4, 0))(rows[0]!, rows[1]!),
    ).toBe(0)
  })

  it("keeps the order of items that all comparators find equal", () => {
    expect(
      ids(
        rows.toSorted(
          chain(
            () => 0,
            () => 0,
          ),
        ),
      ),
    ).toEqual([1, 2, 3, 4, 5])
  })

  it("returns a single comparator as is", () => {
    const comparator = by<Row, "id">("id")
    expect(chain(comparator)).toBe(comparator)
  })

  it("finds all items equal without comparators", () => {
    expect(chain()(1, 2)).toBe(0)
  })
})

describe("reverse", () => {
  it("reverses the order", () => {
    expect([1, 3, 2].sort(reverse((a, b) => a - b))).toEqual([3, 2, 1])
  })

  it("keeps zero for equal values", () => {
    expect(reverse<number>(() => 0)(1, 2)).toBe(0)
  })

  it("reverses results of any magnitude", () => {
    expect(reverse<number>((a, b) => (a - b) * 1000)(1, 2)).toBe(1000)
  })
})
