import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import { BundlePage } from "../kit/kit-bundle.ts";
import type { Scripts } from "../kit/kit-bundle.ts";

const PACKAGE = path.resolve(import.meta.dirname, "../..");
const SVELTE = fs.realpathSync(path.join(PACKAGE, "node_modules/svelte"));

/**
 * An app whose state and main-thread functions are in files of their own, with two libraries that
 * ship Svelte source, and one whose modules the bundler may drop.
 */
const FILES = {
	"src/main.ts": `
		import { mountPage } from "@sohedra/lynx-next";
		import App from "./App.svelte";
		mountPage(App);
	`,
	"src/cart.svelte.ts": `
		import { Item } from "./item.ts";
		interface Line { readonly item: Item; count: number }
		class Cart {
			lines = $state<Line[]>([{ item: { name: "tea" } as Item, count: 1 }]);
			#total: number = $derived(this.lines.reduce((sum, line) => sum + line.count, 0));
			get total(): number { return this.#total; }
		}
		export const cart = new Cart();
	`,
	"src/item.ts": `export interface Item { readonly name: string }`,
	"src/App.svelte": `
		<script lang="ts">
			import { cart } from "./cart.svelte.ts";
			import { Badge, tally } from "with-exports";
			import Label from "with-field";
			import Frames from "./Frames.svelte";
			import Moves from "./Moves.svelte";
			import { label, showsLabel } from "./label.svelte.ts";
			import { mark } from "./mark.ts";
			import Total from "./Total.svelte";
			import { system } from "./system.ts";
		</script>
		<view class="add" ontap={() => cart.lines[0]!.count++}><Total /></view>
		<view class="tally" ontap={() => tally.up()} main-thread:ontap={mark}><Badge /></view>
		<view class="name" ontap={() => label.next()} main-thread:ontap={showsLabel("title")} />
		<Label text="field" />
		<Moves />
		<Frames />
		<text>{system}</text>
		<view class="framed"><frame src="other"></frame></view>
	`,
	"src/system.ts": `
		import { systemInfo } from "@sohedra/lynx-next";
		export const system = systemInfo.platform + " " + (systemInfo.osVersion ?? "unknown");
	`,
	"src/Frames.svelte": `
		<script>
			import { onAnimationFrame } from "svelte";
			let runs = $state(false);
			let frames = $state(0);
			$effect(() => {
				if (runs) onAnimationFrame((time) => { if (time > 0) frames++; });
			});
		</script>
		<view class="frames" ontap={() => { runs = !runs; }}><text>frames {frames} {runs}</text></view>
	`,
	"src/Moves.svelte": `
		<script>
			import { mainThreadRef, PanGesture, runOnMainThread } from "@sohedra/lynx-next";
			import { grow } from "with-moves";
			import { saver } from "./saver.ts";
			const box = mainThreadRef();
			let saved = $state("");
			const pan = new PanGesture({ minDistance: 4, onUpdate: drag });
			function drag(event) {
				"main thread";
				event.currentTarget.setAttribute("title", "at " + event.params.x);
			}
		</script>
		<view class="drag" main-thread:gesture={pan} />
		<view class="grow" ontap={() => runOnMainThread(grow)(box, 3)} main-thread:ref={box} />
		<text class="save" main-thread:ontap={saver((value) => { saved = value; })}>saved {saved}</text>
	`,
	"src/saver.ts": `
		import { mainThreadRef, runOnBackground } from "@sohedra/lynx-next";
		const taps = mainThreadRef(0);
		export function saver(save: (value: string) => void): () => void {
			return () => {
				"main thread";
				taps.current += 1;
				void runOnBackground((count: number) => save("tap " + count))(taps.current);
			};
		}
	`,
	"node_modules/with-moves/package.json": JSON.stringify({
		name: "with-moves",
		type: "module",
		sideEffects: false,
		main: "index.js",
	}),
	"node_modules/with-moves/index.js": `
		export const grow = (ref, size) => {
			"main thread";
			ref.current.setAttribute("title", "grown " + size);
		};
	`,
	"src/mark.ts": `
		import { clamp, type Range } from "./clamp.ts" with { runtime: "shared" };
		export default function unused(): void {}
		export function mark(event: { currentTarget: { setAttribute(name: string, value: unknown): void } }): void {
			"main thread";
			const range: Range = { min: 0, max: LIMIT };
			event.currentTarget.setAttribute("title", clamp(50, range));
		}
		const LIMIT = 9 as const;
	`,
	"src/clamp.ts": `
		export interface Range { readonly min: number; readonly max: number }
		export function clamp(value: number, { min, max }: Range): number {
			return Math.min(max, Math.max(min, value));
		}
	`,
	"src/label.svelte.ts": `
		let text: string = $state("first");
		export const label = { next(): void { text = "</script> second"; } };
		export function showsLabel(name: string): unknown {
			return (event: any): void => {
				"main thread";
				event.currentTarget.setAttribute(name, text);
			};
		}
	`,
	"src/Total.svelte": `
		<script>
			import { cart } from "./cart.svelte.ts";
		</script>
		<text>total {cart.total}</text>
	`,
	"node_modules/with-exports/package.json": JSON.stringify({
		name: "with-exports",
		type: "module",
		exports: { ".": { svelte: "./index.js" } },
	}),
	"node_modules/with-exports/index.js": `
		export { default as Badge } from "./Badge.svelte";
		export { tally } from "./tally.svelte.js";
	`,
	"node_modules/with-exports/tally.svelte.js": `
		let count = $state(0);
		export const tally = { get count() { return count; }, up() { count++; } };
	`,
	"node_modules/with-exports/Badge.svelte": `
		<script>
			import { onMount } from "svelte";
			import { tally } from "./tally.svelte.js";
			let mounted = $state(false);
			onMount(() => { mounted = true; });
		</script>
		<text class="badge">badge {tally.count}{mounted ? "!" : ""}</text>
		<style>.badge { color: red }</style>
	`,
	"node_modules/with-field/package.json": JSON.stringify({
		name: "with-field",
		svelte: "Label.svelte",
		main: "compiled-for-the-web.js",
	}),
	"node_modules/with-field/Label.svelte": `
		<script>let { text } = $props();</script>
		<text>{text}</text>
	`,
	"node_modules/with-field/compiled-for-the-web.js": `throw new Error("The web's copy ran.");`,
};

