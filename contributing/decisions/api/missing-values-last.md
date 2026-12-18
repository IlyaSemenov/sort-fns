# Missing values compare greater than present values

`compare` treats `null`, `undefined`, `NaN`, and invalid dates as missing values: equal to each other and greater than any present value.
So `by` sorts them last and `desc` first, as SQL `ORDER BY` does by default in PostgreSQL.

The alternatives:

- Missing values first, as `@thi.ng/compare` does for `null` and `undefined`, matches `null < 1` in JavaScript, but puts rows without a value at the top of ascending lists.
- Distinct ranks, as es-toolkit's `NaN < null < undefined`, give a total order of missing values.
  But they make the order depend on which kind of missing value a source returns, while equal missing values keep their input order because native sorting is stable.
- Coercing missing values, as thenby compares falsy values as `""`, sorts `null` among empty strings and zeros.
