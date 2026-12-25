import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

// The app compiles as the binding's loaders compile it, through its renderer, and draws on
// OpenTUI's test renderer. OpenTUI is native code, through Node's FFI (a flag before Node.js 26.13).
export default defineConfig({
	plugins: [
		svelte({
			configFile: false,
			compilerOptions: {
				runes: true,
				css: "external",
				fragments: "tree",
				experimental: { customRenderer: "@sohedra/svelte-opentui/internal/renderer" },
			},
		}),
	],
	resolve: { conditions: ["svelte-custom-renderer"] },
	test: {
		name: "playground-opentui",
		environment: "./tests/setup-environment.ts",
		include: ["tests/**/*.test.ts"],
		pool: "forks",
		execArgv: ["--experimental-ffi"],
	},
});
