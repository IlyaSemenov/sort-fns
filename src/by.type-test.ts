import { expectTypeOf } from "bun:test"

import { by, type ByOptions, desc } from "./by"
import type { Comparable, Comparator } from "./compare"
import { chain } from "./compose"

interface User {
  id: number
  name: string
  nickname?: string
  createdAt: Date
  score: number | null
  profile: {
    label: string
  }
}

declare const users: User[]
const sv = new Intl.Collator("sv").compare
const collator = new Intl.Collator("sv")
const subtract = (a: number, b: number) => a - b

// Keys in context
users.sort(by("id"))
users.sort(by("name"))
users.sort(by("nickname"))
users.sort(by("createdAt"))
users.sort(by("score"))
users.sort(desc("createdAt"))
users.toSorted(by("id"))
void ([] as readonly User[]).toSorted(by("id"))

// Custom comparators in context
users.sort(by("name", sv))
users.sort(desc("name", sv))
users.sort(by("createdAt", (a, b) => a.getTime() - b.getTime()))
users.sort(by("profile", (a, b) => sv(a.label, b.label)))

// Options in context
users.sort(by("score", { nulls: "last" }))
users.sort(desc("score", { nulls: "last" }))
users.sort(by("score", { compare: (a, b) => a - b, nulls: "first" }))
users.sort(by("nickname", { compare: sv, nulls: "last" }))
users.sort(by("profile", { compare: (a, b) => sv(a.label, b.label), nulls: "last" }))

// An Intl.Collator as options
users.sort(by("name", collator))
users.sort(by("nickname", collator))
users.sort(desc("nickname", collator))
users.sort(by(user => user.nickname, collator))

// Selectors in context
users.sort(by(user => user.profile.label))
users.sort(by(user => user.profile.label, sv))
users.sort(desc(user => user.score, { nulls: "last" }))
users.sort(by(user => user.score, { compare: (a, b) => a - b }))
users.sort(
  by(
    user => user.profile,
    (a, b) => sv(a.label, b.label),
  ),
)

// Numeric keys
declare const pairs: [string, number][]
pairs.sort(by(1))
pairs.sort(by(0, sv))

// Standalone comparators
const byId = by("id")
expectTypeOf(byId).toEqualTypeOf<Comparator<{ id: Comparable }>>()
users.sort(byId)

const byName = by("name", sv)
expectTypeOf(byName).toEqualTypeOf<Comparator<{ name: string }>>()
users.sort(byName)

const byLength = by((value: string) => value.length)
expectTypeOf(byLength).toEqualTypeOf<Comparator<string>>()

const byNameWithCollator = by("name", collator)
expectTypeOf(byNameWithCollator).toEqualTypeOf<Comparator<{ name: string }>>()
users.sort(byNameWithCollator)

const byUserName: Comparator<User> = by("name", sv)
users.sort(byUserName)

// Options in variables
const numberOptions: ByOptions<number> = { compare: subtract }
users.sort(by("score", numberOptions))
users.sort(by(user => user.score, numberOptions))
const stringOptions: ByOptions<string> = { compare: sv }
users.sort(by("nickname", stringOptions))
users.sort(by(user => user.nickname, stringOptions))
const byNameWithOptions = by("name", stringOptions)
users.sort(byNameWithOptions)
const labelOptions = {
  compare: (a: { label: string }, b: { label: string }) => sv(a.label, b.label),
  nulls: "last",
} as const
const profileOptions: ByOptions<User["profile"]> = labelOptions
users.sort(by("profile", profileOptions))
users.sort(by(user => user.profile, profileOptions))
const scoreOptions: ByOptions<number | null> = { compare: subtract, nulls: "last" }
users.sort(by("score", scoreOptions))
users.sort(by(user => user.score, scoreOptions))

// The comparator type of a contextual call
expectTypeOf(chain<User>(by("id"))).toEqualTypeOf<Comparator<User>>()

// @ts-expect-error The key does not exist.
users.sort(by("nonexistent"))

// @ts-expect-error The comparator compares strings, not numbers.
users.sort(by("id", sv))

// @ts-expect-error The selected property does not exist.
users.sort(by(user => user.nonexistent))

// @ts-expect-error `compare` cannot compare objects.
users.sort(by("profile"))

// @ts-expect-error `compare` cannot compare objects.
users.sort(by(user => user.profile))

// @ts-expect-error The comparator does not accept `null`.
users.sort(by("score", subtract))

// @ts-expect-error The comparator does not accept `undefined`.
users.sort(by("nickname", sv))

// @ts-expect-error The comparator compares strings, not numbers.
users.sort(by("score", { compare: sv }))

// @ts-expect-error The collator compares strings, not numbers.
users.sort(by("id", collator))

// @ts-expect-error The comparator compares strings, not numbers.
users.sort(by(user => user.id, sv))

// @ts-expect-error The comparator does not accept `null`.
users.sort(by(user => user.score, subtract))

const localeOptions = {
  compare: (a: string, b: string) => a.localeCompare(b),
  nulls: "last",
} as const

// @ts-expect-error The comparator in the options compares strings, not numbers.
users.sort(by(user => user.id, localeOptions))

// @ts-expect-error The comparator in the options compares strings, not numbers.
users.sort(by(user => user.id, { ...localeOptions }))

// @ts-expect-error Options of values that `compare` cannot compare require a comparator.
const profileNulls: ByOptions<User["profile"]> = { nulls: "last" }
void profileNulls

// @ts-expect-error The placement is "first" or "last".
users.sort(by("score", { nulls: "end" }))

// @ts-expect-error A standalone comparator requires its key.
by("name", sv)({}, {})

const column: string = "name"

// @ts-expect-error A standalone comparator requires a known key, not any string.
users.map(({ name }) => ({ name })).sort(by(column, sv))

// @ts-expect-error Use a type annotation instead of a type argument.
by<User>("id")
