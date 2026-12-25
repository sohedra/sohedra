import { realpathSync, rmSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { build, createLogger, createServer } from "vite";
import type { Rolldown, ServerOptions } from "vite";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { opentui } from "../../../src/build/vite-plugin.ts";
import { appFolder, writeFiles } from "../../helpers/app-folder.ts";
import { packageFolder } from "../../helpers/processes.ts";

const app = appFolder({
	"package.json": JSON.stringify({ type: "module" }),
	"main.ts": `
		import { createCliRenderer } from "@opentui/core";
		import { mount } from "svelte";
		import App from "./App.svelte";
		import missing from "left-pad";

		console.log(createCliRenderer, mount, App, missing, process.env.NODE_ENV);
	`,
	"App.svelte": "<text>a</text>",
	"warn.svelte.ts": [
		"// A comment, which goes with the types.",
		"interface Size {",
		"	width: number;",
		"}",
		"",
		"export function twice(size: Size): () => number {",
		"	let width = $state(size.width);",
		"	// svelte-ignore state_referenced_locally",
		"	const ignored = width;",
		"	const once = width;",
		"	width += 1;",
		"	return () => width + ignored + once;",
		"}",
	].join("\n"),
});

describe("a bundle by Rolldown alone", () => {
	it("is a production build of Svelte's client without OpenTUI, whatever else is set", async () => {
		// Vite brings Rolldown; it is no dependency of this package.
		const vite = createRequire(
			realpathSync(path.join(packageFolder, "node_modules/vite/package.json")),
		);
		const url = pathToFileURL(vite.resolve("rolldown")).href;
		// Boundary: an import by address has no types.
		const { rolldown } = (await import(url)) as typeof Rolldown;
		vi.stubEnv("NODE_ENV", undefined);
		const bundle = await rolldown({
			input: path.join(app, "main.ts"),
			plugins: [opentui({ compilerOptions: {} })],
			external: ["left-pad"],
			resolve: { conditionNames: ["mine"] },
		});
		const { output } = await bundle.generate();
		vi.unstubAllEnvs();
		const { code, imports } = output[0];
		expect(imports).toEqual(expect.arrayContaining(["@opentui/core", "left-pad"]));
		expect(code).not.toContain("add_locations(from_tree(");
		expect(code).not.toContain("process.env.NODE_ENV");
		expect(code).toContain("function push_renderer");
	});
});

describe("a bundle by Vite", () => {
	it("has one Svelte, whatever a linked package brings", async () => {
		const linked = appFolder({
			"package.json": JSON.stringify({ name: "linked", type: "module" }),
			"index.js": 'export * from "svelte";',
		});
		rmSync(path.join(linked, "node_modules/svelte"));
		writeFiles(linked, {
			"node_modules/svelte/package.json": JSON.stringify({ name: "svelte", main: "index.js" }),
			"node_modules/svelte/index.js": 'export const mount = "a second Svelte";',
		});
		symlinkSync(linked, path.join(app, "node_modules/linked"), "junction");
		writeFiles(app, { "linked.ts": 'import { mount } from "linked"; console.log(mount);' });
		// Boundary: with one entry and no watcher, the result is one bundle.
		const { output } = (await build({
			root: app,
			configFile: false,
			logLevel: "silent",
			plugins: [opentui({ compilerOptions: {} })],
			build: { ssr: "linked.ts", write: false },
		})) as Rolldown.RolldownOutput;
		expect(output[0].code).toContain("function mount(");
		expect(output[0].code).not.toContain("a second Svelte");
	});
});

describe("Vite's dev server", () => {
	const transformed = async (url: string, server: ServerOptions = {}): Promise<string> => {
		// The plugin leaves hot reload out in a test run.
		vi.stubEnv("VITEST", undefined);
		const dev = await createServer({
			root: app,
			configFile: false,
			logLevel: "silent",
			plugins: [opentui({ compilerOptions: {} })],
			server: { middlewareMode: true, ws: false, ...server },
		});
		onTestFinished(async () => {
			vi.unstubAllEnvs();
			await dev.close();
		});
		const result = await dev.environments.ssr.transformRequest(url);
		return result!.code;
	};

	it("leaves the text and the address of a component to Vite", async () => {
		expect(await transformed("/App.svelte?raw")).toContain('"<text>a</text>"');
		expect(await transformed("/App.svelte?url")).toContain('"/App.svelte"');
	});

	it("has hot reload on, but not with server.hmr off", async () => {
		expect(await transformed("/App.svelte")).toContain("swapVersion");
		expect(await transformed("/App.svelte", { hmr: false })).not.toContain("swapVersion");
	});
});

describe("a rune module in TypeScript that Vite builds", () => {
	it("has Svelte's warnings with their place as written, but the ignored ones", async () => {
		const warnings: string[] = [];
		const logger = createLogger("silent");
		logger.warn = (message) => void warnings.push(message);
		await build({
			root: app,
			configFile: false,
			logLevel: "warn",
			customLogger: logger,
			plugins: [opentui({ compilerOptions: {} })],
			build: { ssr: "warn.svelte.ts", write: false },
		});
		const places = warnings.join("\n").match(/warn\.svelte\.ts:\d+:\d+/g);
		expect(places).toEqual(["warn.svelte.ts:10:15"]);
	});
});
