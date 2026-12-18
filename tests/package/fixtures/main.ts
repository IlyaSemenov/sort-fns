import { sortUsers } from "./users.ts"

const users = [
  { id: 1, name: "ä", score: 1 },
  { id: 2, name: "z", score: null },
  { id: 3, name: "a", score: 2 },
  { id: 4, name: "z", score: 3 },
  { id: 5, name: "a", score: 2 },
]

console.log(JSON.stringify({ ids: sortUsers(users).map(user => user.id) }))
