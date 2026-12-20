import { setImmediate as laterTurn } from "node:timers/promises";

import { afterEach, describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";

import { mount, unmount } from "../../src/page/page.bts.ts";
import * as mainThreadPage from "../../src/page/page.mts.ts";
import { compiled, inAsyncMode } from "../kit/kit-compile.ts";
import type { SourceFiles } from "../kit/kit-compile.ts";
import { TestEngine } from "../kit/kit-engine.ts";
import { endThreads, joinThreads } from "../kit/kit-threads.ts";
import type { Threads, ThreadsSetup } from "../kit/kit-threads.ts";

afterEach(endThreads);

const DIALOG = `
	<script>
		import { getContext, onDestroy } from "svelte";
		const { title, log } = $props();
		const theme = getContext("theme");
		let taps = $state(0);
		onDestroy(() => log?.("closed " + title));
		export function tapsSoFar() { return taps; }
	</script>
	<view class="dialog" ontap={() => taps++}><text>{title} {theme ?? "no theme"} {taps}</text></view>
`;

/** A page that opens dialogs: `open` mounts one, and `bind:this` gives it the element \`place\`. */
const OPENS = `
	import { getAllContexts, setContext } from "svelte";
	import { mount, unmount } from "@sohedra/lynx-next";
	import Dialog from "./Dialog.svelte";
	const { on, log } = $props();
	setContext("theme", "dark");
	const context = getAllContexts();
	let place = $state.raw();
`;

function page(script: string, setup: Partial<ThreadsSetup> = {}) {
	const files: SourceFiles = {
		"Dialog.svelte": DIALOG,
		"Page.svelte": `<script>${OPENS}${script}</script><view class="place" bind:this={place} /><text>page</text>`,
	};
	const engine = new TestEngine();
	const threads = joinThreads({
		engine,
		App: compiled(files, "client", { asBuilt: true }),
		ServerApp: compiled(files, "server", { asBuilt: true }),
		props: {},
		...setup,
	});
	const texts = (): string[] => {
		flushSync();
		threads.sendNow();
		return [...engine.markup().matchAll(/<text>(.*?)<\/text>/g)].map(([, text]) => text ?? "");
	};
	return { engine, texts, threads };
}

/** Taps the first dialog. */
function tapDialog(engine: TestEngine, threads: Threads): void {
	const dialog = engine.find(({ classes }) => classes === "dialog");
	const [listener] = dialog?.listeners ?? [];
	threads.publishEvent(String(listener?.handlerName), {});
}

describe("mount", () => {
	it("puts a component last in the page, with its props and the contexts around the effect", () => {
		const { engine, texts, threads } = page(
			`$effect(() => { mount(Dialog, { props: { title: "Hello" } }); });`,
		);
		threads.renderPage();
		expect(texts()).toEqual(["page", "Hello dark 0"]);

		tapDialog(engine, threads);
		expect(texts()).toEqual(["page", "Hello dark 1"]);
		expect(threads.reported).toEqual({ background: [], mainThread: [] });
	});

	it("gives a component no contexts outside an effect, but for those it is given", () => {
		const given: { open?: () => void } = {};
		const { texts, threads } = page(
			`on(() => { mount(Dialog, { props: { title: "A" } }); mount(Dialog, { context, props: { title: "B" } }); });`,
			{
				props: {
					on: (open: () => void) => {
						given.open = open;
					},
				},
				serverProps: { on: () => {} },
			},
		);
		threads.renderPage();
		given.open?.();
		expect(texts()).toEqual(["page", "A no theme 0", "B dark 0"]);
	});

	it("puts a component in an element, last", () => {
		const { texts, threads } = page(
			`$effect(() => { mount(Dialog, { target: place, props: { title: "In" } }); });`,
		);
		threads.renderPage();
		expect(texts()).toEqual(["In dark 0", "page"]);
	});

	it("returns the component's exports", () => {
		let dialog: { tapsSoFar(): number } | undefined;
		const { engine, texts, threads } = page(
			`$effect(() => on(mount(Dialog, { props: { title: "Hello" } })));`,
			{ props: { on: (mounted: typeof dialog) => void (dialog = mounted) } },
		);
		threads.renderPage();
		texts();
		tapDialog(engine, threads);
		expect(dialog?.tapsSoFar()).toBe(1);
	});

	it("shows what an effect mounts before the background takes the first frame over", () => {
		const { texts, threads } = page(
			`$effect(() => { mount(Dialog, { props: { title: "Early" } }); });`,
		);
		threads.holdToBackground();
		threads.renderPage();
		expect(texts()).toEqual(["page"]);
		threads.releaseToBackground();
		expect(texts()).toEqual(["page", "Early dark 0"]);
	});

	it("throws without a page, and on the main thread", () => {
		expect(() => mount(compiled({ "Page.svelte": "<view />" }, "client"))).toThrow(
			"mount needs a page: call it after mountPage.",
		);
		expect(() => mainThreadPage.mount()).toThrow(
			"mount works in effects and event handlers, not as a component is made.",
		);
	});

	it("works with Svelte's async on", async () => {
		await inAsyncMode(async () => {
			const { texts, threads } = page(
				`$effect(() => { mount(Dialog, { props: { title: "Hello" } }); });`,
			);
			threads.renderPage();
			await laterTurn();
			expect(texts()).toEqual(["page", "Hello dark 0"]);
			endThreads();
		});
	});
});

const CLOSES = `
	let shown = $state(true);
	on(() => { shown = false; });
	$effect(() => {
		if (!shown) return;
		const dialog = mount(Dialog, { props: { title: "One", log } });
		return () => unmount(dialog);
	});
	$effect(() => { mount(Dialog, { props: { title: "Two", log } }); });
`;

function closing() {
	const steps: string[] = [];
	const given: { close?: () => void } = {};
	const opened = page(CLOSES, {
		props: {
			log: (step: string) => steps.push(step),
			on: (close: () => void) => {
				given.close = close;
			},
		},
		serverProps: { on: () => {} },
	});
	opened.threads.renderPage();
	return { ...opened, steps, close: () => given.close?.() };
}

describe("unmount", () => {
	it("takes one component away and leaves the others", () => {
		const { close, steps, texts } = closing();
		expect(texts()).toEqual(["page", "One dark 0", "Two dark 0"]);
		close();
		expect(texts()).toEqual(["page", "Two dark 0"]);
		expect(steps).toEqual(["closed One"]);
	});

	it("does nothing the second time", () => {
		const { threads } = page("");
		threads.renderPage();
		const Page = compiled({ "Page.svelte": "<text>beside</text>" }, "client");
		const mounted = mount(Page);
		unmount(mounted);
		unmount(mounted);
		expect(threads.reported.background).toEqual([]);
	});

	it("happens to what is left when the page reloads, whose new mount starts afresh", async () => {
		const { steps, texts, threads } = closing();
		texts();
		threads.reload();
		await laterTurn();
		expect(steps.sort()).toEqual(["closed One", "closed Two"]);
		expect(texts()).toEqual(["page", "One dark 0", "Two dark 0"]);
		expect(threads.reported).toEqual({ background: [], mainThread: [] });
	});

	it("happens to what is left when the view goes", () => {
		const { steps, texts, threads } = closing();
		texts();
		threads.destroy();
		expect(steps.sort()).toEqual(["closed One", "closed Two"]);
	});

	it("reports what a teardown throws", async () => {
		const { threads } = page("");
		threads.renderPage();
		const Page = compiled(
			{
				"Page.svelte": `<script>import { onDestroy } from "svelte"; onDestroy(() => { throw new Error("no"); });</script>`,
			},
			"client",
		);
		const mounted = mount(Page);
		flushSync();
		unmount(mounted);
		await laterTurn();
		expect(threads.reported.background.map(String)).toEqual(["Error: no"]);
	});
});
