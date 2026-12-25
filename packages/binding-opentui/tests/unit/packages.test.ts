import { mkdirSync, symlinkSync } from "node:fs";
import path from "node:path";

import { describe, expect, it, onTestFinished, vi } from "vitest";

import {
	exportsOf,
	packageIn,
	runningAppFolder,
	sveltePackages,
} from "../../src/build/packages.ts";
import { appFolder, writeFiles } from "../helpers/app-folder.ts";

const app = appFolder({
	"package.json": JSON.stringify({ dependencies: { icons: "*" } }),
	"src/App.svelte": "",
});
const icons = path.join(app, "node_modules/icons");
writeFiles(icons, {
	"package.json": JSON.stringify({
		name: "icons",
		svelte: "./index.js",
		exports: {
			"./*": { svelte: "./dist/*.svelte" },
			"./small/*": { svelte: "./dist/small/*/Icon.svelte" },
			"./Sun": { svelte: "./dist/Star.svelte" },
			"./any/*": { svelte: "./index.js" },
			"./off/*": null,
		},
	}),
	"dist/Moon.svelte": "",
	"dist/Sun.svelte": "",
	"dist/deep/Moon.svelte": "",
	"dist/small/Moon/Icon.svelte": "",
	"dist/notes.txt": "",
});

it("finds an app's Svelte packages from a folder inside the app", () => {
	const names = sveltePackages(path.join(app, "src")).map(({ name }) => name);
	expect(names).toEqual(["icons"]);
});

it("lists what a package exports through a pattern, name by name", () => {
	const files = exportsOf(packageIn(icons)!, new Set(["svelte"]));
	const relative = [...files].map(([name, file]) => [
		name,
		path.relative(icons, file).replaceAll(path.sep, "/"),
	]);
	expect(Object.fromEntries(relative)).toEqual({
		"icons/Moon": "dist/Moon.svelte",
		"icons/Sun": "dist/Star.svelte",
		"icons/deep/Moon": "dist/deep/Moon.svelte",
		"icons/small/Moon": "dist/small/Moon/Icon.svelte",
		"icons/small/Moon/Icon": "dist/small/Moon/Icon.svelte",
	});
});

describe("the folder of the app that runs", () => {
	const binding = { "@sohedra/svelte-opentui": "*" };
	const terminalApp = appFolder({
		"package.json": JSON.stringify({ name: "tui", devDependencies: binding }),
		"main.ts": "",
		"src/package.json": JSON.stringify({ type: "module" }),
		"src/main.ts": "",
		"node_modules/runner/package.json": JSON.stringify({ name: "runner" }),
		"node_modules/runner/cli.js": "",
	});
	const webProject = appFolder({
		"package.json": JSON.stringify({ name: "web" }),
		"svelte.config.js": "",
		"node_modules/runner/package.json": JSON.stringify({ name: "runner" }),
		"node_modules/runner/cli.js": "",
		"node_modules/installed/package.json": JSON.stringify({
			name: "installed",
			dependencies: binding,
		}),
		"node_modules/installed/cli.js": "",
	});
	mkdirSync(path.join(webProject, "bin"));
	symlinkSync(
		path.join(webProject, "node_modules/installed/cli.js"),
		path.join(webProject, "bin/installed"),
	);

	const folderOf = (entry: string, { from }: { from: string }): string | null => {
		const { argv } = process;
		process.argv = [argv[0]!, entry];
		const cwd = vi.spyOn(process, "cwd").mockReturnValue(from);
		onTestFinished(() => {
			process.argv = argv;
			cwd.mockRestore();
		});
		return runningAppFolder();
	};

	it("is that of the entry file, wherever it is started", () => {
		expect(folderOf(path.join(terminalApp, "main.ts"), { from: webProject })).toBe(terminalApp);
	});

	it("is above a package.json that only says how to read the files beside it", () => {
		expect(folderOf(path.join(terminalApp, "src/main.ts"), { from: webProject })).toBe(terminalApp);
	});

	it("is the current one for a tool, when the binding is asked for there", () => {
		const runner = "node_modules/runner/cli.js";
		expect(folderOf(path.join(terminalApp, runner), { from: terminalApp })).toBe(terminalApp);
		expect(folderOf(path.join(webProject, runner), { from: webProject })).toBeNull();
	});

	it("is that of an installed app, also by the link of its command", () => {
		const installed = path.join(webProject, "node_modules/installed");
		expect(folderOf(path.join(installed, "cli.js"), { from: webProject })).toBe(installed);
		expect(folderOf(path.join(webProject, "bin/installed"), { from: webProject })).toBe(installed);
	});
});
