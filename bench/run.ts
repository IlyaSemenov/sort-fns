// Runs the benchmarks and prints Markdown tables: the median sorting times of native comparators and of the libraries relative to them, and the median times of creating comparators.
// Usage: node bench/run.ts [--mixed] [--sizes=100,1000,10000] [--scenario=<name>]

import { spawnSync } from "node:child_process"
import { parseArgs } from "node:util"

import {
  compare as thingCompare,
  compareByKey,
  compareByKeys3,
  reverse as thingReverse,
} from "@thi.ng/compare"
import { do_not_optimize, measure } from "mitata"
import { by, chain, type Comparator, desc } from "sort-fns"
import { firstBy } from "thenby"

import { createItems, type Item } from "./data.ts"
import { libraries, type Library, type Scenario, scenarios } from "./scenarios.ts"

interface Result {
  scenario: string
  size: number
  library: Library
  median: number
}

const { values } = parseArgs({
  options: {
    mixed: { type: "boolean", default: false },
    sizes: { type: "string", default: "100,1000,10000" },
    scenario: { type: "string" },
    child: { type: "boolean", default: false },
  },
})
const sizes = values.sizes.split(",").map(Number)
if (!sizes.every(size => Number.isSafeInteger(size) && size > 0)) {
  throw new Error(`Sizes must be positive integers, got "${values.sizes}"`)
}

/**
 * Checks that every library sorts the items in the same order as the native comparator and keeps the input unchanged.
 */
function verify(items: Item[], selected: Scenario[]): void {
  const input = items.map(item => item.id).join()
  for (const scenario of selected) {
    const expected = scenario.sorts.native!(items)
      .map(item => item.id)
      .join()
    for (const [library, sort] of Object.entries(scenario.sorts)) {
      if (
        sort(items)
          .map(item => item.id)
          .join() !== expected
      ) {
        throw new Error(
          `${library} sorts "${scenario.name}" differently from the native comparator`,
        )
      }
    }
  }
  if (items.map(item => item.id).join() !== input) {
    throw new Error("A sort changed its input")
  }
}

/**
 * Measures the median time of each sort of the selected scenarios, in nanoseconds.
 */
async function measureSorts(selected: Scenario[]): Promise<Result[]> {
  const results: Result[] = []
  for (const size of sizes) {
    const items = createItems(size)
    verify(items, selected)
    for (const scenario of selected) {
      for (const [library, sort] of Object.entries(scenario.sorts)) {
        const stats = await measure(() => do_not_optimize(sort(items)))
        results.push({
          scenario: scenario.name,
          size,
          library: library as Library,
          median: stats.p50,
        })
      }
    }
  }
  return results
}

/**
 * Runs every scenario in all libraries before measuring, so that comparators share the type feedback of a mixed workload.
 */
function warmUpAll(): void {
  for (const size of sizes) {
    const items = createItems(size, 2)
    for (let round = 0; round < Math.max(5, 20_000 / size); round++) {
      for (const scenario of scenarios) {
        for (const sort of Object.values(scenario.sorts)) {
          do_not_optimize(sort(items))
        }
      }
    }
  }
}

/**
 * Measures the creation of comparators by one key and by three keys.
 */
async function measureCreation(): Promise<Result[]> {
  const cases: { scenario: string; creators: Partial<Record<Library, () => unknown>> }[] = [
    {
      scenario: "create by 1 key",
      creators: {
        "sort-fns": (): Comparator<Item> => by("id"),
        "@thi.ng/compare": () => compareByKey<Item, "id">("id"),
        thenby: () => firstBy<Item>("id"),
      },
    },
    {
      scenario: "create by 3 keys",
      creators: {
        "sort-fns": (): Comparator<Item> => chain(by("country"), by("city"), desc("id")),
        "@thi.ng/compare": () =>
          compareByKeys3<Item, "country", "city", "id">(
            "country",
            "city",
            "id",
            thingCompare,
            thingCompare,
            thingReverse(thingCompare),
          ),
        thenby: () => firstBy<Item>("country").thenBy("city").thenBy("id", -1),
      },
    },
  ]
  const results: Result[] = []
  for (const { scenario, creators } of cases) {
    for (const [library, create] of Object.entries(creators)) {
      const stats = await measure(() => do_not_optimize(create()))
      results.push({ scenario, size: 0, library: library as Library, median: stats.p50 })
    }
  }
  return results
}

/**
 * Formats a duration in nanoseconds.
 */
function formatTime(ns: number): string {
  return ns >= 1e6
    ? `${(ns / 1e6).toFixed(2)} ms`
    : ns >= 1e3
      ? `${(ns / 1e3).toFixed(1)} µs`
      : `${ns.toFixed(0)} ns`
}

/**
 * Prints the results as a Markdown table with a row per scenario and size: relative to the native comparator when the row has one, and as median times otherwise.
 */
function printTable(results: Result[]): void {
  const rank = (result: Result) =>
    scenarios.findIndex(scenario => scenario.name === result.scenario)
  const rows = Map.groupBy(
    results.toSorted(chain(by(rank), by("size"))),
    result => `${result.scenario}\0${result.size}`,
  )
  console.log(`| Scenario | Size | ${libraries.join(" | ")} |`)
  console.log(`| --- | --: | ${libraries.map(() => "--:").join(" | ")} |`)
  for (const [key, row] of rows) {
    const [scenario, size] = key.split("\0")
    const native = row.find(result => result.library === "native")?.median
    const cells = libraries.map(library => {
      const result = row.find(item => item.library === library)
      if (!result) {
        return "—"
      }
      return native && result.library !== "native"
        ? `${(result.median / native).toFixed(2)}×`
        : formatTime(result.median)
    })
    console.log(
      `| ${scenario} | ${size === "0" ? "" : Number(size).toLocaleString("en")} | ${cells.join(" | ")} |`,
    )
  }
}

const selected =
  values.scenario === undefined
    ? scenarios
    : scenarios.filter(scenario => scenario.name === values.scenario)
if (selected.length === 0) {
  throw new Error(
    `Unknown scenario "${values.scenario}": use one of ${scenarios.map(scenario => `"${scenario.name}"`).join(", ")}`,
  )
}

if (values.child) {
  console.log(JSON.stringify(await measureSorts(selected)))
} else if (values.mixed) {
  warmUpAll()
  printTable(await measureSorts(selected))
} else {
  // A process per scenario keeps the type feedback of each comparator homogeneous.
  const results: Result[] = []
  for (const scenario of selected) {
    const child = spawnSync(
      process.execPath,
      [
        ...process.execArgv,
        import.meta.filename,
        "--child",
        `--scenario=${scenario.name}`,
        `--sizes=${values.sizes}`,
      ],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "inherit"],
      },
    )
    if (child.status !== 0) {
      throw new Error(`The benchmark of "${scenario.name}" failed`)
    }
    results.push(...(JSON.parse(child.stdout) as Result[]))
  }
  printTable(results)
  console.log()
  printTable(await measureCreation())
}
