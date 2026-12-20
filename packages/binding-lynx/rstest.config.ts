import path from "node:path";

import type { RsbuildPlugin } from "@rsbuild/core";
import { defineConfig } from "@rstest/core";
import type { RstestConfig } from "@rstest/core";

import type { SvelteLoaderOptions } from "./src/build/svelte-loader.ts";

/** Compiles the tests' components and modules with runes for the background. */
const svelte: RsbuildPlugin = {
	name: "svelte",
	setup(api) {
		api.modifyBundlerChain((chain, { isDev }) => {
			const options: SvelteLoaderOptions = {
				compilerOptions: {
					css: "external",
					dev: isDev,
					// Every component imports it, so the path can't be relative to the component.
					experimental: {
						customRenderer: path.resolve(import.meta.dirname, "src/elements/renderer.bts.ts"),
					},
				},
				importsCss: false,
				warn: false,
			};
			chain.module
				.rule("svelte")
				.test(/\.svelte(?:\.ts)?$/)
				.use("svelte")
				.loader(path.resolve(import.meta.dirname, "src/build/svelte-loader.ts"))
				.options(options);
			chain.module
				.rule("svelte-types")
				.test(/\.svelte\.ts$/)
				.use("types")
				.loader("builtin:swc-loader")
				.options({ jsc: { parser: { syntax: "typescript" }, target: "esnext" } });
		});
	},
};

const config: RstestConfig = defineConfig({
	include: ["tests/**/*.test.ts"],
	testEnvironment: "node",
	// Without this condition Svelte resolves to its server runtime, which has no custom renderers.
	resolve: { conditionNames: ["svelte-custom-renderer", "..."] },
	plugins: [svelte],
});

export default config;
