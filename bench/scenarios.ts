// The benchmark scenarios: an equivalent sort with each library, run as `toSorted()` semantics on an unchanged input.

import {
  compare as thingCompare,
  compareByKey,
  compareByKeys3,
  reverse as thingReverse,
} from "@thi.ng/compare"
import { orderBy, sortBy } from "es-toolkit"
import { by, chain, desc } from "sort-fns"
import { firstBy } from "thenby"

import type { Item } from "./data.ts"

/**
 * A compared library; `native` is a handwritten comparator.
 */
export type Library = "native" | "sort-fns" | "es-toolkit" | "@thi.ng/compare" | "thenby"

/**
 * The libraries in the order of the result columns.
 */
export const libraries: Library[] = [
  "native",
  "sort-fns",
  "es-toolkit",
  "@thi.ng/compare",
  "thenby",
]

/**
 * A benchmark scenario with equivalent sorts from the libraries that support it without normalizing values by hand.
 */
export interface Scenario {
  name: string
  sorts: Partial<Record<Library, (items: Item[]) => Item[]>>
}

const collator = new Intl.Collator("sv").compare

/**
 * Creates the sort of a comparator with `toSorted()`.
 */
function withComparator(comparator: (a: Item, b: Item) => number): (items: Item[]) => Item[] {
  return items => items.toSorted(comparator)
}

/**
 * The benchmark scenarios in the order of the result rows.
 */
export const scenarios: Scenario[] = [
  {
    name: "number",
    sorts: {
      native: withComparator((a, b) => a.id - b.id),
      "sort-fns": withComparator(by("id")),
      "es-toolkit": items => sortBy(items, ["id"]),
      "@thi.ng/compare": withComparator(compareByKey("id")),
      thenby: withComparator(firstBy("id")),
    },
  },
  {
    name: "string",
    sorts: {
      native: withComparator((a, b) => (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0)),
      "sort-fns": withComparator(by("uid")),
      "es-toolkit": items => sortBy(items, ["uid"]),
      "@thi.ng/compare": withComparator(compareByKey("uid")),
      thenby: withComparator(firstBy("uid")),
    },
  },
  {
    name: "date",
    sorts: {
      native: withComparator((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
      "sort-fns": withComparator(by("createdAt")),
      "es-toolkit": items => sortBy(items, ["createdAt"]),
      "@thi.ng/compare": withComparator(compareByKey("createdAt")),
      thenby: withComparator(firstBy("createdAt")),
    },
  },
  {
    name: "multiple keys",
    sorts: {
      native: withComparator((a, b) =>
        a.country < b.country
          ? -1
          : a.country > b.country
            ? 1
            : a.city < b.city
              ? -1
              : a.city > b.city
                ? 1
                : b.id - a.id,
      ),
      "sort-fns": withComparator(chain(by("country"), by("city"), desc("id"))),
      "es-toolkit": items => orderBy(items, ["country", "city", "id"], ["asc", "asc", "desc"]),
      "@thi.ng/compare": withComparator(
        compareByKeys3(
          "country",
          "city",
          "id",
          thingCompare,
          thingCompare,
          thingReverse(thingCompare),
        ),
      ),
      thenby: withComparator(firstBy("country").thenBy("city").thenBy("id", -1)),
    },
  },
  {
    name: "selector",
    sorts: {
      native: withComparator((a, b) => a.profile.rank - b.profile.rank),
      "sort-fns": withComparator(by(item => item.profile.rank)),
      "es-toolkit": items => sortBy(items, [item => item.profile.rank]),
      "@thi.ng/compare": withComparator(compareByKey((item: Item) => item.profile.rank)),
      thenby: withComparator(firstBy((item: Item) => item.profile.rank)),
    },
  },
  {
    name: "descending",
    sorts: {
      native: withComparator((a, b) => b.id - a.id),
      "sort-fns": withComparator(desc("id")),
      "es-toolkit": items => orderBy(items, ["id"], ["desc"]),
      "@thi.ng/compare": withComparator(compareByKey("id", thingReverse(thingCompare))),
      thenby: withComparator(firstBy("id", -1)),
    },
  },
  {
    // By a key, @thi.ng/compare sorts null first, and thenby compares it as an empty string, equal to 0.
    name: "nullable",
    sorts: {
      native: withComparator((a, b) =>
        a.score === null ? (b.score === null ? 0 : 1) : b.score === null ? -1 : a.score - b.score,
      ),
      "sort-fns": withComparator(by("score")),
      "es-toolkit": items => sortBy(items, ["score"]),
    },
  },
  {
    // es-toolkit takes no custom comparators.
    name: "locale",
    sorts: {
      native: withComparator((a, b) => collator(a.name, b.name)),
      "sort-fns": withComparator(by("name", collator)),
      "@thi.ng/compare": withComparator(compareByKey("name", collator)),
      thenby: withComparator(firstBy("name", { cmp: collator })),
    },
  },
]
