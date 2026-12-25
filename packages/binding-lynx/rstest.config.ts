import path from "node:path";

import { defineConfig } from "@rstest/core";
import type { RstestConfig } from "@rstest/core";
import { svelteLynx } from "@sohedra/svelte-lynx/testing/rstest";

import type { SvelteLoaderOptions } from "./src/build/loaders/svelte-loader.ts";

const inPackage = (file: string): string => path.resolve(import.meta.dirname, file);

/** Compiles the tests' components and modules with runes for the background. */
const svelte: SvelteLoaderOptions = {
	compilerOptions: {
		css: "external",
		dev: true,
		// Every component imports it, so the path can't be relative to the component.
		experimental: { customRenderer: inPackage("src/background/elements/renderer.ts") },
	},
	importsCss: false,
	warn: false,
};

// Without this condition Svelte resolves to its server runtime, which has no custom renderers.
const resolve = { conditionNames: ["svelte-custom-renderer", "..."] };

const config: RstestConfig = defineConfig({
	projects: [
		{
			name: "fast",
			include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
			setupFiles: ["tests/setup.ts"],
			restoreMocks: true,
			unstubGlobals: true,
			resolve,
			tools: {
				rspack: {
					module: {
						rules: [
							{
								test: /\.svelte(?:\.ts)?$/,
								loader: inPackage("src/build/loaders/svelte-loader.ts"),
								options: svelte,
							},
							{
								test: /\.svelte\.ts$/,
								loader: "builtin:swc-loader",
								options: { jsc: { parser: { syntax: "typescript" }, target: "esnext" } },
							},
						],
					},
				},
			},
		},
		{
			// The test library, which `vitest.config.ts` runs the same tests of in Vitest.
			name: "library",
			extends: svelteLynx(),
			include: ["tests/testing/**/*.test.ts"],
			restoreMocks: true,
			resolve: { alias: { vitest: inPackage("tests/helpers/rstest-as-vitest.ts") } },
		},
		{
			// Real builds, each in a process of its own.
			name: "e2e",
			include: ["tests/e2e/**/*.test.ts"],
			// Generous, for a busy machine.
			testTimeout: 40_000,
			hookTimeout: 60_000,
			expect: { poll: { timeout: 10_000 } },
			resolve,
		},
	],
});

export default config;
