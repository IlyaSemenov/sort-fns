# sort-fns

Composable, type-safe comparators for native `Array.prototype.sort()` and `toSorted()`.

```ts
import { by, chain, desc } from "sort-fns"

users.sort(by("id"))
users.toSorted(chain(by("country"), by("name", collator), desc("createdAt")))
```

A handwritten comparator such as `(a, b) => (a.id < b.id ? -1 : 1)` is verbose and wrong for equal values.
sort-fns creates correct comparators from keys and selectors and infers their types from the array.
They compare values in the natural order, with an `Intl.Collator`, or with any comparator.
Combine them with handwritten comparators and pass them to the native, stable `sort()` and `toSorted()`.

## Install

```sh
npm install sort-fns
```

sort-fns runs on Node.js 24 or newer and Bun 1.4 or newer.
The package is published as ESM only and has no dependencies.

The type definitions require TypeScript 6.0 or newer.

## Sort by a key

Pass `by` or `desc` with a key to `sort()` or `toSorted()`:

```ts
import { by, desc } from "sort-fns"

users.sort(by("id"))
users.toSorted(by("name"))
users.toSorted(desc("createdAt"))
```

`by` sorts in ascending order and `desc` in descending order.
TypeScript autocompletes the keys of the array items and rejects keys that the items do not have.
Items with equal values keep their order, as native sorting is stable.

Without a comparator, values compare in their natural order:

