// Generates the benchmark items deterministically from a seed.

/**
 * An item of the benchmark arrays, with a field for each scenario.
 */
export interface Item {
  id: number
  uid: string
  name: string
  createdAt: Date
  country: string
  city: string
  score: number | null
  profile: { rank: number }
}

/**
 * Creates a pseudo-random number generator (mulberry32) that returns numbers in [0, 1).
 */
function createRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const syllables = [
  "al",
  "be",
  "ca",
  "dö",
  "är",
  "ef",
  "gå",
  "hi",
  "Ön",
  "Ja",
  "ké",
  "lu",
  "mo",
  "ny",
]
const countries = ["SE", "DE", "FR", "US", "JP", "BR", "IN", "NG"]

/**
 * Creates `size` items in random order: a unique `id`, a random `uid` of a fixed length, names with accented letters, `country` and `city` with frequent ties, and `score` with about 30% of `null`.
 */
export function createItems(size: number, seed = 1): Item[] {
  const random = createRandom(seed)
  const int = (max: number) => Math.floor(random() * max)
  const ids = Array.from({ length: size }, (_, index) => index)
  for (let index = size - 1; index > 0; index--) {
    const other = int(index + 1)
    ;[ids[index], ids[other]] = [ids[other]!, ids[index]!]
  }
  return ids.map(id => ({
    id,
    uid: (int(2 ** 30) * 2 ** 20 + int(2 ** 20)).toString(36).padStart(10, "0"),
    name: Array.from({ length: 2 + int(3) }, () => syllables[int(syllables.length)]).join(""),
    createdAt: new Date(Date.UTC(2020, 0, 1) + int(5 * 365 * 24 * 3600) * 1000),
    country: countries[int(countries.length)]!,
    city: `city-${int(40)}`,
    score: random() < 0.3 ? null : int(100),
    profile: { rank: int(1000) },
  }))
}
