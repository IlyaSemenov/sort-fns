# Benchmarks

`bench/run.ts` compares sort-fns with native comparators, es-toolkit, `@thi.ng/compare`, and thenby on the scenarios of `bench/scenarios.ts` and the generated items of `bench/data.ts`.

Run the benchmarks on the built package in Node.js:

```sh
bun run bench
```

- Each scenario runs in a process of its own, so that comparators get the type feedback of a homogeneous workload.
- Add `-- --mixed` to warm up all scenarios in one process before measuring, as an application that sorts by several keys does; the mixed mode prints only the sorting table.
- Narrow the sizes with `-- --sizes=1000`, and the scenarios with `-- --scenario=<name>`, such as `-- --scenario=number`; in the mixed mode, the run still warms up all scenarios.
- Run `bun bench/run.ts` for Bun: Bun resolves `sort-fns` by the `paths` of `bench/tsconfig.json` and measures the sources of `src/`, not the build.

The sorting table shows the median time of the native comparator, and the median times of the libraries relative to it.
The creation table shows the median time of creating a comparator by one and by three keys.

Before measuring, the run checks that every library sorts like the native comparator and fails otherwise.
Include a library in a scenario only when its standard API for the scenario produces the reference order.
For a sort by a key, avoid selectors that normalize values by hand, such as `item => item.score ?? Infinity`.

Close other heavy processes while measuring: the results of a busy machine vary by tens of percent.
After changing the comparators, compare the results with the README's performance section and update it.
Measure the README's numbers on Linux on one dedicated core, such as in a container started with `docker run --cpuset-cpus=<core>`, and name the processor there.
