import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

// Raw terminal input goes through OpenTUI's parser (native code, through Node's FFI: a flag before
// Node.js 26.13) into core's stores, compiled for the client so their effects run without a DOM.
// `--mode async` compiles with Svelte's `experimental.async`.
export default defineConfig(({ mode }) => ({
	plugins: [
		svelte({
			configFile: false,
			compilerOptions: { runes: true, experimental: { async: mode === "async" } },
		}),
	],
	resolve: { conditions: ["browser"] },
	test: {
		name: "primitives-opentui",
		environment: "./tests/setup-environment.ts",
		include: ["tests/**/*.test.ts"],
		setupFiles: mode === "async" ? ["./tests/setup-async.ts"] : [],
		pool: "forks",
		execArgv: ["--experimental-ffi"],
	},
}));
