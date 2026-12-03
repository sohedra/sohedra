// Marks and wraps main-thread scripts so the Lynx template encodes them as main-thread code.

import type { LynxTemplatePlugin } from "@lynx-js/template-webpack-plugin";
import type { Rspack } from "@rsbuild/core";

import { scriptParser } from "../../svelte/build/index.ts";
import { buildError } from "../diagnostics/messages.ts";
import { zeroBigInts } from "./bigint-zero.ts";
import type { Span } from "./bigint-zero.ts";
import { LAYERS } from "./layers.ts";

/**
 * The script files of lazy bundles' main-thread chunks: async chunk groups that only main-thread
 * code imports.
 */
function lazyMainThreadFiles(compilation: Rspack.Compilation): Set<string> {
	const files = new Set<string>();
	for (const group of compilation.chunkGroups) {
		if (group.isInitial()) continue;
		if (!group.origins.every((origin) => origin.module?.layer === LAYERS["main-thread"])) continue;
		for (const chunk of group.chunks) {
			if (chunk.canBeInitial()) continue;
			for (const file of chunk.files) if (file.endsWith(".js")) files.add(file);
		}
	}
	return files;
}

/**
 * Marks main-thread scripts so the template plugin encodes them as main-thread (lepus) code, and
 * gives them the banner ReactLynx gives them. A lazy bundle's main-thread chunk (`import()`) is
 * marked too, and wrapped so that running its section returns the webpack chunk. Rewrites each
 * `0n` in a main-thread script as `BigInt(0)` (bigint-zero.ts). Also turns on
 * `enableEventHandleRefactor` in every page config, which the runtime's `__AddEventListener`
 * element events need, and lynx-core's `Promise` on `lynx.queueMicrotask`.
 */
export class MainThreadAssetsPlugin {
	readonly files: string[];
	/** The engine's class: its hooks are the ones the engine's encoder runs. */
	readonly LynxTemplatePlugin: typeof LynxTemplatePlugin;

	constructor(files: string[], templatePlugin: typeof LynxTemplatePlugin) {
		this.files = files;
		this.LynxTemplatePlugin = templatePlugin;
	}

	apply(compiler: Rspack.Compiler): void {
		const { Compilation, sources } = compiler.webpack;
		const parse = scriptParser();
		const withoutZeroBigInts = (
			file: string,
			source: Rspack.sources.Source,
		): Rspack.sources.Source => {
			let zeros: Span[];
			try {
				zeros = zeroBigInts(source.source().toString(), parse);
			} catch (error) {
				throw buildError({
					code: "main_thread_script_unreadable",
					details: { file, reason: error instanceof Error ? error.message : String(error) },
				});
			}
			if (zeros.length === 0) return source;
			const replaced = new sources.ReplaceSource(source);
			for (const { start, end } of zeros) replaced.replace(start, end - 1, "BigInt(0)");
			return replaced;
		};
		compiler.hooks.thisCompilation.tap(MainThreadAssetsPlugin.name, (compilation) => {
			compilation.hooks.processAssets.tap(
				{ name: MainThreadAssetsPlugin.name, stage: Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL },
				() => {
					for (const file of this.files) {
						const asset = compilation.getAsset(file);
						if (!asset) throw buildError({ code: "main_thread_asset_missing", details: { file } });
						compilation.updateAsset(
							file,
							(source) =>
								new sources.ConcatSource(
									"'use strict';var globDynamicComponentEntry=globDynamicComponentEntry||'__Card__';\n",
									source,
								),
							{ ...asset.info, "lynx:main-thread": true },
						);
					}
					for (const file of lazyMainThreadFiles(compilation)) {
						const asset = compilation.getAsset(file);
						if (asset)
							compilation.updateAsset(file, asset.source, {
								...asset.info,
								"lynx:main-thread": true,
							});
					}
				},
			);
			compilation.hooks.processAssets.tap(
				{
					name: MainThreadAssetsPlugin.name,
					// After the minimizer, which would drop a function expression nobody calls (an empty
					// section) and may fold BigInt arithmetic into a new `0n`; before maps are finalized.
					stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 1,
				},
				() => {
					for (const file of this.files)
						compilation.updateAsset(file, (source) => withoutZeroBigInts(file, source));
					for (const file of lazyMainThreadFiles(compilation)) {
						const asset = compilation.getAsset(file);
						// Hot updates are applied as they are.
						if (!asset || asset.info.hotModuleReplacement) continue;
						compilation.updateAsset(
							file,
							(source) =>
								new sources.ConcatSource(
									"(function (globDynamicComponentEntry) {\n",
									"const module = { exports: {} };\n",
									"const exports = module.exports;\n",
									withoutZeroBigInts(file, source),
									"\n;return module.exports;\n})",
								),
						);
					}
				},
			);
			this.LynxTemplatePlugin.getLynxTemplatePluginHooks(compilation).beforeEncode.tap(
				MainThreadAssetsPlugin.name,
				(args) => {
					args.encodeData.sourceContent.config.enableEventHandleRefactor = true;
					// lynx-core's own promises (`lynx.fetch`'s) tick on setTimeout unless the engine
					// builds them on lynx.queueMicrotask, which runs in the same task.
					args.encodeData.sourceContent.config.enableMicrotaskPromisePolyfill = true;
					return args;
				},
			);
		});
	}
}
