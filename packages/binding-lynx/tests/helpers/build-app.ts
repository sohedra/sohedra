import fs from "node:fs";
import path from "node:path";

import { pluginLynx } from "@lynx-js/rsbuild-plugin";
import { LynxTemplatePlugin } from "@lynx-js/template-webpack-plugin";
import { createRsbuild } from "@rsbuild/core";
import type { OutputConfig, Rspack } from "@rsbuild/core";
import { pluginSass } from "@rsbuild/plugin-sass";

import { pluginSvelteLynx } from "../../src/build/plugin.ts";

// Run as a program, since Lynx's plugins read the process's environment and arguments, which a test
// file shares with the test runner. With a port, it serves the app in development instead.
const usage = "build-app.ts <production|development> <output folder> <app folder> [<port>]";
const [mode, root, app, port] = process.argv.slice(2);
if ((mode !== "production" && mode !== "development") || !root || !app) throw new Error(usage);

/**
 * Writes what the encoder got, since a production build keeps only the encoded bundle: a page's
 * beside the output folder, and each lazy bundle's in a folder there.
 */
const keepEncoded = {
	apply(compiler: Rspack.Compiler) {
		compiler.hooks.thisCompilation.tap("test", (compilation) => {
			const hooks = LynxTemplatePlugin.getLynxTemplatePluginHooks(compilation);
			hooks.beforeEmit.tap("test", (bundle) => {
				const { outputName, finalEncodeOptions } = bundle;
				const isPage = !outputName.includes("lazy-bundle/");
				const file = isPage ? `${root}.json` : `${root}.lazy/${path.basename(outputName)}.json`;
				fs.mkdirSync(path.dirname(file), { recursive: true });
				fs.writeFileSync(file, JSON.stringify(finalEncodeOptions));
				return bundle;
			});
		});
	},
};

// By default Lynx's plugin keeps one place per line in development.
const sourceMap = process.env["SOURCE_MAP"] === "full" ? { js: "source-map" as const } : {};

// An app may have SWC write its helpers into each file.
const swc = process.env["INLINE_HELPERS"] === "on" ? { jsc: { externalHelpers: false } } : {};

const assetPrefix = process.env["ASSET_PREFIX"];

// An app names each platform it builds for as an environment.
const environment = process.env["ENVIRONMENT"];
const environments = environment === undefined ? {} : { environments: { [environment]: {} } };

const output: OutputConfig = { distPath: { root }, cleanDistPath: true, sourceMap };
if (assetPrefix !== undefined) {
	output.assetPrefix = assetPrefix;
}

// An app may list Lynx's plugin itself, before or after ours; Rspeedy adds its own after.
const ownLynx = pluginLynx({ output: { filename: { bundle: "own/[name].bundle" } } });
const svelte = pluginSvelteLynx();
const ordered = { before: [ownLynx, svelte], after: [svelte, ownLynx] };
const plugins = ordered[process.env["OWN_LYNX"] as keyof typeof ordered] ?? svelte;

const rsbuild = await createRsbuild({
	cwd: app,
	config: {
		mode,
		logLevel: "warn",
		performance: { buildCache: process.env["BUILD_CACHE"] === "on" },
		source: { entry: { main: "./src/main.ts" } },
		output,
		...environments,
		tools: { rspack: { plugins: [keepEncoded] }, swc },
		server: { host: "127.0.0.1", port: Number(port ?? 0), strictPort: true },
		plugins: [pluginSass(), plugins],
	},
});
if (port === undefined) {
	const { close } = await rsbuild.build();
	await close();
} else {
	await rsbuild.startDevServer();
}
