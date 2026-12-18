# Selectors run on every comparison

`by` and `desc` call the selector for both items of every comparison, and the package has no way to compute the value of a selector once per item:

```ts
users.toSorted(desc(user => computeScore(user)))
```

For an expensive selector, users compute the values themselves before sorting, as the README shows:

```ts
users
  .map(user => ({ user, score: computeScore(user) }))
  .sort(desc("score"))
  .map(entry => entry.user)
```

A comparator receives pairs of items and never learns where a sort starts or ends, so only the code that owns the sort can keep the values for exactly its duration.

## Measurements

A sort of the shuffled items of `bench/data.ts` calls the selector 17,238 times for 1,000 items and 239,858 times for 10,000 items; a sort of already sorted items calls it 1,998 and 19,998 times.
In a `chain`, the selector of a later comparator runs only for the items that the earlier comparators find equal: never after a unique first key, and about two thirds as often as the first selector after a first key of eight values.

The time of `toSorted(by(select))` relative to the sort of precomputed values above, including the two `map()` calls, on shuffled items:

| Selector                           |    10 |   100 | 1,000 | 10,000 |
| ---------------------------------- | ----: | ----: | ----: | -----: |
| Property of a nested object        | 0.84× | 0.93× | 1.01× |  1.08× |
| `Map` lookup                       | 1.13× | 1.73× | 1.49× |  1.50× |
| `Object.keys(views).indexOf(kind)` | 1.88× | 3.10× | 2.50× |  2.41× |
| `Map` lookup and a new object      | 1.45× | 2.02× | 2.74× |  3.05× |

On already sorted items, the same ratios are 0.6–1.2×.
The ratios are medians in Node.js 26 on Apple M3 Pro, with each selector in a process of its own.
When a comparator by another selector sorts in the same process, the direct sort by a property of a nested object is about 1.6× slower than the precomputed one for 1,000 items; the likely cause is the type feedback that the selector calls of `createComparator` share.

For 1,000 items, the direct sort with the most expensive of these selectors takes a fraction of a millisecond longer, and for 10,000 items a few milliseconds.

## Alternatives

- A memoizing selector, as a wrapper `by(cached(select))` or an option `by(select, { cache: true })`, keeps the comparator API.
  But its cache outlives the sort: a comparator that is created once and reused returns stale values after an item or a value that the selector captures changes, and the result depends on whether the user keeps the comparator in a variable.
  With a new `Map` for every sort, it is 2–3× slower than the sort of precomputed values, and slower than the direct sort for the two cheaper selectors.
  A generic wrapper also loses the contextual type of the item: in `users.sort(by(cached(user => user.id)))`, `user` is `unknown`.
- A cache of the last item of each argument inside `by` needs no API.
  It can save at most half of the calls, which is an estimate rather than a measurement, and it returns a stale value in the same way.
- A function that sorts the array itself, such as `sortedBy(users, computeScore, reverse(compare))`, computes every value once, as lodash `sortBy` and Rust `sort_by_cached_key` do.
  But it is not a comparator for native `sort()`, so it needs its own way to take directions, several criteria, and custom comparators, or a comparator of the computed values; it computes the values of later criteria that `chain` would never request; and it replaces only the two `map()` calls of the explicit form.

Revisit the sorting function if users keep asking for it or get the explicit form wrong.