describe.each(["production", "development"])("A %s build", (mode) => {
	let dir = "";
	let scripts: Scripts;

	beforeAll(async () => {
		dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-modules-")));
		for (const [file, content] of Object.entries(FILES)) {
			fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
			fs.writeFileSync(path.join(dir, file), content);
		}
		fs.mkdirSync(path.join(dir, "node_modules/@sohedra"));
		fs.symlinkSync(PACKAGE, path.join(dir, "node_modules/@sohedra/lynx-next"));
		fs.symlinkSync(SVELTE, path.join(dir, "node_modules/svelte"));
		// Its own install of Svelte, as a package manager gives a library that asks for another version.
		fs.cpSync(SVELTE, path.join(dir, "node_modules/with-exports/node_modules/svelte"), {
			recursive: true,
		});

		const output = path.join(dir, "dist");
		await promisify(execFile)(process.execPath, ["tests/build/build-app.ts", mode, output, dir], {
			cwd: PACKAGE,
			env: { ...process.env, NODE_ENV: mode },
		});
		// Boundary: `build-app.ts` wrote the encoder's options there.
		const { lepusCode, manifest } = JSON.parse(fs.readFileSync(`${output}.json`, "utf8")) as {
			readonly lepusCode: { readonly root: string };
			readonly manifest: Readonly<Record<string, string>>;
		};
		scripts = {
			mainThread: lepusCode.root,
			background: manifest["/.lynx/main/background.js"] ?? "",
		};
	}, 60_000);

	afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

	function openPage(): BundlePage {
		const page = new BundlePage();
		page.run(scripts);
		return page;
	}

	it("shares the state of a .svelte.ts file between components, from the first frame", async () => {
		const page = openPage();
		expect(page.firstFrame).toContain("total 1");

		page.send("add", "tap", {});
		await expect.poll(() => page.engine.markup()).toContain("total 2");
		expect(page.reported).toEqual([]);
	});

	it("runs a library's components and state on the app's copy of Svelte", async () => {
		const page = openPage();
		expect(page.firstFrame).toContain("badge 0");
		await expect.poll(() => page.engine.markup()).toContain("badge 0!");

		page.send("tally", "tap", {});
		await expect.poll(() => page.engine.markup()).toContain("badge 1!");
		expect(page.reported).toEqual([]);
	});

	it("runs main-thread functions of other files, with what both threads import", () => {
		const page = openPage();
		page.tap("tally");
		expect(page.engine.markup()).toContain('class="tally" title=9');
		expect(page.reported).toEqual([]);
	});

	it("gives a main-thread function the state of its .svelte.ts file", async () => {
		const page = openPage();
		page.tap("name");
		expect(page.engine.markup()).toContain('class="name" title="first"');

		await expect
			.poll(() => {
				page.tap("name");
				return page.engine.markup();
			})
			.toContain('class="name" title="</script> second"');
		expect(page.reported).toEqual([]);
	});

	it("runs a library's function that only a background call has", async () => {
		const page = openPage();
		page.send("grow", "tap", {});
		await expect.poll(() => page.engine.markup()).toContain('class="grow" title="grown 3"');
		expect(page.reported).toEqual([]);
	});

	it("calls the background from a function of a module", async () => {
		const page = openPage();
		page.tap("save");
		page.tap("save");
		await expect.poll(() => page.engine.markup()).toContain("saved tap 2");
		expect(page.reported).toEqual([]);
	});

	it("runs a gesture's function, which both threads gave one id", async () => {
		const page = openPage();
		const dragged = page.engine.find(({ classes }) => classes === "drag");
		if (dragged === undefined) throw new Error("No .drag.");
		await expect.poll(() => page.engine.markup()).toContain("badge 0!");
		page.engine.gesture(dragged, 0, "onUpdate", { x: 4 });

		expect(page.engine.markup()).toContain('class="drag" flatten=false title="at 4"');
		expect(page.patches).not.toEqual([]);
		expect(page.patches.join()).not.toContain("main-thread:gesture");
		expect(page.reported).toEqual([]);
	});

	it("gives a module the system's information, as each thread has it", async () => {
		const page = openPage();
		expect(page.firstFrame).toContain("Android unknown");
		await expect.poll(() => page.engine.markup()).toContain("Android 16");
		expect(page.reported).toEqual([]);
	});

	it("runs Svelte's onAnimationFrame until its effect ends", async () => {
		const page = openPage();
		expect(page.firstFrame).toContain("frames 0 false");
		page.send("frames", "tap", {});
		await expect.poll(() => page.engine.markup()).toMatch(/frames [3-9]\d* true/);

		page.send("frames", "tap", {});
		await expect.poll(() => page.engine.markup()).toMatch(/frames \d+ false/);
		const stopped = page.engine.markup();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(page.engine.markup()).toBe(stopped);
		expect(page.reported).toEqual([]);
	});

	it("draws a frame in another element", () => {
		const page = openPage();
		expect(page.firstFrame).toContain('<view class="framed"><frame src="other">');
		expect(page.reported).toEqual([]);
	});

	it("takes the source a package names in its svelte field", () => {
		const page = openPage();
		expect(page.firstFrame).toContain("field");
		expect(page.reported).toEqual([]);
	});
});
