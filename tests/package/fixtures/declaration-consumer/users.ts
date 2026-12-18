// Uses the modules of the consumer through their emitted declarations; each checked call stays on one line, where every version of TypeScript reports its error.

import { byId, byName, byNameThenId, byScore, sortUsers, type User } from "../declarations/users.js"

declare const users: User[]

users.sort(byId)
users.sort(byName)
users.sort(byNameThenId)
const sorted: User[] = sortUsers(users)
void sorted

// @ts-expect-error The items have no name.
byName({}, {})

// @ts-expect-error The items have no id.
byNameThenId({ name: "a" }, { name: "b" })

// @ts-expect-error The items have no score.
byScore({}, {})
