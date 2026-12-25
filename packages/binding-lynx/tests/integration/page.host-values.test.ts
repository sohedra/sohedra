import { describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";

import {
	fontScale,
	globalProps,
	initData,
	innerHeight,
	innerWidth,
} from "../../src/background/page/current-page.ts";
import * as mainThreadPage from "../../src/main-thread/page/current-page.ts";
import { pageOf } from "../helpers/app-page.ts";
import { compiled, compiledCode } from "../helpers/compile.ts";
import type { SourceFiles } from "../helpers/compile.ts";
import { TestEngine } from "../helpers/engine.ts";
import { joinThreads } from "../helpers/threads.ts";
import type { Threads, ThreadsSetup } from "../helpers/threads.ts";

const IMPORT = `import { fontScale, globalProps, initData, innerHeight, innerWidth } from "@sohedra/svelte-lynx";`;

interface HostPage {
	readonly threads: Threads;
	readonly engine: TestEngine;
	/** What the page's text shows once the background's changes are there. */
	text(): string;
	/** The patches the background sent. */
	readonly patches: string[];
}

/** A page whose text is `shown`, an expression, on both threads. */
function hostPage(shown: string, setup: Partial<ThreadsSetup> = {}, script = ""): HostPage {
	const files = {
		"Page.svelte": `<script>\n${IMPORT}\nlet { log } = $props();\n${script}\n</script>\n<text>{JSON.stringify(${shown})}</text>`,
	};
	const engine = new TestEngine();
	const patches: string[] = [];
	const threads = joinThreads({
		engine,
		App: compiled(files, "client", { asBuilt: true }),
		ServerApp: compiled(files, "server", { asBuilt: true }),
		props: {},
		send(params, deliver) {
			patches.push(params.data);
			deliver(params);
		},
		...setup,
	});
	const text = (): string => {
		flushSync();
		threads.sendNow();
		return /<text>(.*)<\/text>/.exec(engine.markup())?.[1] ?? "";
	};
	return { threads, engine, text, patches };
}

describe("The page's data", () => {
	it("is in the first frame, and the same on the background", () => {
		const { threads, text, patches } = hostPage("initData.current", { initData: { a: 1 } });
		threads.holdToBackground();
		threads.renderPage();
		expect(text()).toBe('{"a":1}');

		threads.releaseToBackground();
		expect(text()).toBe('{"a":1}');
		expect(patches).toEqual([]);
	});

	it("gets the keys of an update, whole, and is replaced by a reset", () => {
		const { threads, text } = hostPage("initData.current", {
			initData: { a: 1, deep: { one: 1 } },
		});
		threads.renderPage();
		threads.updateData({ deep: { two: 2 } });
		expect(text()).toBe('{"a":1,"deep":{"two":2}}');

		threads.updateData({ b: 3 }, true);
		expect(text()).toBe('{"b":3}');
	});

	it("runs only what reads a key that changed", () => {
		const heard: unknown[] = [];
		const { threads } = hostPage(
			"1",
			{ initData: { a: 1, b: 1 }, props: { log: (value: unknown) => heard.push(value) } },
			"const a = $derived(initData.current.a);\n$effect(() => log(a));",
		);
		threads.renderPage();
		threads.updateData({ b: 2 });
		expect(heard).toEqual([1]);
		threads.updateData({ a: 2 });
		expect(heard).toEqual([1, 2]);
	});

	it("is what an update says that came before the background took the frame over", () => {
		const { threads, text } = hostPage("initData.current", { initData: { a: 1 } });
		threads.holdToBackground();
		threads.renderPage();
		threads.updateData({ a: 2 });
		expect(text()).toBe('{"a":1}');
		threads.releaseToBackground();
		expect(text()).toBe('{"a":2}');
	});

	it("gets a reload's data, with the props and sizes kept", () => {
		const { threads, text } = hostPage(
			"[initData.current, globalProps.current, innerWidth.current, fontScale.current]",
			{ initData: { a: 1 }, globalProps: { theme: "light" } },
		);
		threads.renderPage();
		threads.updateGlobalProps({ theme: "dark" });
		threads.sendFromHost("onWindowResize", 300, 500);
		threads.sendFromHost("onFontScaleChanged", { scale: 2 });
		threads.reload({ b: 2 });
		expect(text()).toBe('[{"a":1,"b":2},{"theme":"dark"},300,2]');
	});
});

describe("The global props", () => {
	it("are in the first frame, and follow the host's", () => {
		const { threads, text, patches } = hostPage("globalProps.current", {
			globalProps: { theme: "light", kept: 1 },
		});
		threads.renderPage();
		expect(text()).toBe('{"theme":"light","kept":1}');
		expect(patches).toEqual([]);

		threads.updateGlobalProps({ theme: "dark" });
		expect(text()).toBe('{"theme":"dark","kept":1}');
		expect(threads.lynxGlobalProps()).toEqual({ theme: "dark", kept: 1 });
	});
});

describe("The size and the font scale", () => {
	const SHOWN = "[innerWidth.current ?? 0, innerHeight.current ?? 0, fontScale.current ?? 0]";

	it("are undefined in the first frame, and then what Lynx tells", () => {
		const { threads, text, patches } = hostPage(SHOWN);
		threads.renderPage();
		expect(text()).toBe("[0,0,0]");
		expect(patches).toEqual([]);

		threads.sendFromHost("onWindowResize", 392.5, 848);
		expect(text()).toBe("[392.5,848,0]");
		threads.sendFromHost("onFontScaleChanged", { scale: 1.3 });
		threads.sendFromHost("onWindowResize", 848, 392.5);
		expect(text()).toBe("[848,392.5,1.3]");
	});

	it("are kept for an app that starts its page later, as the host's data is", () => {
		const { threads, text } = hostPage(`[...${SHOWN}, initData.current, globalProps.current]`, {
			startsLate: true,
			initData: { a: 1 },
		});
		threads.renderPage();
		threads.sendFromHost("onWindowResize", 10, 20);
		threads.sendFromHost("onFontScaleChanged", { scale: 3 });
		threads.updateData({ b: 2 });
		threads.updateGlobalProps({ theme: "dark" });
		threads.startBackground();
		expect(text()).toBe('[10,20,3,{"a":1,"b":2},{"theme":"dark"}]');
	});
});

describe("The host's values", () => {
	it("are empty without a page, as at the top of a module", () => {
		const { threads } = hostPage("1", { initData: { a: 1 }, globalProps: { b: 1 } });
		threads.renderPage();
		expect(mainThreadPage.initData.current).toEqual({ a: 1 });
		threads.sendFromHost("onWindowResize", 10, 20);
		expect([innerWidth.current, innerHeight.current]).toEqual([10, 20]);

		threads.destroy();
		threads.sendFromHost("onWindowResize", 10, 20);
		const background = [initData, globalProps, innerWidth, innerHeight, fontScale];
		expect(background.map((value) => value.current)).toEqual([
			{},
			{},
			undefined,
			undefined,
			undefined,
		]);
		expect(mainThreadPage.initData.current).toEqual({});
		expect(mainThreadPage.globalProps.current).toEqual({});
	});

	it("reach a main-thread function as they are where it is made", async () => {
		const page = pageOf(
			`<view id="x" main-thread:ontap={tell}></view>`,
			`const tell = $derived.by(() => {
				const width = innerWidth.current;
				return (event) => { "main thread"; event.currentTarget.setAttribute("title", width); };
			});`,
		);
		page.threads.sendFromHost("onWindowResize", 70, 80);
		await page.answered();
		page.tap("x");
		expect(page.title("x")).toBe(70);
		expect(page.errors).toEqual([]);
	});
});

function framed(frame: string, css = ""): SourceFiles {
	const script = "<script>let { data } = $props();</script>";
	return { "Page.svelte": `${script}\n<view>${frame}</view>\n${css}` };
}

describe("A `<frame>`", () => {
	it.each([
		["with an end tag", `<frame src="a" {data} class="b"></frame>`],
		["that closes itself", `<frame src="a" {data} />`],
		[
			"in a block, with another beside it",
			`{#if data}<frame {data}></frame>{/if}<frame\n\tsrc="b"></frame >`,
		],
		["by a dynamic tag", `<svelte:element this={"frame"} {data}></svelte:element>`],
	])("is drawn in the first frame as the background has it: %s", (_, frame) => {
		const files = framed(frame);
		const engine = new TestEngine();
		const props = { data: { a: 1 } };
		const patches: string[] = [];
		const threads = joinThreads({
			engine,
			App: compiled(files, "client", { asBuilt: true }),
			ServerApp: compiled(files, "server", { asBuilt: true }),
			props,
			serverProps: props,
			send: ({ data }) => patches.push(data),
		});
		threads.renderPage();
		expect(engine.markup()).toContain("<frame");
		expect(engine.markup()).not.toContain("lynx-frame");
		expect(patches).toEqual([]);
	});

	it("has the component's own CSS on both threads, as a class of its name has", () => {
		const files = framed(
			`<frame src="a"></frame><view class="frame"></view>`,
			"<style>frame { width: 10px; } .frame { top: 0; }</style>",
		);
		expect(compiledCode(files, "client").match(/svelte-\w+/g)).toHaveLength(2);
		expect(compiledCode(files, "server").match(/svelte-\w+/g)).toHaveLength(2);
	});
});
