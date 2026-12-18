# Placement of missing values as an option

`by` and `desc` take the placement of missing values as the `nulls` option, which keeps it independent of the direction:

```ts
users.toSorted(desc("score", { nulls: "last" }))
users.toSorted(by("label", { compare: sv, nulls: "last" }))
```

With options, the custom comparator receives only present values, so it can be typed for them, such as `Intl.Collator.compare` for `string | null` values.

The alternatives:

- A composable helper, such as `by("score", nullsLast(compare))`, needs no options.
  But `desc` reverses the comparator it receives, so `desc("score", nullsLast(compare))` would sort missing values first; the helper cannot stay independent of the direction that is applied outside of it.
- Missing values always last, regardless of the direction, would need no option to keep rows without a value at the bottom in both directions.
  But then `desc` would no longer be the exact reverse of `by`, unlike `reverse(by(...))`, and SQL and es-toolkit place them by the direction too.
