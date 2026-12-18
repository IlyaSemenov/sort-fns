// A consumer module of the package: its exported comparators have inferred types that come from the package, so that their declarations must name its types.

import { by, chain, desc } from "sort-fns"

export interface User {
  id: number
  name: string
  score: number | null
}

const sv = new Intl.Collator("sv").compare

export const byId = by("id")

export const byName = by("name", sv)

export const byScore = desc("score", { nulls: "last" })

export const byNameThenId = chain(byName, byId)

export function sortUsers(users: User[]) {
  return users.toSorted(chain(by("name", sv), desc("score", { nulls: "last" }), by("id")))
}
