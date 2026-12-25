import path from "node:path";

import { expect, it } from "vitest";

import { exportsOf, packageIn, sveltePackages } from "../../src/build/packages.ts";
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
