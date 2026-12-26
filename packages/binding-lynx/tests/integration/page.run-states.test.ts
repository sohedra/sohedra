import { describe, expect, it } from "@rstest/core";

import { AppPage, drawnPage, pageOf } from "../helpers/app-page.ts";
import type { AppPageSetup } from "../helpers/app-page.ts";

const GONE = "The page is gone: the call can't be answered.";

/** A page that shows the host's `n`, then its label; `fail` has its script throw. */
function dataPage(props: Record<string, unknown> = {}, setup: AppPageSetup = {}): AppPage {
	return new AppPage(
		`<view id="v"><text>{initData.current.n ?? "none"}</text><text>{label}</text></view>`,
		`let { label = "l", fail = false } = $props(); if (fail) throw new Error("boom");`,
		{ label: "l", ...props },
		{ mainProps: { label: "l" }, initData: { n: 0 }, ...setup },
	);
}

/** A page before the background has it, which shows what was tapped. */
function tapsPage(): AppPage {
	return drawnPage(
		`<view id="a" ontap={() => (tapped += "a")} /><view id="b" ontap={() => (tapped += "b")} /><text>{tapped}</text>`,
		`let tapped = $state("");`,
	);
}

describe("a run's states", () => {
	it("shows the last data that came while it waited for the first frame, and all after", async () => {
		const page = dataPage();
		page.threads.holdToBackground();
		page.threads.renderPage();
		page.threads.updateData({ n: 1 });
		page.threads.updateData({ n: 2 });
		expect(page.texts()).toEqual(["0", "l"]);

		await page.takenOver();
		expect(page.texts()).toEqual(["2", "l"]);
		page.threads.updateData({ n: 3 });
		await page.answered();
		expect(page.texts()).toEqual(["3", "l"]);
		page.threads.updateData({ m: 1 }, true);
		await page.answered();
		expect(page.texts()).toEqual(["none", "l"]);
		page.update({ label: "x" });
		page.threads.updateData({ n: 9 });
		await page.answered();
		expect(page.texts()).toEqual(["9", "x"]);
		expect(page.errors).toEqual([]);
	});

	it("hears, in order, the events that came while it waited for the first frame", async () => {
		const page = tapsPage();
		page.tap("a");
		page.tap("b");
		page.tap("a");
		expect(page.texts()).toEqual([""]);

		await page.takenOver();
		expect(page.texts()).toEqual(["aba"]);
		page.tap("b");
		await page.answered();
		expect(page.texts()).toEqual(["abab"]);
		expect(page.errors).toEqual([]);
	});

	it("a reload before the handover leaves the old run's events unheard", async () => {
		const page = tapsPage();
		page.tap("a");
		page.threads.reload();
		await page.takenOver();
		expect(page.texts()).toEqual([""]);

		page.tap("b");
		await page.answered();
		expect(page.texts()).toEqual(["b"]);
		expect(page.errors).toEqual([]);
	});

	it("goes on from a first frame that nothing differs from", async () => {
		const page = dataPage();
		page.threads.holdToBackground();
		page.threads.renderPage();
		await page.takenOver();
		expect(page.patches).toEqual([]);

		page.update({ label: "x" });
		page.threads.updateData({ n: 1 });
		await page.answered();
		expect(page.texts()).toEqual(["1", "x"]);
		expect(page.errors).toEqual([]);
	});

	it("a reload before the handover shows the new run, whose screen the old frame's message leaves", async () => {
		const page = dataPage();
		page.threads.holdToBackground();
		page.threads.renderPage();
		page.threads.updateData({ n: 1 });
		page.threads.reload({ r: 1 });
		await page.answered();
		expect(page.texts()).toEqual(["1", "l"]);

		await page.takenOver();
		expect(page.texts()).toEqual(["1", "l"]);
		page.threads.updateData({ n: 2 });
		page.update({ label: "x" });
		await page.answered();
		expect(page.texts()).toEqual(["2", "x"]);
		expect(page.errors).toEqual([]);
	});

	it("a reload that the main thread is through with first shows nothing more of the old run", async () => {
		const page = dataPage();
		page.threads.holdToBackground();
		page.threads.renderPage();
		page.threads.reloadMainThread();
		await page.takenOver();
		page.update({ label: "x" });
		page.threads.updateData({ n: 5 });
		await page.answered();
		expect(page.texts()).toEqual(["0", "l"]);

		page.threads.reloadBackground();
		await page.answered();
		expect(page.texts()).toEqual(["5", "x"]);
		page.update({ label: "y" });
		await page.answered();
		expect(page.texts()).toEqual(["5", "y"]);
		expect(page.errors).toEqual([]);
	});

	it("the first run that fails shows nothing, and a reload shows the page", async () => {
		const page = dataPage({ fail: true });
		page.threads.holdToBackground();
		page.threads.renderPage();
		await page.takenOver();
		page.threads.updateData({ n: 1 });
		page.update({ label: "x" });
		await page.answered();
		expect(page.engine.markup()).toBe("");
		expect(page.errors).toEqual([expect.stringContaining("Error: boom")]);

		page.props["fail"] = false;
		page.threads.reload();
		await page.answered();
		expect(page.texts()).toEqual(["1", "x"]);
		page.threads.updateData({ n: 2 });
		await page.answered();
		expect(page.texts()).toEqual(["2", "x"]);
		expect(page.errors).toHaveLength(1);
	});

	it("a later run that fails leaves the screen as it was, and the next reload shows the page", async () => {
		const page = dataPage().start();
		await page.answered();
		page.props["fail"] = true;
		page.threads.reload();
		await page.answered();
		page.threads.updateData({ n: 1 });
		page.update({ label: "x" });
		await page.answered();
		expect(page.texts()).toEqual(["0", "l"]);
		expect(page.errors).toEqual([expect.stringContaining("Error: boom")]);

		page.props["fail"] = false;
		page.threads.reload();
		await page.answered();
		expect(page.texts()).toEqual(["1", "x"]);
		expect(page.errors).toHaveLength(1);
	});

	it("a late answer of an ended run reaches no function of the next", async () => {
		const resolves: ((value: unknown) => void)[] = [];
		const page = pageOf(
			`<view id="v" main-thread:ontap={tap}></view>`,
			`const slow = () => new Promise((resolve) => log(resolve));
			const tap = (event) => { "main thread"; const target = event.currentTarget; runOnBackground(slow)().then((value) => target.setAttribute("title", value), () => {}); };`,
			{ log: (resolve: (value: unknown) => void) => resolves.push(resolve) },
			{ mainProps: {} },
		);
		await page.answered();
		page.tap("v");
		await page.answered();
		page.threads.reload();
		await page.answered();
		page.tap("v");
		await page.answered();
		expect(resolves).toHaveLength(2);

		resolves[0]?.("old");
		await page.answered();
		expect(page.title("v")).toBeUndefined();
		resolves[1]?.("new");
		await page.answered();
		expect(page.title("v")).toBe("new");
		expect(page.errors).toEqual([]);
	});

	it("an ended run sends nothing, also for an answer that comes late", async () => {
		const resolves: ((value: unknown) => void)[] = [];
		const page = new AppPage(
			`<view id="v" main-thread:ontap={tap}><text>x</text></view>`,
			`let { log } = $props();
			const slow = () => new Promise((resolve) => log(resolve));
			const tap = () => { "main thread"; runOnBackground(slow)().catch(() => {}); };`,
			{ log: (resolve: (value: unknown) => void) => resolves.push(resolve) },
			{ mainProps: {} },
		).start();
		await page.answered();
		page.tap("v");
		await page.answered();
		page.threads.reload();
		await page.answered();
		const before = page.patches.length;

		resolves[0]?.("late");
		await page.answered();

		expect(resolves).toHaveLength(1);
		expect(page.patches).toHaveLength(before);
	});

	it("a run that failed before the engine rendered draws no first frame", async () => {
		const page = dataPage({ fail: true });
		await page.answered();
		expect(page.patches.map(({ notStarted }) => notStarted)).toEqual([true]);

		page.threads.renderPage();
		await page.answered();

		expect(page.threads.toBackground).toEqual([]);
		expect(page.engine.markup()).toBe("");
	});

	it("a run that failed as it took the first frame over sends nothing after", async () => {
		const page = dataPage({}, { mainProps: { label: "drawn" }, failsToSend: 1 });
		page.threads.renderPage();
		await page.answered();
		expect(page.patches.map(({ notStarted }) => notStarted)).toEqual([undefined, true]);

		page.threads.updateData({ n: 5 });
		page.update({ label: "third" });
		await page.answered();

		expect(page.errors).toEqual(["Error: not sent"]);
		expect(page.patches).toHaveLength(2);
	});

	it("a run that fails behind its first frame sends only that, and the frame goes", async () => {
		const page = dataPage({ fail: true }, { startsLate: true });
		page.threads.renderPage();
		expect(page.engine.markup()).not.toBe("");
		page.threads.startBackground();
		await page.answered();

		page.threads.updateData({ n: 1 });
		page.update({ label: "x" });
		await page.answered();

		expect(page.patches.map(({ notStarted }) => notStarted)).toEqual([true]);
		expect(page.engine.markup()).toBe("");
		expect(page.threads.flushes).toEqual([{}]);
	});

	it("only the patch that shows new data says so", async () => {
		const page = dataPage().start();
		await page.answered();
		const before = page.patches.length;

		page.threads.updateData({ n: 5 });
		page.update({ label: "x" });

		expect(page.patches.slice(before).map(({ dataUpdated }) => dataUpdated)).toEqual([
			true,
			undefined,
		]);
	});

	it.each([
		["the first run", false],
		["a run after a reload", true],
	])("takes away an app whose effect throws as %s starts", async (_, reloads) => {
		const log: string[] = [];
		const page = new AppPage(
			`<view id="v" bind:this={view}><text>{label}</text></view>`,
			`import Beside from "./Beside.svelte";
			let { label = "l", fail = false, log } = $props();
			let view = $state();
			$effect(() => { log?.("app " + label); return () => log?.("app gone"); });
			$effect(() => { mount(Beside, { props: { log } }); });
			$effect(() => { if (fail) view.invoke("boundingClientRect").catch((error) => log?.(error.message)); });
			$effect(() => { if (fail) throw new Error("effect"); });`,
			{ label: "l", fail: !reloads, log: (line: string) => log.push(line) },
			{
				mainProps: { label: "l" },
				files: {
					"Beside.svelte": `<script>
						let { log } = $props();
						$effect.pre(() => () => log("beside gone"));
					</script><text>beside</text>`,
				},
			},
		).start();
		await page.answered();
		if (reloads) {
			log.length = 0;
			page.props["fail"] = true;
			page.threads.reload();
			await page.answered();
			// What the run before left.
			expect(log.splice(0, 2).sort()).toEqual(["app gone", "beside gone"]);
		}
		expect(log.sort()).toEqual([
			"The page is gone: the call can't be answered.",
			"app gone",
			"app l",
			"beside gone",
		]);
		expect(page.errors).toEqual([expect.stringContaining("Error: effect")]);

		log.length = 0;
		page.update({ label: "x" });
		await page.answered();
		expect(log).toEqual([]);

		page.props["fail"] = false;
		page.threads.reload();
		await page.answered();
		expect(log).toEqual(["app x"]);
		expect(page.engine.markup()).toBe('<view id="v"><text>x</text></view><text>beside</text>');
		expect(page.errors).toHaveLength(1);
	});

	it("takes away an app that failed as it took the first frame over", async () => {
		const log: unknown[] = [];
		const page = new AppPage(
			`<view id="v"><text>{label}</text></view>`,
			`let { label = "l", log } = $props();
			$effect(() => () => log?.("gone"));`,
			{ label: "l", log: (line: unknown) => log.push(line) },
			{ mainProps: { label: "drawn" }, failsToSend: 1 },
		).start();
		await page.answered();
		expect(log).toEqual(["gone"]);

		page.threads.reload();
		await page.answered();
		expect(log).toEqual(["gone"]);
		expect(page.engine.markup()).toBe('<view id="v"><text>l</text></view>');
	});

	it("reports a later patch that can't be sent", async () => {
		const page = dataPage({}, { failsToSend: 1 }).start();
		await page.answered();
		expect(page.patches).toEqual([]);

		page.update({ label: "x" });

		expect(page.errors).toEqual(["Error: not sent"]);
	});

	it("an answer to an ended run's call isn't the next run's", async () => {
		const log: unknown[] = [];
		const page = new AppPage(
			`<view id="v" ontap={() => runOnMainThread(wait)().then(log)}><text>x</text></view>`,
			`let { log } = $props();
			const wait = () => { "main thread"; return new Promise(() => {}); };`,
			{ log: (value: unknown) => log.push(value) },
			{ mainProps: {} },
		).start();
		await page.answered();
		page.threads.reload();
		await page.answered();
		page.tap("v");
		await page.answered();

		page.threads.tellBackground({ t: "reply", call: 1, ok: true, json: '"old"' }, 0);
		await page.answered();
		expect(log).toEqual([]);

		page.threads.tellBackground({ t: "reply", call: 1, ok: true, json: '"own"' }, 1);
		await page.answered();
		expect(log).toEqual(["own"]);
	});

	it("the end rejects what a main-thread function waits for, and flushes nothing", async () => {
		const page = new AppPage(
			`<view id="v" main-thread:ontap={tap}><text>x</text></view>`,
			`			const slow = () => new Promise(() => {});
			const tap = (event) => {
				"main thread";
				const target = event.currentTarget;
				target.setAttribute("title", "waits");
				runOnBackground(slow)().catch((error) => target.setAttribute("title", error.message));
			};`,
			{},
		).start();
		await page.answered();
		const view = page.byId("v");
		const before = page.threads.flushes.length;

		page.tap("v");
		page.threads.destroy();
		await page.answered();

		expect(view.attributes.get("title")).toBe("The page is gone: the call can't be answered.");
		expect(page.threads.flushes).toHaveLength(before);
	});

	it("draws one first frame, however often the engine renders", async () => {
		const page = dataPage().start();
		page.threads.renderPage();
		await page.answered();

		expect(page.engine.markup()).toBe('<view id="v"><text>0</text><text>l</text></view>');
		expect(page.threads.toBackground.filter(({ t }) => t === "drawn")).toHaveLength(1);
	});

	it("a reload and the end each reject what waits for the main thread", async () => {
		const log: string[] = [];
		const page = pageOf(
			`<view id="v" ontap={go} bind:this={view}></view>`,
			`let view = $state();
			const wait = () => { "main thread"; return new Promise(() => {}); };
			const now = (value) => { "main thread"; return value + 1; };
			const go = () => {
				runOnMainThread(wait)().catch((error) => log("wait: " + error.message));
				runOnMainThread(now)(1).then((value) => log("now: " + value), (error) => log("now: " + error.message));
				view.invoke("boundingClientRect").catch((error) => log("invoke: " + error.message));
			};`,
			{ log: (line: string) => log.push(line) },
			{ mainProps: {} },
		);
		await page.answered();
		page.tap("v");
		await page.answered();
		expect(log).toEqual(["now: 2"]);
		page.threads.reload();
		await page.answered();
		expect(log.splice(0).sort()).toEqual([`invoke: ${GONE}`, "now: 2", `wait: ${GONE}`]);

		page.tap("v");
		page.threads.destroy();
		await page.answered();
		expect(log.sort()).toEqual([`invoke: ${GONE}`, `now: ${GONE}`, `wait: ${GONE}`]);
	});
});

