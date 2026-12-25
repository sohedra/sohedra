import { describe, expect, it } from "@rstest/core";

import { Op } from "../../src/shared/messages/ops.ts";
import { AppPage, pageOf } from "../helpers/app-page.ts";

/** Nothing on the background has what it gave the main thread: its engine tells it so. */
async function collected(page: AppPage): Promise<void> {
	for (const gone of page.threads.observers) {
		gone();
	}
	await page.answered();
}

describe("what the threads keep for each other", () => {
	it("a module's functions work on, over removals and reloads", async () => {
		const page = pageOf(
			`{#if shown}<view id="one" main-thread:ontap={tap}></view>{/if}<view id="two" main-thread:ontap={tap}></view>`,
			"",
			{ shown: true },
			{
				module: `const save = (text) => text + "!";
				const count = mainThreadRef(0);
				const tap = (event) => { "main thread"; const target = event.currentTarget; count.current++; runOnBackground(save)(count.current).then((value) => target.setAttribute("title", value)); };`,
			},
		);
		await page.answered();
		const titleAfterTap = async (id: string): Promise<unknown> => {
			page.tap(id);
			await page.answered();
			return page.title(id);
		};
		expect(await titleAfterTap("one")).toBe("1!");
		expect(await titleAfterTap("two")).toBe("2!");
		page.update({ shown: false });
		expect(await titleAfterTap("two")).toBe("3!");

		page.threads.reload();
		await page.answered();
		expect(page.title("two")).toBeUndefined();
		expect(await titleAfterTap("two")).toBe("1!");
		page.update({ shown: true });
		expect(await titleAfterTap("one")).toBe("2!");

		page.threads.reload();
		await collected(page);
		expect(await titleAfterTap("two")).toBe("1!");
		expect(page.errors).toEqual([]);
	});

	it("a ref moves between elements, is null without one, and comes again once it was freed", async () => {
		const page = new AppPage(
			`<view id="one" main-thread:ref={a === 1 ? box : null} main-thread:ontap={show}></view>
			<view id="two" main-thread:ref={a === 2 ? box : null}></view>`,
			`const box = mainThreadRef();
			const show = (event) => { "main thread"; box.current?.setAttribute("alt", "seen"); };`,
			{ a: 1 },
		);
		page.threads.holdToBackground();
		page.threads.renderPage();
		/** Which elements the function wrote on, by the ref it holds. */
		const seen = async (): Promise<string[]> => {
			page.byId("one").attributes.delete("alt");
			page.byId("two").attributes.delete("alt");
			page.tap("one");
			await page.answered();
			return ["one", "two"].filter((id) => page.byId(id).attributes.get("alt") === "seen");
		};
		expect(await seen()).toEqual(["one"]);
		await page.takenOver();
		expect(await seen()).toEqual(["one"]);
		page.update({ a: 2 });
		expect(await seen()).toEqual(["two"]);
		page.update({ a: 0 });
		expect(await seen()).toEqual([]);

		await collected(page);
		page.update({ a: 1 });
		page.threads.reload();
		await page.answered();
		expect(await seen()).toEqual(["one"]);
		expect(page.errors).toEqual([]);
	});

	it("a component mounted beside the page has its functions, until a reload or the end", async () => {
		const log: string[] = [];
		const page = pageOf(
			`<view id="open" ontap={open}></view><view id="close" ontap={close}></view>`,
			`import Dialog from "./Dialog.svelte";
			let dialogs = [];
			const open = () => { dialogs.push(mount(Dialog, { props: { log, name: "d" + dialogs.length } })); };
			const close = () => { unmount(dialogs.pop()); };`,
			{ log: (line: string) => log.push(line) },
			{
				files: {
					"Dialog.svelte": `<script>
						let { name, log } = $props();
						$effect(() => { log("up " + name); return () => log("down " + name); });
					</script>
					<view id={name} main-thread:ontap={(event) => { "main thread"; event.currentTarget.setAttribute("title", name); }}><text>{name}</text></view>`,
				},
			},
		);
		const act = async (step: () => void): Promise<string[]> => {
			step();
			await page.answered();
			return log.splice(0);
		};
		expect(await act(() => page.tap("open"))).toEqual(["up d0"]);
		expect(await act(() => page.tap("open"))).toEqual(["up d1"]);
		page.tap("d1");
		expect(page.title("d1")).toBe("d1");
		expect(await act(() => page.tap("close"))).toEqual(["down d1"]);
		expect(page.texts()).toEqual(["d0"]);

		expect(await act(() => page.threads.reload())).toEqual(["down d0"]);
		expect(page.texts()).toEqual([]);
		expect(await act(() => page.tap("open"))).toEqual(["up d0"]);
		page.tap("d0");
		expect(page.title("d0")).toBe("d0");
		expect(await act(() => page.threads.destroy())).toEqual(["down d0"]);
		expect(page.errors).toEqual([]);
	});

	it("lets go of a background function that an element of an earlier run had too", async () => {
		const ran: unknown[] = [];
		const page = new AppPage(
			`{#if a === 0}<list><list-item item-key="k" main-thread:ontap={tap}><text>r</text></list-item></list>{/if}`,
			`let { a = 0, log } = $props();
			hooks.log = log ?? (() => {});`,
			{ a: 0, log: (line: unknown) => ran.push(line) },
			{
				mainProps: { a: 0 },
				module: `const hooks = { log: () => {} };
				const save = () => { hooks.log("ran"); };
				const tap = () => { "main thread"; void runOnBackground(save)(); };`,
			},
		);
		page.engine.rowsOnScreen = 0;
		page.start();
		page.threads.runIdle();
		await page.answered();
		page.threads.reload();
		await page.answered();
		const id = Number(/"background\\*":\[(\d+)\]/.exec(JSON.stringify(page.patches))?.[1]);

		page.update({ a: 1 });
		await page.answered();
		const before = page.patches.length;
		// The main thread has none of it: a call would come only from a function the background freed.
		page.threads.tellBackground({ t: "call", call: 1, function: id, args: "[]" }, 1);
		await page.answered();

		expect(ran).toEqual([]);
		expect(page.patches.slice(before).map(({ ops }) => ops)).toEqual([
			[Op.Reply, expect.objectContaining({ call: 1, ok: false })],
		]);
	});

	it("frees a ref that only runOnMainThread was given", async () => {
		const page = new AppPage(
			`<view id="go" ontap={() => runOnMainThread(read)(box)}><text>go</text></view>`,
			`const box = mainThreadRef(3);
			const read = (given) => { "main thread"; return given.current; };`,
			{},
		).start();
		await page.answered();
		page.tap("go");
		await page.answered();
		const before = page.patches.length;

		expect(page.threads.observers).toHaveLength(1);
		page.threads.observers[0]?.();
		await page.answered();

		const sent = page.patches.slice(before).map(({ ops }) => ops);
		expect(sent).toEqual([[Op.FreeRef, expect.any(Number)]]);
	});

	it("frees a module's ref in the run there is by then", async () => {
		const page = new AppPage(
			`<view id="go" ontap={() => runOnMainThread(read)(box)}><text>go</text></view>`,
			"",
			{},
			{
				module: `const box = mainThreadRef(3);
				const read = (given) => { "main thread"; return given.current; };`,
			},
		).start();
		await page.answered();
		page.tap("go");
		await page.answered();
		page.threads.reload();
		await page.answered();
		const before = page.patches.length;

		page.threads.observers[0]?.();
		await page.answered();

		const sent = page.patches.slice(before).map(({ run, ops }) => [run, ops]);
		expect(sent).toEqual([[1, [Op.FreeRef, expect.any(Number)]]]);
	});

	it("takes undefined for no value, as the background does", async () => {
		const page = new AppPage(
			`<view id="v" title="x" main-thread:ontap={clear}><text>x</text></view>`,
			`const clear = (event) => { "main thread"; event.currentTarget.setAttribute("title", undefined); };`,
			{},
		).start();
		await page.answered();

		page.tap("v");

		expect(page.byId("v").attributes.has("title")).toBe(false);
		expect(page.errors).toEqual([]);
	});
});

