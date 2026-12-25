import fs from "node:fs";
import path from "node:path";

import { expect, it, rstest } from "@rstest/core";

import manifest from "../../package.json" with { type: "json" };

/** What an app imports from the package. Its types are in `tests/types/exports.ts`. */
const NAMES = [
	"DefaultScrollGesture",
	"ExclusiveGesture",
	"FlingGesture",
	"LongPressGesture",
	"NativeGesture",
	"PanGesture",
	"RaceGesture",
	"SimultaneousGesture",
	"TapGesture",
	"fontScale",
	"globalProps",
	"host",
	"initData",
	"innerHeight",
	"innerWidth",
	"keyboard",
	"mainThreadRef",
	"mount",
	"mountPage",
	"page",
	"runOnBackground",
	"runOnMainThread",
	"systemInfo",
	"unmount",
];

// An app's build gives each thread its own copy: a name that one lacks breaks the app only there.
it("an app gets the same names on both threads", async () => {
	rstest.stubGlobal("SystemInfo", {});
	rstest.stubGlobal("lynx", { SystemInfo: {} });
	const background = await import("../../src/background/index.ts");
	const mainThread = await import("../../src/main-thread/index.ts");
	expect(Object.keys(background).sort()).toEqual(NAMES);
	expect(Object.keys(mainThread).sort()).toEqual(NAMES);
});

it("the entries that Node loads have only what an app calls", async () => {
	expect(Object.keys(await import("../../src/build/plugin.ts"))).toEqual(["pluginSvelteLynx"]);
	expect(Object.keys(await import("../../src/build/svelte-config.ts"))).toEqual(["defineConfig"]);
});

it("every entry of the package has its file", () => {
	const { exports } = manifest;
	expect(Object.keys(exports).sort()).toEqual([
		".",
		"./rsbuild",
		"./svelte-config",
		"./testing",
		"./testing/rstest",
		"./testing/vitest",
		"./tsconfig",
	]);
	const files = Object.values(exports).flatMap((entry) => {
		return typeof entry === "string" ? entry : Object.values(entry);
	});
	const missing = files.filter((file) => {
		return !fs.existsSync(path.join(import.meta.dirname, "../..", file));
	});
	expect(missing).toEqual([]);
});
