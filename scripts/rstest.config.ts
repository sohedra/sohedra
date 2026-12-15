import { defineConfig } from "@rstest/core";
import type { RstestConfig } from "@rstest/core";

// The tests of the repository's own scripts: the checks `pnpm lint` runs, on repositories made for
// each case and on this one.
const config: RstestConfig = defineConfig({
	root: import.meta.dirname,
	testEnvironment: "node",
	include: ["tests/*.test.ts"],
});

export default config;