describe("a data-* attribute that a main-thread function set", () => {
	it("stays when the background removes another key, until the function removes it", async () => {
		const page = new AppPage(
			`<view id="v" data-a={a === 0 ? "1" : null} main-thread:ontap={mark}><text>x</text></view>`,
			`function mark(event) { "main thread"; const target = event.currentTarget; target.setAttribute("data-b", box.current++ === 0 ? "2" : null); }
			const box = mainThreadRef(0);`,
			{ a: 0 },
		).start();
		await page.answered();
		page.tap("v");
		await page.answered();
		expect(page.byId("v").dataset).toEqual({ a: "1", b: "2" });

		page.update({ a: 1 });
		await page.answered();

		expect(page.errors).toEqual([]);
		expect(page.byId("v").dataset).toEqual({ b: "2" });
		page.tap("v");
		await page.answered();
		expect(page.byId("v").dataset).toEqual({});
	});
});

describe("a runOnMainThread call that waits over a reload", () => {
	it("frees nothing in the next run, whose element still has the function", async () => {
		const page = new AppPage(
			`<view id="v" main-thread:ontap={tap}><text>x</text></view><view id="go" ontap={go}><text>go</text></view>`,
			`const go = () => { runOnMainThread(tap)("hold").catch(() => {}); };`,
			{},
			{
				module: `const save = (text) => text;
				const tap = (event) => { "main thread"; if (event === "hold") return new Promise(() => {}); runOnBackground(save)("x"); };`,
			},
		).start();
		await page.answered();
		page.tap("go");
		await page.answered();
		const before = page.patches.length;

		page.threads.reload();
		await page.answered();

		const sent = page.patches.slice(before).map(({ ops }) => ops);
		expect(sent).toHaveLength(1);
		expect(page.errors).toEqual([]);
	});
});