describe("a call made after the page ended", () => {
	it("is rejected on both threads", async () => {
		const log: string[] = [];
		let late = (): void => {};
		const page = pageOf(
			`<view id="v" main-thread:ontap={tap}></view>`,
			`let { log, keep } = $props();
			const now = () => { "main thread"; };
			keep(() => runOnMainThread(now)().catch((error) => log("background: " + error.message)));
			const tell = (text) => log(text);
			const tap = () => { "main thread"; const again = () => runOnBackground(tell)("no").catch((error) => { globalThis.lateCall = error.message; }); runOnBackground(() => new Promise(() => {}))().catch(again); };`,
			{
				log: (line: string) => log.push(line),
				keep: (call: () => void) => {
					late = call;
				},
			},
			{ mainProps: { keep: () => {} } },
		);
		await page.answered();
		page.tap("v");
		await page.answered();
		page.threads.destroy();
		late();
		await page.answered();
		expect(log).toEqual([`background: ${GONE}`]);
		expect(Reflect.get(globalThis, "lateCall")).toBe(GONE);
	});
});

describe("the page of a view", () => {
	it("starts with what the host sent before it", async () => {
		const page = dataPage({}, { startsLate: true });
		page.threads.renderPage();
		page.threads.updateData({ n: 1 });
		expect(page.texts()).toEqual(["0", "l"]);
		page.threads.startBackground();
		await page.answered();
		expect(page.texts()).toEqual(["1", "l"]);

		page.threads.updateData({ n: 2 });
		await page.answered();
		expect(page.texts()).toEqual(["2", "l"]);
		expect(page.errors).toEqual([]);
	});

	it("starts in the run that a reload before it began", async () => {
		const page = dataPage({}, { startsLate: true });
		page.threads.renderPage();
		page.threads.reload({ r: 1 });
		page.threads.updateData({ n: 1 });
		expect(page.texts()).toEqual(["0", "l"]);
		page.threads.startBackground();
		await page.answered();
		expect(page.texts()).toEqual(["1", "l"]);

		page.update({ label: "x" });
		await page.answered();
		expect(page.texts()).toEqual(["1", "x"]);
		expect(page.errors).toEqual([]);
	});

	it("a reload before the engine renders shows the app once", async () => {
		const page = dataPage({}, { mainProps: { label: "drawn" } });
		page.threads.reload({ n: 1 });
		await page.answered();
		page.threads.renderPage();
		await page.answered();
		expect(page.engine.markup()).toBe('<view id="v"><text>1</text><text>l</text></view>');

		page.update({ label: "x" });
		expect(page.engine.markup()).toBe('<view id="v"><text>1</text><text>x</text></view>');
	});

	it("shows data that came before the engine rendered, and tells Lynx in that flush", async () => {
		const page = dataPage();
		page.threads.reload();
		page.threads.updateData({ n: 1 });
		await page.answered();
		expect(page.engine.markup()).toBe("");
		page.threads.renderPage();
		await page.answered();
		expect(page.texts()).toEqual(["1", "l"]);
		expect(page.threads.flushes).toContainEqual({ triggerDataUpdated: true });
		expect(page.errors).toEqual([]);
	});

	it("a reload before the engine renders, whose first patch comes after", async () => {
		const page = dataPage({}, { mainProps: { label: "drawn" } });
		page.threads.reloadMainThread();
		page.threads.renderPage();
		page.threads.reloadBackground({ n: 1 });
		await page.answered();
		expect(page.engine.markup()).toBe('<view id="v"><text>1</text><text>l</text></view>');
	});

	it("answers what the app asked before the engine rendered", async () => {
		const log: unknown[] = [];
		const page = new AppPage(
			`<view id="v" bind:this={view}><text>x</text></view>`,
			`let { log } = $props();
			let view = $state();
			$effect(() => { view.getComputedStyleProperty("width").then(() => log?.("answered"), () => {}); });`,
			{ log: (line: unknown) => log.push(line) },
			{ mainProps: {} },
		);
		page.threads.reload();
		await page.answered();
		page.threads.renderPage();
		await page.answered();
		expect(log).toEqual([]);

		page.threads.runFrame();
		await page.answered();
		expect(log).toEqual(["answered"]);
	});

	it("goes on when a second start is refused", async () => {
		const page = dataPage().start();
		await page.answered();
		page.threads.startBackground();
		expect(page.errors).toEqual(["Error: A page is already mounted in this view."]);

		page.update({ label: "x" });
		page.threads.updateData({ n: 1 });
		await page.answered();
		expect(page.texts()).toEqual(["1", "x"]);
		expect(page.errors).toHaveLength(1);
	});

	it("shows nothing when the view was destroyed before it started", async () => {
		const page = dataPage({}, { startsLate: true });
		page.threads.renderPage();
		page.threads.destroy();
		page.threads.startBackground();
		page.update({ label: "x" });
		page.threads.updateData({ n: 3 });
		await page.answered();
		expect(page.engine.markup()).toBe("");
		expect(page.errors).toEqual([]);
	});

	it("shows nothing more after the view was destroyed", async () => {
		const page = dataPage().start();
		await page.answered();
		page.threads.destroy();
		expect(page.engine.markup()).toBe("");

		page.update({ label: "x" });
		page.threads.updateData({ n: 1 });
		page.threads.reload();
		await page.answered();
		expect(page.engine.markup()).toBe("");
		expect(page.errors).toEqual([]);
	});
});
