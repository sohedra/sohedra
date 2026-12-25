import { opentui } from "@sohedra/svelte-opentui/vite";
import { defineConfig } from "vitest/config";

// The app draws on OpenTUI's test renderer. OpenTUI is native code, through Node's FFI (a flag
// before Node.js 26.13).
export default defineConfig({
	plugins: [opentui()],
	test: {
		name: "playground-opentui",
		include: ["tests/**/*.test.ts"],
		pool: "forks",
		execArgv: ["--experimental-ffi"],
	},
});
