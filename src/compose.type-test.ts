import { expectTypeOf } from "bun:test"

import { by, type ByOptions, desc } from "./by"
import type { Comparable, Comparator } from "./compare"
import { chain, reverse } from "./compose"

interface User {
  id: number
  name: string
  createdAt: Date
  priority: number
}

declare const users: User[]
const sv = new Intl.Collator("sv").compare
declare const comparePriority: Comparator<User>

// Comparators in context
users.sort(chain(by("name", sv), desc("createdAt"), by("id")))
users.sort(chain(comparePriority, by("id")))
users.sort(
  chain(
    (a, b) => a.priority - b.priority,
    by(user => user.name, sv),
  ),
)
users.sort(reverse(comparePriority))
users.sort(reverse(by("id")))
users.sort(chain(reverse(by("name", sv)), by("id")))

// Composed comparator types
const byNameThenId: Comparator<User> = chain(by("name", sv), by("id"))
users.sort(byNameThenId)
expectTypeOf(chain(comparePriority, by("id"))).toEqualTypeOf<Comparator<User>>()
expectTypeOf(reverse(comparePriority)).toEqualTypeOf<Comparator<User>>()
expectTypeOf(chain<User>(by("id"), by("name"))).toEqualTypeOf<Comparator<User>>()

// Standalone chains
const byNameThenDate = chain(by("name", sv), desc("createdAt"))
expectTypeOf(byNameThenDate).toEqualTypeOf<
  Comparator<{ name: string } & { createdAt: Comparable }>
>()
users.sort(byNameThenDate)
const stringOptions: ByOptions<string> = { compare: sv }
const byIdThenName = chain(by("id"), by("name", stringOptions))
expectTypeOf(byIdThenName).toEqualTypeOf<Comparator<{ id: Comparable } & { name: string }>>()
users.sort(byIdThenName)
const byIdThenPriority = chain(by("id"), comparePriority)
users.sort(byIdThenPriority)

// @ts-expect-error The key does not exist.
users.sort(chain(by("name"), by("nonexistent")))

// @ts-expect-error The comparator compares strings, not numbers.
users.sort(chain(by("name"), by("id", sv)))

// @ts-expect-error The items have no name.
chain(by("id"), by("name"))({ id: 1 }, { id: 2 })

// @ts-expect-error The comparator compares numbers, not users.
users.sort(chain((a: number, b: number) => a - b))
