# by and desc without asc

`by` creates a comparator in ascending order and `desc` in descending order, and the package exports no `asc`:

```ts
users.sort(by("name"))
users.toSorted(chain(desc("likesCount"), by("id")))
```

`by` names the most common sort, by one key in ascending order, without a direction.
With a custom comparator, `by` applies the order of the comparator and `desc` reverses it, whatever that order is, as in `by("priority", urgentFirst)`.

The alternatives:

- An alias `asc` of `by` makes the directions of a mixed chain easier to scan, as in `chain(desc("likesCount"), asc("id"))`.
  But it gives two ways to write every ascending comparator, and the package cannot enforce either, so the code of one application would likely mix them.
  A convention that keeps `asc` for chains of mixed directions renames the comparators of a chain when it gets its first descending one.
  Users who prefer the pair rename the import in their code: `import { by as asc } from "sort-fns"`.
- The pair `asc` and `desc` without `by` is symmetric and leaves one way to write a comparator.
  But `asc("priority", urgentFirst)` calls the order of an arbitrary comparator ascending, the most common sort reads as `users.sort(asc("name"))`, and the rename breaks the published API.

Revisit the alias when users regularly import `by` as `asc`.
