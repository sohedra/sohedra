import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

// The tests feed raw terminal input through OpenTUI's parser, native code reached through Node's
// FFI (behind `--experimental-ffi` before Node.js 26.13), into core's stores, compiled for the
// client so their effects run in Node without a DOM.
export default defineConfig({
	plugins: [svelte({ configFile: false, compilerOptions: { runes: true } })],
	resolve: { conditions: ["browser"] },
	test: {
		name: "primitives-opentui",
		environment: "./tests/setup-environment.ts",
		include: ["tests/**/*.test.ts"],
		pool: "forks",
		execArgv: ["--experimental-ffi"],
	},
});
