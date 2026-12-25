import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

// Components compile as the binding compiles them, through its renderer; core's stores compile for
// the client, so their effects run without a DOM. OpenTUI is native code, through Node's FFI (a
// flag before Node.js 26.13). `--mode async` compiles with Svelte's `experimental.async`.
export default defineConfig(({ mode }) => ({
	plugins: [
		svelte({
			configFile: false,
			compilerOptions: {
				runes: true,
				css: "external",
				fragments: "tree",
				experimental: {
					async: mode === "async",
					customRenderer: "@sohedra/svelte-opentui/internal/renderer",
				},
			},
		}),
	],
	resolve: { conditions: ["svelte-custom-renderer"] },
	test: {
		name: "primitives-opentui",
		environment: "./tests/setup-environment.ts",
		include: ["tests/**/*.test.ts"],
		setupFiles: mode === "async" ? ["./tests/setup-async.ts"] : [],
		pool: "forks",
		execArgv: ["--experimental-ffi"],
	},
}));
