# Decisions

## API

- [by and desc without asc](decisions/api/by-and-desc-without-asc.md): `by` for the ascending order rather than an alias `asc` or the pair `asc` and `desc`.
- [Multiple keys through chain](decisions/api/multiple-keys-through-chain.md): `chain(by("a"), by("b"))` rather than a shorthand `by("a", "b")` or keys in `chain`.
- [Placement of missing values as an option](decisions/api/nulls-as-option.md): the `nulls` option rather than a composable helper or missing values always last.
- [Missing values compare greater than present values](decisions/api/missing-values-last.md): rather than less, ranked among themselves, or coerced.
- [Selectors run on every comparison](decisions/api/selectors-on-every-comparison.md): users compute expensive values before sorting, rather than a memoizing selector or a function that sorts the array.

## Types

- [Overloads of by and chain](decisions/types/overloads.md): the order and shape of the signatures, and an annotation rather than a type argument for the item type.

## Performance

- [Specialized comparators](decisions/performance/specialized-comparators.md): the measured shortcuts of `compare`, `chain`, and `by`, and the cost of shared type feedback without code generation.

## Testing

- [Package tests on the sources](decisions/testing/package-tests-on-sources.md): the tests resolve the package name to `src/`, and a package test of its own checks the packed package as a consumer installs it, rather than every test on the built package.
