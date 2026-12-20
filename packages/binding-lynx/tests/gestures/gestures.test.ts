import { afterEach, describe, expect, it } from "@rstest/core";

import {
	ExclusiveGesture,
	gesturesIn,
	LongPressGesture,
	PanGesture,
	RaceGesture,
	SimultaneousGesture,
	TapGesture,
} from "../../src/gestures/gestures.ts";
import type { Gesture, GestureJson } from "../../src/gestures/gestures.ts";
import type { TestElement, TestGesture } from "../kit/kit-engine.ts";
import {
	answered,
	callsPage,
	DATA,
	drawnPage,
	FunctionsPage,
	IMPORT as IMPORT_CALLS,
	pageOf,
	takenOver,
} from "../kit/kit-functions-page.ts";
import { endThreads } from "../kit/kit-threads.ts";

afterEach(endThreads);

const IMPORT = `import { DefaultScrollGesture, ExclusiveGesture, FlingGesture, LongPressGesture, NativeGesture, PanGesture, RaceGesture, SimultaneousGesture, TapGesture } from "@sohedra/lynx-next";`;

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
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate: ${shows("event.params.pageX + a")} });`;
		const page = drawnPage(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.engine.gesture(page.byId("x"), PAN, "onUpdate", { pageX: 4 });

		expect(page.title("x")).toBe(5);
		expect(page.errors).toEqual([]);
	});

	it("stays as it is at the handover", () => {
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });

		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("goes on while the state its functions read changes", () => {
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.update({ a: 2 });
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");

		expect(page.title("x")).toBe(2);
		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("goes on when it is made again with the same options", () => {
		const script = `${IMPORT} const pan = $derived(new PanGesture({ minDistance: 4, onUpdate: ${shows("a")} }));`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.update({ a: 2 });
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");

		expect(page.title("x")).toBe(2);
		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("gets an option anew when it is a getter that reads state", () => {
		const script = `${IMPORT} const pan = new PanGesture({ get minDistance() { return a; } });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		const id = idOf(page.byId("x"), PAN);
		expect(gestureOf(page.byId("x"), PAN).config).toEqual({ minDistance: 1 });

		page.update({ a: 2 });
		expect(gestureOf(page.byId("x"), PAN).config).toEqual({ minDistance: 2 });
		expect(idOf(page.byId("x"), PAN)).toBe(id);
	});

	it("comes and goes with its value", () => {
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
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
		const script = `${IMPORT} const pan = new PanGesture(); const tap = new TapGesture();`;
		const markup = `<view id="x" main-thread:gesture={shown ? pan : tap}></view>`;
		const page = pageOf(markup, script);
		page.update({ shown: false });

		expect([...page.byId("x").gestures.values()].map(({ type }) => type)).toEqual([TAP]);
	});

	it("decides its own state", () => {
		const body = `state.active(); state.fail(); state.end(); state.consumeGesture(false); state.interceptGesture(true);`;
		const script = `${IMPORT} const pan = new PanGesture({ onBegin: (event, state) => { "main thread"; ${body} } });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script);
		page.engine.gesture(page.byId("x"), PAN, "onBegin");
		const id = idOf(page.byId("x"), PAN);

		expect(page.engine.asked).toEqual([
			[id, 1],
			[id, 2],
			[id, 3],
			[id, { inner: true, consume: false }],
			[id, { inner: false, consume: true }],
		]);
	});

	it("keeps what its refs have at the handover, and makes the calls that wait", async () => {
		const script = `${IMPORT} const times = mainThreadRef(0); let saved = $state("");
			const pan = new PanGesture({ onUpdate: (event) => { "main thread"; times.current++; event.currentTarget.setAttribute("title", times.current); runOnBackground((value) => { saved = value; })(times.current); } });`;
		const page = drawnPage(
			`<view id="x" main-thread:gesture={pan}></view><view id="y" class={saved}></view>`,
			script,
		);
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");
		await takenOver(page);
		expect(page.byId("y").classes).toBe("1");

		page.engine.gesture(page.byId("x"), PAN, "onUpdate");
		await answered(page);
		expect(page.title("x")).toBe(2);
		expect(page.byId("y").classes).toBe("2");
		expect(page.engine.calls("__SetGestureDetector")).toBe(1);
	});

	it("rejects the first frame's calls when the background's page has another", async () => {
		const call = `async (event) => { "main thread"; await runOnBackground(log)().catch((error) => event.currentTarget.setAttribute("title", error.message)); }`;
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate: ${call} }); const tap = new TapGesture();`;
		const markup = `<view id="x" main-thread:gesture={log ? tap : pan}></view>`;
		const page = drawnPage(markup, script, { log: () => {} }, {});
		page.engine.gesture(page.byId("x"), PAN, "onUpdate");
		await takenOver(page);

		expect(page.title("x")).toContain("The background has no such function");
	});

	it("runs in a list's row that Lynx asked for a second time", () => {
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate: ${shows("a")} });`;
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
		const script = `${IMPORT} const onEnd = ${shows("a")}; const pan = $derived(new PanGesture({ onEnd: a > 1 ? onEnd : undefined }));`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script, { a: 1 });
		page.update({ a: 2 });
		page.engine.gesture(page.byId("x"), PAN, "onEnd");

		expect(page.title("x")).toBe(2);
	});

	it("rejects the first frame's calls when the page reloads before the background has it", async () => {
		const call = `async (event) => { "main thread"; await runOnBackground(log)().catch((error) => event.currentTarget.setAttribute("title", error.message)); }`;
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate: ${call} });`;
		const page = drawnPage(`<view id="x" main-thread:gesture={pan}></view>`, script, {
			log: () => {},
		});
		const x = page.byId("x");
		page.engine.gesture(x, PAN, "onUpdate");
		page.threads.reload();
		await answered(page);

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
		const script = `${IMPORT} const pan = new PanGesture({ onUpdate() {} });`;
		const page = pageOf(`<view id="x" main-thread:gesture={pan}></view>`, script);
		expect(page.errors.join()).toContain(`PanGesture: onUpdate runs on the main thread`);
		expect(page.byId("x").gestures.size).toBe(0);
	});
});

