import fs from "node:fs";
import path from "node:path";

import { LynxTemplatePlugin } from "@lynx-js/template-webpack-plugin";
import { createRsbuild } from "@rsbuild/core";
import type { Rspack } from "@rsbuild/core";
import { pluginSass } from "@rsbuild/plugin-sass";

import { pluginSvelteLynx } from "../../src/build/plugin.ts";

// Run as a program, since Lynx's plugins read the process's environment and arguments, which a test
// file shares with the test runner. With a port, it serves the app in development instead.
const usage = "build-app.ts <production|development> <output folder> [<app folder> <port>]";
const [mode, root, app = path.join(import.meta.dirname, "app"), port] = process.argv.slice(2);
if ((mode !== "production" && mode !== "development") || root === undefined) throw new Error(usage);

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

const assetPrefix = process.env["ASSET_PREFIX"];

const rsbuild = await createRsbuild({
	cwd: app,
	config: {
		mode,
		logLevel: "warn",
		performance: { buildCache: process.env["BUILD_CACHE"] === "on" },
		source: { entry: { main: "./src/main.ts" } },
		output: {
			distPath: { root },
			cleanDistPath: true,
			sourceMap,
			...(assetPrefix === undefined ? {} : { assetPrefix }),
		},
		tools: { rspack: { plugins: [keepEncoded] } },
		server: { host: "127.0.0.1", port: Number(port ?? 0), strictPort: true },
		plugins: [pluginSass(), pluginSvelteLynx()],
	},
});
if (port === undefined) {
	const { close } = await rsbuild.build();
	await close();
} else {
	await rsbuild.startDevServer();
}
