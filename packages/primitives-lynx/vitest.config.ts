// The components on the binding's engine fake: both of Lynx's threads, in Node. `--mode async`
// compiles with Svelte's async mode.
import { svelteLynx } from "@sohedra/lynx/config/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
	plugins: [
		svelteLynx({
			svelte: {
				configFile: mode === "async" ? "tests/svelte.config.async.js" : "svelte.config.js",
			},
		}),
	],
	test: { include: ["tests/**/*.test.ts"] },
}));
