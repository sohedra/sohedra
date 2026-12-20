import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import { BundlePage } from "../kit/kit-bundle.ts";
import type { LazySections, Scripts } from "../kit/kit-bundle.ts";

const PACKAGE = path.resolve(import.meta.dirname, "../..");

/** A component whose main-thread function marks it, and whose text counts taps on the background. */
function counter(name: string): string {
	return `
		<script>
			import { common } from "./common.ts";
			let taps = $state(0);
			function mark(event) {
				"main thread";
				event.currentTarget.setAttribute("title", "marked ${name}");
			}
		</script>
		<view class="${name}" ontap={() => taps++} main-thread:ontap={mark}>
			<text>${name} {taps} {common()}</text>
		</view>
		<style>view { font-family: font-${name} }</style>
	`;
}

/**
 * An app that loads a component in each place an \`import()\` can be. Svelte leaves the one in the
 * effect and what is in the pending boundary out of the main thread's copy.
 */
const FILES = {
	"svelte.config.js": `export default { compilerOptions: { experimental: { async: true } } };`,
	"src/main.ts": `
		import { mountPage } from "@sohedra/lynx-next";
		import App from "./App.svelte";
		import { early } from "./early.ts";
		import("./early-module.ts").then(({ name }) => { early.name = name; });
		mountPage(App);
	`,
	"src/early.ts": `export const early = { name: "none" };`,
	"src/early-module.ts": `export const name = "early module";`,
	"src/common.ts": `let calls = 0; export function common(): string { return "c" + ++calls; }`,
	"src/App.svelte": `
		<script>
			import { mount } from "@sohedra/lynx-next";
			import { chart } from "charts";
			import { Badge, Popup } from "with-components";
			import { early } from "./early.ts";
			let Effect = $state.raw();
			let Tap = $state.raw();
			let shown = $state("");
			$effect(() => {
				chart();
				import("./InEffect.svelte").then((module) => { Effect = module.default; });
			});
		</script>
		<svelte:boundary>
			{const Lazy = $derived((await import("./InBoundary.svelte")).default)}
			<Badge />
			<Lazy />
			{#snippet pending()}<text>loading boundary</text>{/snippet}
		</svelte:boundary>
		{#await import("./InBlock.svelte")}
			<text>loading block</text>
		{:then { default: Lazy }}
			<Lazy />
		{/await}
		<Effect />
		<Tap />
		<view class="load" ontap={async () => { Tap = (await import("./InHandler.svelte")).default; }} />
		<view class="popup" ontap={() => mount(Popup)} />
		<view class="early" ontap={() => { shown = early.name; }}><text>{shown}</text></view>
	`,
	"src/InBoundary.svelte": counter("in-boundary"),
	"src/InBlock.svelte": counter("in-block"),
	"src/InEffect.svelte": counter("in-effect"),
	"src/InHandler.svelte": counter("in-handler"),
	"node_modules/with-components/package.json": `{
		"name": "with-components", "type": "module", "sideEffects": false,
		"exports": { ".": { "svelte": "./index.js" } }
	}`,
	"node_modules/with-components/index.js": `
		export { default as Badge } from "./Badge.svelte";
		export { default as Popup } from "./Popup.svelte";
		export { default as Unused } from "./Unused.svelte";
	`,
	"node_modules/with-components/common.ts": `export const common = () => "lib";`,
	"node_modules/with-components/Badge.svelte": counter("badge"),
	"node_modules/with-components/Popup.svelte": counter("popup-shown"),
	"node_modules/with-components/Unused.svelte": counter("unused"),
	"node_modules/charts/package.json": `{ "name": "charts", "type": "module", "sideEffects": false }`,
	"node_modules/charts/index.js": `
		const drawn = new Map([["chart library", 1]]);
		export function chart() { return drawn; }
	`,
};

function isHandler(url: string): boolean {
	return url.includes("InHandler");
}

