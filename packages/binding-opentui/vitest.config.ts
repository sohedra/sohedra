import { defineConfig } from "vitest/config";
import type { Plugin, ViteUserConfig } from "vitest/config";

import { compileComponent, compileRuneModule } from "./src/build/compile.ts";

// The renderer's tests drive it as Svelte does, against OpenTUI's test renderer, and read the
// frame it draws. OpenTUI's core is native code, reached through Node's FFI, which Node.js before
// 26.13 keeps behind `--experimental-ffi`: each test file runs in a child process with the flag.

/** Svelte's client runtime, which a custom renderer runs on, in its development build. */
const CONDITIONS = ["svelte-custom-renderer", "development", "node", "import", "default"];

/** Compiles the tests' components as the loaders do. */
const svelteOpenTUI: Plugin = {
	name: "svelte-opentui",
	transform(source, id) {
		const filename = id.split("?")[0]!;
		if (filename.endsWith(".svelte")) return compileComponent(source, { filename });
		// Vite has stripped a `.svelte.ts` module's types by now.
		if (/\.svelte\.(js|ts)$/.test(filename)) return compileRuneModule(source, { filename });
		return null;
	},
};

const config: ViteUserConfig = defineConfig({
	plugins: [svelteOpenTUI],
	ssr: { resolve: { conditions: CONDITIONS, externalConditions: CONDITIONS } },
	test: {
		name: "opentui",
		environment: "node",
		include: ["tests/**/*.test.ts"],
		pool: "forks",
		execArgv: ["--experimental-ffi"],
	},
});

export default config;
