import { describe, expect, it } from "@rstest/core";

import { AppPage, drawnPage, pageOf } from "../helpers/app-page.ts";
import type { TestElement, TestGesture } from "../helpers/engine.ts";

const PAN = 0;
const TAP = 3;
const LONG_PRESS = 4;

/** A function that shows `value` on the gesture's element. */
const shows = (value: string): string => {
	return `(event, state) => { "main thread"; event.currentTarget.setAttribute("title", ${value}); }`;
};

/** The element's gesture of the kind `type`, as Lynx has it. */
function gestureOf(element: TestElement, type: number): TestGesture {
	const found = [...element.gestures.values()].find((each) => each.type === type);
	if (found === undefined) throw new Error(`No gesture of the kind ${type}.`);
	return found;
}

/** The id Lynx has the gesture by. */
function idOf(element: TestElement, type: number): number {
	const [id] = [...element.gestures].find(([, each]) => each.type === type) ?? [];
	if (id === undefined) throw new Error(`No gesture of the kind ${type}.`);
	return id;
}

describe("A gesture", () => {
	it("runs its functions before the background has the page", () => {
		const script = `const pan = new PanGesture({ onUpdate: ${shows("event.params.pageX + a")} });`;
		const page = drawnPage(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.engine.gesture(page.byId("x"), PAN, "onUpdate", { pageX: 4 });

		expect(page.title("x")).toBe(5);
		expect(page.errors).toEqual([]);
	});

	it.each([
		["PanGesture", 0, { minDistance: 0 }],
		["FlingGesture", 1, {}],
		["DefaultScrollGesture", 2, { tapSlop: 3 }],
		["TapGesture", 3, { maxDuration: 500, maxDistance: 10 }],
		["LongPressGesture", 4, { minDuration: 500, maxDistance: 10 }],
		["NativeGesture", 7, {}],
	])("is Lynx's own kind with the defaults, and runs its functions: %s", (name, type, config) => {
		const script = `const gesture = new ${name}({ onBegin: ${shows("event.params.pageX")} });`;
		const page = pageOf(`<view id="x" main-thread:gesture={gesture}></view>`, script);
		expect(gestureOf(page.byId("x"), type).config).toEqual(config);

		page.engine.gesture(page.byId("x"), type, "onBegin", { pageX: 4 });
		expect(page.title("x")).toBe(4);
		expect(page.errors).toEqual([]);
	});

	it("stays as it is at the handover", () => {
		const script = `const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });

		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("goes on while the state its functions read changes", () => {
		const script = `const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.update({ a: 2 });
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");

		expect(page.title("x")).toBe(2);
		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("goes on when it is made again with the same options", () => {
		const script = `const pan = $derived(new PanGesture({ minDistance: 4, onUpdate: ${shows("a")} }));`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.update({ a: 2 });
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");

		expect(page.title("x")).toBe(2);
		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("gets an option anew when it is a getter that reads state", () => {
		const script = `const pan = new PanGesture({ get minDistance() { return a; } });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		const id = idOf(page.byId("x"), PAN);
		expect(gestureOf(page.byId("x"), PAN).config).toEqual({ minDistance: 1 });

		page.update({ a: 2 });
		expect(gestureOf(page.byId("x"), PAN).config).toEqual({ minDistance: 2 });
		expect(idOf(page.byId("x"), PAN)).toBe(id);
	});

	it("comes and goes with its value", () => {
		const script = `const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
		const markup = `<view id="x" main-thread:gesture={shown && pan}></view>`;
		const page = pageOf(markup, script, { shown: false });
		expect(page.byId("x").gestures.size).toBe(0);

		page.update({ shown: true });
		expect(page.byId("x").gestures.size).toBe(1);
		expect(page.byId("x").attributes.get("flatten")).toBe(false);

		page.update({ shown: false });
		expect(page.byId("x").gestures.size).toBe(0);
		expect(page.errors).toEqual([]);
	});

	it("changes to one of another kind", () => {
		const script = `const pan = new PanGesture(); const tap = new TapGesture();`;
		const markup = `<view id="x" main-thread:gesture={shown ? pan : tap}></view>`;
		const page = pageOf(markup, script);
		page.update({ shown: false });

		expect([...page.byId("x").gestures.values()].map(({ type }) => type)).toEqual([TAP]);
	});

	it("decides its own state", () => {
		const body = `state.active(); state.fail(); state.end(); state.consumeGesture(false); state.interceptGesture(true);`;
		const script = `const pan = new PanGesture({ onBegin: (event, state) => { "main thread"; ${body} } });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script);
		page.engine.gesture(page.byId("x"), PAN, "onBegin");
		const id = idOf(page.byId("x"), PAN);

		expect(page.engine.asked).toEqual([
			["x", id, 1],
			["x", id, 2],
			["x", id, 3],
			["x", id, { inner: true, consume: false }],
			["x", id, { inner: false, consume: true }],
		]);
	});

	it("keeps what its refs have at the handover, and makes the calls that wait", async () => {
		const script = `const times = mainThreadRef(0); let saved = $state("");
			const pan = new PanGesture({ onUpdate: (event) => { "main thread"; times.current++; event.currentTarget.setAttribute("title", times.current); runOnBackground((value) => { saved = value; })(times.current); } });`;
		const page = drawnPage(
			`<view id="x" main-thread:gesture={pan}></view><view id="y" class={saved}></view>`,
			script,
		);
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");
		await page.takenOver();
		expect(page.byId("y").classes).toBe("1");

		page.engine.gesture(page.byId("x"), PAN, "onUpdate");
		await page.answered();
		expect(page.title("x")).toBe(2);
		expect(page.byId("y").classes).toBe("2");
		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("rejects the first frame's calls when the background's page has another", async () => {
		const call = `async (event) => { "main thread"; await runOnBackground(log)().catch((error) => event.currentTarget.setAttribute("title", error.message)); }`;
		const script = `const pan = new PanGesture({ onUpdate: ${call} }); const tap = new TapGesture();`;
		const markup = `<view id="x" main-thread:gesture={log ? tap : pan}></view>`;
		const page = drawnPage(markup, script, { log: () => {} }, { mainProps: {} });
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");
		await page.takenOver();

		expect(page.title("x")).toContain("The background has no such function");
	});

	it("runs in a list's row that Lynx asked for a second time", () => {
		const script = `const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
		const row = `<list-item item-key={id}><view id={id} main-thread:gesture={pan}></view></list-item>`;
		const rows = Array.from({ length: 20 }, (_, index) => `r${index}`);
		const page = pageOf(`<list>{#each rows as id (id)}${row}{/each}</list>`, script, {
			a: 1,
			rows,
		});
		const list = page.engine.find(({ tag }) => tag === "list")?.list;
		const { made } = page.engine;
		for (const first of [...rows.keys(), 0]) {
			list?.scrollTo(first, 2);
			page.threads.runFrame();
			page.threads.sendNow();
		}
		const [view] = list?.shown[0]?.children ?? [];
		if (view === undefined) throw new Error("The first row has no element.");
		page.engine.gesture(view, PAN, "onUpdate");

		expect(page.engine.made).toBeGreaterThan(made);
		expect(view.attributes.get("title")).toBe(1);
	});

	it("gets a callback that comes later", () => {
		const script = `const onEnd = ${shows("a")}; const pan = $derived(new PanGesture({ onEnd: a > 1 ? onEnd : undefined }));`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.update({ a: 2 });
		page.engine.gesture(page.byId("x"), PAN, "onEnd");

		expect(page.title("x")).toBe(2);
	});

	it("rejects the first frame's calls when the page reloads before the background has it", async () => {
		const call = `async (event) => { "main thread"; await runOnBackground(log)().catch((error) => event.currentTarget.setAttribute("title", error.message)); }`;
		const script = `const pan = new PanGesture({ onUpdate: ${call} });`;
		const page = drawnPage(`<view id="x" main-thread:gesture={pan}></view>`, script, {
			log: () => {},
		});
		const x = page.byId("x");
		page.engine.gesture(x, PAN, "onUpdate");
		page.threads.reload();
		await page.answered();

		expect(x.attributes.get("title")).toContain("The background has no such function");
	});

	it.each([
		["an object", "{ onUpdate: 1 }"],
		["a function of the background's", "() => {}"],
		["a main-thread function", shows("1")],
		["true", "true"],
	])("can't be %s", (_, value) => {
		const page = pageOf(`<view main-thread:gesture={${value}}></view>`);

		expect(page.errors).toHaveLength(1);
		expect(page.errors.join()).toContain("<view main-thread:gesture> takes only a gesture");
	});

	it("can't have a function of the background's", () => {
		const script = `const pan = new PanGesture({ onUpdate() {} });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script);
		expect(page.errors.join()).toContain(`PanGesture: onUpdate runs on the main thread`);
		expect(page.byId("x").gestures.size).toBe(0);
	});
});

describe("Gestures that relate to each other", () => {
	it("name those on other elements, also ones that come later", () => {
		const script = `const tap = new TapGesture(); const pan = new PanGesture({ waitFor: [tap], simultaneousWith: [tap], continueWith: [tap] });`;
		const markup = `<view id="x" main-thread:gesture={pan}></view>{#if shown}<view id="y" main-thread:gesture={tap}></view>{/if}`;
		const page = pageOf(markup, script);
		const tapped = [idOf(page.byId("y"), TAP)];
		const relations = { waitFor: tapped, simultaneous: tapped, continueWith: tapped };
		expect(gestureOf(page.byId("x"), PAN).relations).toEqual(relations);

		page.update({ shown: false });
		const none = { waitFor: [], simultaneous: [], continueWith: [] };
		expect(gestureOf(page.byId("x"), PAN).relations).toEqual(none);

		page.update({ shown: true });
		const again = [idOf(page.byId("y"), TAP)];
		expect(gestureOf(page.byId("x"), PAN).relations.waitFor).toEqual(again);
		expect(again).not.toEqual(tapped);
	});

	it("name every element a gesture is on", () => {
		const script = `const tap = new TapGesture(); const pan = new PanGesture({ waitFor: [tap] });`;
		const markup = `<view id="x" main-thread:gesture={pan}><view id="y" main-thread:gesture={tap}></view><view id="z" main-thread:gesture={tap}></view></view>`;
		const page = pageOf(markup, script);

		expect(gestureOf(page.byId("x"), PAN).relations.waitFor).toEqual([
			idOf(page.byId("y"), TAP),
			idOf(page.byId("z"), TAP),
		]);
	});

	it("run together on one element", () => {
		const script = `const both = new SimultaneousGesture(new PanGesture({ onUpdate: ${shows("a")} }), new TapGesture());`;
		const page = pageOf(`<view id="x" main-thread:gesture={both}></view>`, script, { a: 1 });
		const x = page.byId("x");
		expect(gestureOf(x, PAN).relations.simultaneous).toEqual([idOf(x, TAP)]);
		expect(gestureOf(x, TAP).relations.simultaneous).toEqual([idOf(x, PAN)]);

		page.update({ a: 2 });
		page.engine.gesture(x, PAN, "onUpdate");
		expect(page.title("x")).toBe(2);
		expect(page.engine.calls("__SetGestureDetector")).toBe(2);
	});

	it("run together whichever of them names the other", () => {
		const script = `const inner = new PanGesture(); const outer = new PanGesture({ simultaneousWith: [inner] });`;
		const markup = `{#if shown}<view id="x" main-thread:gesture={outer}></view>{/if}<view id="y" main-thread:gesture={inner}></view>`;
		const page = pageOf(markup, script);
		const partners = (): readonly number[] => gestureOf(page.byId("y"), PAN).relations.simultaneous;
		expect(partners()).toEqual([idOf(page.byId("x"), PAN)]);

		page.update({ shown: false });
		expect(partners()).toEqual([]);

		page.update({ shown: true });
		expect(partners()).toEqual([idOf(page.byId("x"), PAN)]);
	});

	it("name each other once, and stop when only the composition around one changes", () => {
		const script = `const tap = new TapGesture(); const pan = new PanGesture(); const press = new LongPressGesture({ simultaneousWith: [pan] });
			const both = new SimultaneousGesture(pan, tap); const alone = new RaceGesture(pan, tap);`;
		const markup = `<view id="x" main-thread:gesture={shown ? both : alone}></view><view id="y" main-thread:gesture={press}></view>`;
		const page = pageOf(markup, script);
		const x = page.byId("x");
		const pressed = idOf(page.byId("y"), LONG_PRESS);
		expect(gestureOf(x, PAN).relations.simultaneous).toEqual([idOf(x, TAP), pressed]);

		page.update({ shown: false });
		expect(gestureOf(x, PAN).relations.simultaneous).toEqual([pressed]);
		expect(gestureOf(x, TAP).relations.simultaneous).toEqual([]);
	});

	it("keep the first frame's calls when a list's row brings a gesture they name", async () => {
		const heard: unknown[] = [];
		const script = `const tap = new TapGesture();
			const pan = new PanGesture({ waitFor: [tap], onEnd: () => { "main thread"; runOnBackground(log)("end"); } });`;
		const markup = `<view id="x" main-thread:gesture={pan}></view><list>{#each rows as id (id)}<list-item item-key={id}><view main-thread:gesture={tap}></view></list-item>{/each}</list>`;
		const page = new AppPage(markup, script, {
			log: (value: unknown) => heard.push(value),
			rows: Array.from({ length: 20 }, (_, index) => `r${index}`),
		});
		page.engine.rowsOnScreen = 2;
		page.threads.holdToBackground();
		page.threads.renderPage();
		const named = (): number => gestureOf(page.byId("x"), PAN).relations.waitFor.length;
		expect(named()).toBe(2);

		page.engine.gesture(page.byId("x"), PAN, "onEnd");
		page.engine.find(({ tag }) => tag === "list")?.list?.scrollTo(10, 2);
		expect(named()).toBe(4);

		await page.takenOver();
		expect(heard).toEqual(["end"]);
	});

	it("call the background with what the event has", async () => {
		const script = `const pan = new PanGesture({ onEnd: (event) => { "main thread"; runOnBackground(log)(event.params.x); } });`;
		const heard: unknown[] = [];
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, {
			log: (value: unknown) => heard.push(value),
		});
		page.engine.gesture(page.byId("x"), PAN, "onEnd", { x: 3 });
		await page.answered();

		expect(heard).toEqual([3]);
	});
});