describe.each([
	["production", undefined, "https://host/app/lazy-bundle/"],
	["production", "https://cdn/files/", "https://cdn/files/lazy-bundle/"],
	["development", undefined, "https://host/app/lazy-bundle/"],
])("An app with lazy bundles, built for %s with the address %s", (mode, assetPrefix, folder) => {
	let dir = "";
	let scripts: Scripts;
	const bundles = new Map<string, LazySections>();

	beforeAll(async () => {
		dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-lazy-")));
		for (const [file, content] of Object.entries(FILES)) {
			fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
			fs.writeFileSync(path.join(dir, file), content);
		}
		fs.mkdirSync(path.join(dir, "node_modules/@sohedra"));
		fs.symlinkSync(PACKAGE, path.join(dir, "node_modules/@sohedra/lynx-next"));
		fs.symlinkSync(
			path.join(PACKAGE, "node_modules/svelte"),
			path.join(dir, "node_modules/svelte"),
		);

		const output = path.join(dir, "dist");
		const prefix = assetPrefix === undefined ? {} : { ASSET_PREFIX: assetPrefix };
		await promisify(execFile)(process.execPath, ["tests/build/build-app.ts", mode, output, dir], {
			cwd: PACKAGE,
			env: { ...process.env, ...prefix, NODE_ENV: mode },
		});
		// Boundary: `build-app.ts` wrote the encoder's options there, and those of each lazy bundle.
		const { lepusCode, manifest } = JSON.parse(fs.readFileSync(`${output}.json`, "utf8")) as {
			readonly lepusCode: { readonly root: string };
			readonly manifest: Readonly<Record<string, string>>;
		};
		scripts = {
			mainThread: lepusCode.root,
			background: manifest["/.lynx/main/background.js"] ?? "",
		};
		for (const file of fs.readdirSync(`${output}.lazy`)) {
			const { customSections } = JSON.parse(
				fs.readFileSync(path.join(`${output}.lazy`, file), "utf8"),
			) as { readonly customSections: LazySections };
			bundles.set(folder + file.replace(/\.json$/, ""), customSections);
		}
	}, 60_000);

	afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

	function openPage(has = bundles): BundlePage {
		const page = new BundlePage({
			address: "https://host/app/main.lynx.bundle?theme=dark",
			bundles: has,
		});
		page.run(scripts);
		return page;
	}

	it("shows the loading states first, then each component", async () => {
		const page = openPage();
		expect(page.firstFrame).toContain("loading boundary");
		expect(page.firstFrame).toContain("loading block");

		await expect.poll(() => page.engine.markup()).toContain("in-boundary 0");
		await expect.poll(() => page.engine.markup()).toContain("in-block 0");
		await expect.poll(() => page.engine.markup()).toContain("in-effect 0");
		expect(page.engine.markup()).not.toContain("loading");
		expect(page.reported).toEqual([]);
	});

	it.each(["in-boundary", "in-block", "in-effect", "badge"])(
		"runs the functions of %s on both threads",
		async (name) => {
			const page = openPage();
			await expect.poll(() => page.engine.markup()).toContain(`${name} 0`);
			page.tap(name);
			expect(page.engine.markup()).toContain(`title="marked ${name}"`);
			await expect.poll(() => page.engine.markup()).toContain(`${name} 1`);
			expect(page.reported).toEqual([]);
		},
	);

	it("loads a component when a handler asks for it, with its styles", async () => {
		const page = openPage();
		await expect.poll(() => page.engine.markup()).toContain("in-effect 0");
		expect(page.fetched.filter(isHandler)).toEqual([]);

		page.send("load", "tap", {});
		await expect.poll(() => page.engine.markup()).toContain("in-handler 0");
		expect(page.fetched.filter(isHandler)).toHaveLength(1);
		expect(JSON.stringify(page.adopted.at(-1))).toContain("font-in-handler");
		page.tap("in-handler");
		expect(page.engine.markup()).toContain('title="marked in-handler"');
	});

	it("has the main-thread functions of a component that only a handler mounts", async () => {
		const page = openPage();
		page.send("popup", "tap", {});
		await expect.poll(() => page.engine.markup()).toContain("popup-shown 0");
		page.tap("popup-shown");
		expect(page.engine.markup()).toContain('title="marked popup-shown"');
	});

	it("loads a module that the app's entry imports before it mounts the page", async () => {
		const page = openPage();
		await expect.poll(() => page.engine.markup()).toContain("in-effect 0");
		page.send("early", "tap", {});
		await expect.poll(() => page.engine.markup()).toContain("early module");
	});

	it("runs a module that several bundles share once", async () => {
		const page = openPage();
		await expect.poll(() => page.engine.markup()).toContain("in-boundary 0");
		await expect.poll(() => page.engine.markup()).toContain("in-block 0");
		await expect.poll(() => page.engine.markup()).toContain("in-effect 0");
		const counts = [...page.engine.markup().matchAll(/in-\w+ 0 (c\d)/g)].map(([, count]) => count);
		expect(new Set(counts)).toEqual(new Set(["c1", "c2", "c3"]));
	});

	it("keeps the loaded bundles over a reload", async () => {
		const page = openPage();
		await expect.poll(() => page.engine.markup()).toContain("in-effect 0");
		const asked = page.fetched.length;
		page.reload();
		await expect.poll(() => page.engine.markup()).toContain("in-effect 0");
		page.tap("in-effect");
		expect(page.engine.markup()).toContain('title="marked in-effect"');
		expect(page.fetched).toHaveLength(asked);
		expect(page.reported).toEqual([]);
	});

	it("goes on without a bundle that never comes", async () => {
		const others = new Map([...bundles].filter(([url]) => !url.includes("InBlock")));
		const page = openPage(others);
		await expect.poll(() => page.engine.markup()).toContain("in-boundary 0");
		expect(page.engine.markup()).toContain("loading block");
		expect(page.reported).toEqual([]);
	});

	it("leaves what only an effect uses out of the main thread", () => {
		expect(scripts.background).toContain("chart library");
		expect(scripts.mainThread).not.toContain("chart library");
		expect(scripts.mainThread).not.toContain("marked unused");
	});
});
