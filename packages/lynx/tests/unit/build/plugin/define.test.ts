// `define` gives constants that differ by thread. The rules of each thread replace them (the
// rules are checked in tests/build); this is how an option becomes the code that replaces a key.

import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { describe, expect, it } from "@rstest/core";

import { defineCode } from "../../../../src/build/plugin/options.ts";
import {
	PLUGIN_DEFINE_KEYS,
	pluginDefines,
	threadDefines,
} from "../../../../src/build/plugin/thread-defines.ts";

describe("defineCode", () => {
	it("keeps a string as the code that replaces the key, and writes the rest as JSON", () => {
		expect(defineCode({ A: '"x"', B: 3, C: true, D: null, E: "1 + 1" })).toEqual({
			A: '"x"',
			B: "3",
			C: "true",
			D: "null",
			E: "1 + 1",
		});
		expect(defineCode(undefined)).toEqual({});
	});
});

describe("the plugin's own constants", () => {
	it("give __LEPUS__ and __JS__ ReactLynx's values beside the binding's own names", () => {
		expect(threadDefines("main-thread", false)).toEqual({
			__MAIN_THREAD__: "true",
			__BACKGROUND__: "false",
			__LEPUS__: "true",
			__JS__: "false",
			__DEV__: "false",
		});
		expect(threadDefines("background", true)).toEqual({
			__MAIN_THREAD__: "false",
			__BACKGROUND__: "true",
			__LEPUS__: "false",
			__JS__: "true",
			__DEV__: "true",
		});
	});

	it("add the first frame's flag in a build, and are the keys `define` refuses on their thread", () => {
		expect(pluginDefines("background", { development: false, firstFrame: true })).toMatchObject({
			__FIRST_FRAME__: "true",
			__BACKGROUND__: "true",
		});
		const own = [
			"__BACKGROUND__",
			"__DEV__",
			"__FIRST_FRAME__",
			"__JS__",
			"__LEPUS__",
			"__MAIN_THREAD__",
		];
		const sorted = (keys: readonly string[]) => keys.toSorted((a, b) => a.localeCompare(b));
		expect(sorted(PLUGIN_DEFINE_KEYS["main-thread"])).toEqual(own);
		expect(sorted(PLUGIN_DEFINE_KEYS.background)).toEqual(
			sorted([...own, "Promise", "fetch", "__SOURCE_LOCATIONS__"]),
		);
	});

	it("turn on elements' sources in a development build's background, and leave the main thread without", () => {
		expect(pluginDefines("background", { development: true, firstFrame: true })).toMatchObject({
			__SOURCE_LOCATIONS__: "true",
		});
		expect(pluginDefines("background", { development: false, firstFrame: true })).toMatchObject({
			__SOURCE_LOCATIONS__: "false",
		});
		expect(
			pluginDefines("main-thread", { development: true, firstFrame: true }),
		).not.toHaveProperty("__SOURCE_LOCATIONS__");
	});

	it("point the background's Promise at the engine's, which async functions return, and leave the main thread's", () => {
		const flags = { development: false, firstFrame: true };
		expect(pluginDefines("background", flags)).toMatchObject({ Promise: "globalThis.Promise" });
		expect(pluginDefines("main-thread", flags)).not.toHaveProperty("Promise");
	});
});

describe("the reason for the background's Promise", () => {
	// A canary: Lynx's runtime wrapper starts every background script with
	// `var Promise = lynx.Promise`, with no option to keep the engine's
	// (lynx-family/lynx-stack#4468). When it gets one, or stops, the build's `Promise` can go.
	it("is that Lynx's runtime wrapper names lynx.Promise in every background script: wrapper-lynx-promise stays", () => {
		const require = createRequire(import.meta.url);
		const folder = path.dirname(
			require.resolve("@lynx-js/runtime-wrapper-webpack-plugin/package.json"),
		);
		const source = fs.readFileSync(path.join(folder, "lib/RuntimeWrapperWebpackPlugin.js"), "utf8");
		expect(source).toContain("overrideRuntimePromise: true,");
		expect(source).toContain("var Promise = lynx.Promise;");
	});
});
