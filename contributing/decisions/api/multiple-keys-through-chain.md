# Multiple keys through chain

Sorting by several keys composes one comparator per key with `chain`:

```ts
users.toSorted(chain(by("country"), by("city"), desc("createdAt")))
```

The alternatives:

- A shorthand `by("country", "city", "name")` is shorter for ascending keys.
  But the second argument of `by` would be a key or a comparator depending on its type, so `by("name", tieBreaker)` reads ambiguously; a direction applies to all keys, as in `desc("country", "city")`; and `by` and `desc` would need signatures for several keys, which make TypeScript errors of other calls longer.
- A shorthand that mixes keys and comparators, `by("country", desc("createdAt"), "id")`, conflicts with the comparator of values in `by("name", collator)`: in `by("country", desc("createdAt"))`, both are functions of two arguments in the second position, so neither their type nor `Function.length` tells which values to pass them.
- `chain` could accept keys besides comparators, as in `chain("country", desc("createdAt"))`, without ambiguity, because it takes no selectors.
  It would give two ways to write `by(key)` and complicate the type inference of `chain`.

Revisit the shorthand if multi-key sorts by ascending keys turn out to be most of the use.
