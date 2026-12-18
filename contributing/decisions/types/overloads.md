# Overloads of by and chain

`By`, the type of `by` and `desc`, has five call signatures in a fixed order: a key with the item type from the context, two for a key without a context (natural order, and a custom comparator or options), a selector with a comparator, and a selector without one.
`chain` has two: one with the item type from the context or shared by its comparators, and one that intersects the item types of standalone comparators, as in `chain(by("id"), by("name"))`.
The order and the shape of each signature are what TypeScript 6 and 7 need for the calls in `src/by.type-test.ts` and `src/compose.type-test.ts`:

- The key signatures precede the selector signatures: an earlier selector signature breaks the autocomplete of keys in `by("|")`, and a later key signature types the parameter of an inline selector as `any` before the selector signatures get it.
- A key signature in a context takes the comparator or options as one argument of a union type, not as separate overloads: TypeScript fixes the parameter types of an inline comparator by the first signature that it tries.
- The comparator argument of a key in a context is a conditional rest parameter, `ByArgument<T[K]>`, which is optional only for values that `compare` supports; `ByOptions<V>` requires `compare` when the present values fall outside `Comparable`, so typed options in a variable keep the rule.
- `NoInfer` keeps the comparator of a key from changing `T`; the selector signatures cannot use it, because `NoInfer` fixes the value type as `unknown` before the selector is checked.
- The selector signature with a comparator requires `compare` in options, so that options without it fail before the selector gets its type and the last signature types it.
- The standalone key signatures reject a key of a wide type, such as `string`: an object type without an index signature is assignable to `{ [key: string]: V }`, so `by(column)` with a mistyped column would compile.
- The standalone key signature with the natural order has no value type parameter: inferred from the context, such as a sibling in `chain`, it would take the type of another key.

The alternatives:

- A type argument for the item type, `by<User>("name", sv)`, would need the key and its comparator as a union of tuples per key, because TypeScript does not infer the remaining type arguments.
  Such a union does not type an inline comparator, and its errors list every key; an annotation, `const byName: Comparator<User> = by("name", sv)`, gives the same result.
- A single signature with the item type inferred only from the context, as `compareByKey` of `@thi.ng/compare`, gives shorter errors, but a comparator created outside of a context, `const byId = by("id")`, fails to compile.
- A single signature of `chain` gives shorter errors, but rejects standalone comparators of different item types.
