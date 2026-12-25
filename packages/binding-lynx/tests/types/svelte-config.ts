// What an app may set in `defineConfig`: the options that the build follows.

import { defineConfig } from "../../src/build/svelte-config.ts";

defineConfig();
defineConfig({
	preprocess: [],
	compilerOptions: { warningFilter: () => true, experimental: { async: true } },
});
// @ts-expect-error: the build sets it.
defineConfig({ compilerOptions: { runes: false } });
// @ts-expect-error: the build sets it.
defineConfig({ compilerOptions: { experimental: { customRenderer: "mine" } } });