- numbers and bigints numerically;
- strings by UTF-16 code units, so `"a"` sorts before `"b"`, `"B"` before `"a"`, and `"ä"` after `"z"`; [compare with `Intl.Collator`](#compare-with-a-custom-comparator) for the rules of a language;
- `false` before `true`;
- dates chronologically.

To sort values of other types, such as objects, pass a [custom comparator](#compare-with-a-custom-comparator): TypeScript requires one.

## Sort by a computed value

Pass a selector instead of a key:

```ts
users.toSorted(by(user => user.profile.name))
users.toSorted(desc(user => user.posts.length))
```

The selector runs for both items of every comparison, about 17 times per item when sorting 1,000 items, so keep it cheap.
Compute outside the selector what does not depend on the item, and compute an expensive value once per item before sorting:

```ts
const sorted = users
  .map(user => ({ user, score: computeScore(user) }))
  .sort(desc("score"))
  .map(entry => entry.user)
```

## Compare with a custom comparator

Pass a comparator after the key or selector.
For locale-aware string sorting, pass an `Intl.Collator`:

```ts
const collator = new Intl.Collator("de", { numeric: true })

users.toSorted(by("label", collator))
users.toSorted(desc("label", collator))
users.toSorted(by(user => user.profile.name, collator))
users.toSorted(by("price", (a, b) => a.comparedTo(b)))
```

Create the collator once and reuse it: creating one is much slower than comparing with it.
The collator works as [options](#place-missing-values) with its `compare` method, so it compares only present strings, and missing values take their default place.

A comparator function may return any negative or positive number, not only `-1` and `1`.
A function passed directly, including `collator.compare`, receives all values, so it must accept `null` and `undefined` if they can occur.
To compare only present values, pass the function [with options](#place-missing-values).

## Sort by several criteria

Combine comparators with `chain`: it returns the result of the first comparator that finds the items different.

```ts
import { by, chain, desc } from "sort-fns"

users.toSorted(chain(by("country"), by("label", collator), desc("createdAt"), by("id")))
```

`chain` accepts any comparators, including handwritten ones:

```ts
users.toSorted(chain(comparePriority, compareAvailability, by("id")))
```

## Place missing values

`null`, `undefined`, `NaN`, and invalid dates are missing values: they are equal to each other and greater than any other value.
So `by` sorts them last, and `desc` first.

To place them regardless of the direction, pass the `nulls` option:

```ts
users.toSorted(by("name", { nulls: "first" }))
users.toSorted(desc("score", { nulls: "last" }))
```

Pass a custom comparator as the `compare` option to compare only present values:

```ts
users.toSorted(by("label", { compare: collator.compare, nulls: "first" }))
```

## Reuse comparators

When TypeScript cannot infer the item type, such as for a comparator created outside of `sort()`, the comparator accepts any items that have its keys with values of the compared types:

```ts
const byName = by("name", collator) // Comparator<{ name: string }>
const byNameThenId = chain(byName, by("id")) // Comparator<{ name: string } & { id: Comparable }>

users.sort(byNameThenId)
teams.sort(byNameThenId)
```

Without an item type, pass a literal key, such as `"name"`, or a union of literal keys, rather than any `string`; the items must have the key.
For an optional key, for a nullable key with a comparator of present values, or to bind a comparator to an item type, annotate it with `Comparator`:

```ts
import { desc, type Comparator } from "sort-fns"

const byScore: Comparator<User> = desc("score", { compare: (a, b) => a - b, nulls: "last" })
```

Annotate rather than pass a type argument: `by<User>("id")` does not compile, because TypeScript cannot infer the key type alongside an explicit item type.

## Compare and reverse values

`compare` is the natural order of `by` as a standalone comparator:

```ts
import { compare, reverse } from "sort-fns"

numbers.sort(compare) // Numerically, unlike sort() without a comparator.
```

`reverse` reverses any comparator:

```ts
users.sort(reverse(comparePriority))
```

Native `sort()` and `toSorted()` always place `undefined` array items last, even with `reverse(compare)`.
For `undefined` values of a key, `desc` places them first by default.

## API

### Functions

- `by(key, compare?)`, `by(select, compare?)`: creates a comparator in ascending order by the value of `key` or of `select(item)`, compared with `compare` or in the natural order.
- `by(key, options)`, `by(select, options)`: the same with options, such as an `Intl.Collator`:
  - `compare`: compares present values, by default in the natural order;
  - `nulls`: `"first"` or `"last"`, places missing values regardless of the direction; by default, they are greater than any present value.
- `desc(...)`: the same as `by`, in descending order.
- `chain(...comparators)`: creates a comparator that returns the first non-zero result of `comparators`, or zero without them.
- `reverse(comparator)`: creates a comparator in the opposite order.
- `compare(a, b)`: compares two values in the natural order.

### Types

- `Comparator<T>`: the type of comparators, `(a: T, b: T) => number`.
- `Comparable`: the values that `compare` supports: `string | number | bigint | boolean | Date | null | undefined`.
- `ByOptions<V>`: the options of `by` and `desc` for values of type `V`.
- `Nulls`: the values of the `nulls` option, `"first" | "last"`.

## Semantics

- Every comparator returns zero for equal values and satisfies the comparator contract of `sort()` when the present values of each criterion have one type, as long as the custom comparators do.
- Comparators read the keys of the items and never change them.
- A missing property is a missing value, like `undefined`; falsy values such as `0`, `false`, and `""` are present.
- Missing values combine with values of any type, and numbers with bigints compare exactly.
  Sort keys that mix other types, such as strings and numbers, with a custom comparator.
  The natural order compares them with the JavaScript `<` and `>` operators, which can produce an inconsistent order, such as for `"10"`, `9`, and `"9"`, so the result can depend on the order of the input.
- `desc` reverses any custom comparator, whatever numbers it returns.

## Performance

Median time of `toSorted()` on 1,000 items in Node.js 26 on Linux, on one core of Intel Core i7-7700: a handwritten comparator, and the libraries relative to it (lower is better):

| Scenario             | Handwritten | sort-fns | es-toolkit | @thi.ng/compare | thenby |
| -------------------- | ----------: | -------: | ---------: | --------------: | -----: |
| Numbers              |    176.1 µs |    1.27× |      1.59× |           1.09× |  1.25× |
| Strings              |    272.1 µs |    1.07× |      1.19× |           1.14× |  1.09× |
| Dates                |    215.0 µs |    1.28× |      8.79× |           8.04× |  8.05× |
| Three keys with ties |    303.0 µs |    2.54× |      2.66× |           2.43× |  4.03× |
| Selector             |    184.1 µs |    1.05× |      1.30× |           1.08× |  1.06× |
| Descending           |    173.5 µs |    1.13× |      1.47× |           1.11× |  1.22× |
| Numbers with `null`  |    151.9 µs |    1.22× |      1.48× |               — |      — |
| `collator.compare`   |     1.17 ms |    0.96× |          — |           0.92× |  0.95× |

Creating a comparator takes tens of nanoseconds, so creating it in place, as in `users.toSorted(by("id"))`, costs nothing noticeable.

## Alternatives

- [es-toolkit](https://es-toolkit.dev) `sortBy` and `orderBy` sort a copy of an array by keys and selectors, and also place `null`, `undefined`, and `NaN` last in ascending order and first in descending order, though ranked among themselves.
  They accept no custom comparators, such as `Intl.Collator`.
- [@thi.ng/compare](https://thi.ng/compare) `compareByKey` and `composeComparators` are close to `by` and `chain`, with custom comparators.
  It sorts `null` and `undefined` first and compares dates with `<`; a comparator created outside of a `sort()` call needs an explicit item type.
- [thenby](https://github.com/Teun/thenBy.js) chains comparators fluently with `firstBy(...).thenBy(...)`.
  It tells selectors from comparators by `Function.length` and compares falsy property values, such as `null`, `0`, and `false`, as empty strings.
