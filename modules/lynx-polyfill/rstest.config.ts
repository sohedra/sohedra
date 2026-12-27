import { defineConfig } from "@rstest/core";
import type { RstestConfig } from "@rstest/core";

// Only a run of the whole suite can reach the coverage thresholds.
const wholeRun = process.argv.slice(2).every((argument) => argument === "run");

// Tests are grouped by kind:
//   unit/      each fill on a global object shaped like a thread's, in Node
//   contract/  the vendored modules, the status files, the feature table and the package
//   primjs/    WPT and test262 on PrimJS, run by their own config (tests/primjs/rstest.config.ts)
const config: RstestConfig = defineConfig({
	testEnvironment: "node",
	include: ["tests/**/*.test.ts"],
	exclude: ["tests/primjs/**"],
	coverage: {
		enabled: true,
		provider: "istanbul",
		include: ["src/**/*.ts"],
		reporters: ["text-summary", "json-summary"],
		...(wholeRun && {
			thresholds: { statements: 92, branches: 89, functions: 97, lines: 93 },
		}),
	},
});

export default config;
