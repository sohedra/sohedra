import { opentui } from "@sohedra/svelte-opentui/vite";
import { defineConfig } from "vitest/config";

// OpenTUI is native code, through Node's FFI (a flag before Node.js 26.13). `--mode async` compiles
// with Svelte's `experimental.async`.
export default defineConfig(({ mode }) => ({
	plugins: [opentui({ compilerOptions: { experimental: { async: mode === "async" } } })],
	test: {
		name: "primitives-opentui",
		include: ["tests/**/*.test.ts"],
		setupFiles: mode === "async" ? ["./tests/setup-async.ts"] : [],
		pool: "forks",
		execArgv: ["--experimental-ffi"],
	},
}));
