import { defineConfig } from "vitest/config";
import type { ViteUserConfigFnObject } from "vitest/config";

import { opentui } from "./src/build/vite-plugin.ts";
import { inlineComponents } from "./tests/helpers/inline-components.ts";

const config: ViteUserConfigFnObject = defineConfig(({ mode }) => ({
	plugins: [
		inlineComponents(),
		opentui({
			compilerOptions: {
				// A test's component may read a prop once: the test does not change it.
				warningFilter: ({ code }) => code !== "state_referenced_locally",
				// `vitest --mode async` runs the same tests with Svelte's async mode.
				experimental: { async: mode === "async" },
			},
		}),
	],
	test: {
		name: "opentui",
		environment: "node",
		include: ["tests/**/*.test.ts"],
		exclude: mode === "async" ? [] : ["tests/**/*.async.test.ts"],
		// OpenTUI's core is native code, reached through Node's FFI, which Node.js before 26.13 keeps
		// behind a flag: each test file runs in a process of its own with it.
		pool: "forks",
		execArgv: ["--experimental-ffi"],
		// The option sweep takes about 5 s on a busy CI machine.
		testTimeout: 20_000,
	},
}));

export default config;