describe("Gestures that relate to each other", () => {
	it("name those on other elements, also ones that come later", () => {
		const script = `${IMPORT} const tap = new TapGesture(); const pan = new PanGesture({ waitFor: [tap], simultaneousWith: [tap], continueWith: [tap] });`;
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
		const script = `${IMPORT} const tap = new TapGesture(); const pan = new PanGesture({ waitFor: [tap] });`;
		const markup = `<view id="x" main-thread:gesture={pan}><view id="y" main-thread:gesture={tap}></view><view id="z" main-thread:gesture={tap}></view></view>`;
		const page = pageOf(markup, script);

		expect(gestureOf(page.byId("x"), PAN).relations.waitFor).toEqual([
			idOf(page.byId("y"), TAP),
			idOf(page.byId("z"), TAP),
		]);
	});

	it("run together on one element", () => {
		const script = `${IMPORT} const both = new SimultaneousGesture(new PanGesture({ onUpdate: ${shows("a")} }), new TapGesture());`;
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
		const script = `${IMPORT} const inner = new PanGesture(); const outer = new PanGesture({ simultaneousWith: [inner] });`;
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
		const script = `${IMPORT} const tap = new TapGesture(); const pan = new PanGesture(); const press = new LongPressGesture({ simultaneousWith: [pan] });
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
		const script = `${IMPORT} const tap = new TapGesture();
			const pan = new PanGesture({ waitFor: [tap], onEnd: () => { "main thread"; runOnBackground(log)("end"); } });`;
		const markup = `<view id="x" main-thread:gesture={pan}></view><list>{#each rows as id (id)}<list-item item-key={id}><view main-thread:gesture={tap}></view></list-item>{/each}</list>`;
		const page = new FunctionsPage(
			{ "Page.svelte": `<script>${IMPORT_CALLS}${DATA}${script}</script>${markup}` },
			{
				log: (value: unknown) => heard.push(value),
				rows: Array.from({ length: 20 }, (_, index) => `r${index}`),
			},
		);
		page.engine.rowsOnScreen = 2;
		page.threads.holdToBackground();
		page.threads.renderPage();
		const named = (): number => gestureOf(page.byId("x"), PAN).relations.waitFor.length;
		expect(named()).toBe(2);

		page.engine.gesture(page.byId("x"), PAN, "onEnd");
		page.engine.find(({ tag }) => tag === "list")?.list?.scrollTo(10, 2);
		expect(named()).toBe(4);

		await takenOver(page);
		expect(heard).toEqual(["end"]);
	});

	it("call the background with what the event has", async () => {
		const script = `${IMPORT} const pan = new PanGesture({ onEnd: (event) => { "main thread"; runOnBackground(log)(event.params.x); } });`;
		const heard: unknown[] = [];
		const page = callsPage(`<view id="x" main-thread:gesture={pan}></view>`, script, {
			log: (value: unknown) => heard.push(value),
		});
		page.engine.gesture(page.byId("x"), PAN, "onEnd", { x: 3 });
		await answered(page);

		expect(heard).toEqual([3]);
	});
});

/** The gestures of a composition, each by its name with those it names. */
function related(
	gesture: Gesture,
	named: Readonly<Record<string, Gesture>>,
): Record<string, object> {
	const names = new Map<number, string>();
	for (const [name, { singles }] of Object.entries(named)) {
		names.set(singles[0]?.id ?? 0, name);
	}
	const of = (ids: readonly number[]): string => ids.map((id) => names.get(id)).join(" ");
	const all: readonly GestureJson[] = gesturesIn(gesture.toJSON());
	const relations: Record<string, object> = {};
	for (const { id, waitFor, simultaneousWith } of all) {
		relations[names.get(id) ?? id] = { waitFor: of(waitFor), with: of(simultaneousWith) };
	}
	return relations;
}

describe("A composition", () => {
	const pan = new PanGesture();
	const tap = new TapGesture();
	const press = new LongPressGesture();
	const named = { pan, tap, press };

	it("of a race relates nothing", () => {
		expect(related(new RaceGesture(pan, tap), named)).toEqual({
			pan: { waitFor: "", with: "" },
			tap: { waitFor: "", with: "" },
		});
	});

	it("that is exclusive has each wait for all before it", () => {
		expect(related(new ExclusiveGesture(pan, press, tap), named)).toEqual({
			pan: { waitFor: "", with: "" },
			press: { waitFor: "pan", with: "" },
			tap: { waitFor: "pan press", with: "" },
		});
	});

	it("in one that is exclusive waits for what is before it", () => {
		const inner = new SimultaneousGesture(press, tap);
		expect(related(new ExclusiveGesture(pan, inner), named)).toEqual({
			pan: { waitFor: "", with: "" },
			press: { waitFor: "pan", with: "tap" },
			tap: { waitFor: "pan", with: "press" },
		});
	});

	it("in another one has the relations of both", () => {
		const inner = new ExclusiveGesture(press, tap);
		expect(related(new SimultaneousGesture(pan, inner), named)).toEqual({
			pan: { waitFor: "", with: "press tap" },
			press: { waitFor: "", with: "pan" },
			tap: { waitFor: "press", with: "pan" },
		});
	});

	it("leaves its gestures as they were", () => {
		new SimultaneousGesture(pan, tap).toJSON();
		expect(related(pan, named)).toEqual({ pan: { waitFor: "", with: "" } });
	});

	it("takes one gesture of a kind", () => {
		expect(() => new RaceGesture(tap, new ExclusiveGesture(pan, new PanGesture()))).toThrow(
			"Two PanGestures are on one element",
		);
	});
});
