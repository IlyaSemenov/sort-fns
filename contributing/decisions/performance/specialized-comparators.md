# Specialized comparators

The comparators are closures created once per `by`, `desc`, and `chain` call, without code generation.
Several choices trade a few lines of code for speed in V8, measured with `bench/run.ts` on 1,000 items in Node.js 26:

- `compare` converts dates with `getTime()` before comparing: relational operators on `Date` objects made the date sort about 10× slower than a native comparator, and with `getTime()` it is about 1.5×.
- `compare` checks missing values before comparing, rather than comparing first and checking `null` after: comparing first was about 10% faster on numbers, but about 1.5× slower on keys with `null` values.
- `chain` of two or three comparators returns a closure that calls them directly, rather than a loop: on three keys with frequent ties, it is about 2.5× instead of 3× a native comparator.
- A comparator by a key with the default comparison calls `compare` directly, rather than through a variable: it makes a workload that mixes several comparators about 15% faster, while a single comparator gets no faster.
- `desc` swaps the arguments of the comparison rather than wrapping it in `reverse`, which saves a call per comparison.

The comparators that one function literal of `createComparator` creates share a feedback vector in V8, such as those of `by("id")` and `by("name")`, so their property access becomes megamorphic when an application sorts by several keys; a handwritten comparator stays monomorphic.
In Node.js 26, this makes a comparator by a key 2–3× slower in a mixed workload than a handwritten one, while comparators of other literals, such as those of `desc` and of custom comparators in the same benchmark, keep their speed.
The package does not generate code, such as with `new Function`, which could give each comparator a literal of its own.
