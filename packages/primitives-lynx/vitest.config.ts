// The components on a fake Lynx: both of its threads, in Node. `--mode async` compiles with Svelte's
// async mode.
import { svelteLynx } from "@sohedra/svelte-lynx/testing/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
	// `svelte.config.js` reads it.
	process.env.SVELTE_ASYNC = String(mode === "async");
	return {
		plugins: [svelteLynx()],
		test: {
			include: ["tests/**/*.test.ts"],
			// A file's first `render` compiles the main thread's copy: about 5 s on a busy CI machine.
			testTimeout: 20_000,
		},
	};
});
