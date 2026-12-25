import { describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";

import { drawnPage, pageOf } from "../helpers/app-page.ts";

/** A function that shows `value` on the element it is for. */
const shows = (value: string): string => {
	return `(event) => { "main thread"; event.currentTarget.setAttribute("title", ${value}); }`;
};

describe("A main-thread function", () => {
	it("runs on the main thread before the background has the page", () => {
		const page = drawnPage(`<view id="x" main-thread:ontap={${shows("a")}}></view>`, "", { a: 4 });
		page.tap("x");

		expect(page.title("x")).toBe(4);
		expect(page.errors).toEqual([]);
	});

	it("sends nothing at the handover when both threads read the same", () => {
		const page = pageOf(`<view id="x" main-thread:ontap={${shows("a")}}></view>`, "", { a: 4 });

		expect(page.patches).toHaveLength(0);
	});

	it("gets the background's values at the handover", () => {
		const markup = `<view id="x" main-thread:ontap={${shows("a")}}></view>`;
		const page = pageOf(markup, "", { a: "background" }, { mainProps: { a: "main" } });
		page.tap("x");

		expect(page.title("x")).toBe("background");
	});

	it.each([
		["a prop", "", "a", "a"],
		["a derived value", "const twice = $derived(a * 2);", "twice", "a * 2"],
		["a member of an object", "const size = $derived({ own: { w: a } });", "size.own.w", "a"],
		["a value read twice", "", "a + a", "a * 2"],
	])("reads %s as it is now", (_, script, value, expected) => {
		const page = pageOf(`<view id="x" main-thread:ontap={${shows(value)}}></view>`, script, {
			a: 1,
		});
		page.tap("x");
		expect(page.title("x")).toBe(expected === "a" ? 1 : 2);

		page.update({ a: 5 });
		page.tap("x");
		expect(page.title("x")).toBe(expected === "a" ? 5 : 10);
		expect(page.patches).toHaveLength(1);
	});

	it("follows deep state that a handler changes", () => {
		const script = "let box = $state({ at: { x: 1 } });";
		const markup = `<view id="x" ontap={() => { box.at.x++; }} main-thread:ontap={${shows("box.at.x")}}></view>`;
		const page = pageOf(markup, script);
		page.tap("x");
		expect(page.title("x")).toBe(1);

		flushSync();
		page.threads.sendNow();
		page.tap("x");
		expect(page.title("x")).toBe(2);
	});

	it("follows its values after another attribute of the element changed", () => {
		const markup = `<view id="x" alt={b} main-thread:ontap={${shows("a")}}></view>`;
		const page = pageOf(markup, "", { a: 1, b: 1 });
		page.update({ b: 2 });
		page.update({ a: 2 });
		page.tap("x");

		expect(page.title("x")).toBe(2);
	});

	it("reads an each block's item, and state of the module", () => {
		const rows = [
			{ id: "p", label: "one" },
			{ id: "q", label: "two" },
		];
		const page = pageOf(
			`{#each rows as { id, label }, index (id)}
				<view id={id} main-thread:ontap={${shows("label + index + total")}}></view>
			{/each}`,
			"",
			{ rows },
			{ module: "let total = $state(10);" },
		);
		page.tap("p");
		page.tap("q");
		expect([page.title("p"), page.title("q")]).toEqual(["one010", "two110"]);

		page.update({ rows: [...rows].reverse() });
		page.tap("p");
		expect(page.title("p")).toBe("one110");
	});

	it("can be declared after it is used, call itself and have a spread give it", () => {
		const script = `
			const attributes = { "main-thread:ontap": count };
			function count(event) {
				"main thread";
				const down = (n) => (n === 0 ? "done" : down(n - 1));
				event.currentTarget.setAttribute("title", down(3) + a);
			}
		`;
		const page = pageOf(`<view id="x" {...attributes}></view>`, script, { a: 1 });
		page.tap("x");
		expect(page.title("x")).toBe("done1");

		page.update({ a: 2 });
		page.tap("x");
		expect(page.title("x")).toBe("done2");
	});

	it("calls another main-thread function it captures, and a const one itself", () => {
		const script = `
			const show = (event, text) => { "main thread"; event.currentTarget.setAttribute("title", text + a); };
			const down = (event, n = 2) => {
				"main thread";
				if (n > 0) { down(event, n - 1); } else { show(event, "end"); }
			};
		`;
		const page = pageOf(`<view id="x" main-thread:ontap={down}></view>`, script, { a: 1 });
		page.update({ a: 3 });
		// Lynx gives it a second argument of its own only for a gesture.
		page.tap("x");

		expect(page.title("x")).toBe("end3");
		expect(page.errors).toEqual([]);
	});

	it("reads only the members it uses, and none of null", () => {
		const page = pageOf(`<view id="x" main-thread:ontap={${shows("user.name")}}></view>`);
		const circular: Record<string, unknown> = { name: "Ada" };
		circular["self"] = circular;
		page.update({ user: circular });
		page.tap("x");
		expect(page.title("x")).toBe("Ada");
		expect(page.errors).toEqual([]);
	});

	it("says which value can't cross", () => {
		const page = pageOf(
			`<view id="x" main-thread:ontap={${shows("JSON.stringify(user)")}}></view>`,
		);
		const circular: Record<string, unknown> = {};
		circular["self"] = circular;
		page.update({ user: circular });

		expect(page.errors.join()).toContain("<view main-thread:ontap>: the value can't cross");
	});

	it("is let go with its element, in the update that takes its value away", () => {
		const read: unknown[] = [];
		const script = "const seen = $derived.by(() => { log(a); return a; });";
		const markup = `{#if user}<view><view id="x" main-thread:ontap={${shows("user.name + seen")}}></view></view>{/if}`;
		const log = (value: unknown): void => void read.push(value);
		const page = pageOf(markup, script, { a: 1, user: { name: "Ada" }, log });
		expect(read).toContain(1);
		page.update({ user: null });
		expect(page.engine.markup()).toBe("");
		expect(page.errors).toEqual([]);

		const patches = page.patches.length;
		const before = read.length;
		page.update({ a: 2 });
		expect(page.patches).toHaveLength(patches);
		expect(read).toHaveLength(before);
	});

	it("reads nothing more once its element is gone", () => {
		const read: unknown[] = [];
		const script = "const seen = $derived.by(() => { log(a); return a; });";
		const markup = `{#if shown}<view><view id="x" main-thread:ontap={${shows("seen")}}></view></view>{/if}`;
		const page = pageOf(markup, script, { a: 1, log: (value: unknown) => read.push(value) });
		page.update({ a: 2 });
		page.update({ shown: false });
		const before = read.length;
		page.update({ a: 3 });

		expect(read).toContain(2);
		expect(read).toHaveLength(before);
	});

	it("doesn't read what the update that removes its element takes away", () => {
		const script = `
			let person = $state({ name: "Ada" });
			let isHere = $state(true);
			const name = $derived(person.name);
			const leave = () => { person = null; isHere = false; };
		`;
		const markup = `<view id="y" ontap={leave}></view>
			{#if isHere}<view id="x" main-thread:ontap={${shows("name")}}></view>{/if}`;
		const page = pageOf(markup, script);
		page.tap("y");
		flushSync();

		expect(page.errors).toEqual([]);
	});

	it("that took another's place is no longer changed by it", () => {
		const markup = `<view id="x" main-thread:ontap={shown ? ${shows("a")} : ${shows("b")}}></view>`;
		const page = pageOf(markup, "", { a: "a", b: "b" });
		page.update({ shown: false });
		page.update({ a: "changed" });
		page.tap("x");

		expect(page.title("x")).toBe("b");
	});

	it("isn't sent again when a new object has the same in it", () => {
		const script = "const size = $derived({ odd: a % 2 });";
		const page = pageOf(`<view id="x" main-thread:ontap={${shows("size")}}></view>`, script, {
			a: 1,
		});
		page.update({ a: 3 });
		expect(page.patches).toHaveLength(0);

		page.update({ a: 4 });
		expect(page.patches).toHaveLength(1);
	});

	it("can be in the module's script", () => {
		const script = `function mark(event) { "main thread"; event.currentTarget.setAttribute("title", "m"); }`;
		const page = pageOf(
			`<view id="x" main-thread:ontap={mark}></view>`,
			"",
			{},
			{ module: script },
		);
		page.tap("x");

		expect(page.title("x")).toBe("m");
	});

	it("runs in a list's row that Lynx asked for a second time", () => {
		const row = `<list-item item-key={id}><view id={id} main-thread:ontap={${shows("id + a")}}></view></list-item>`;
		const ids = Array.from({ length: 20 }, (_, index) => `r${index}`);
		const page = pageOf(`<list>{#each rows as id (id)}${row}{/each}</list>`, "", { rows: ids });
		const list = page.engine.find(({ tag }) => tag === "list")?.list;
		const { made } = page.engine;
		for (const first of [...ids.keys(), 0]) {
			list?.scrollTo(first, 2);
			page.threads.runFrame();
			page.threads.sendNow();
		}
		const [view] = list?.shown[0]?.children ?? [];
		if (view === undefined) throw new Error("The first row has no element.");
		page.engine.deliver(view, "tap", {});

		expect(page.engine.made).toBeGreaterThan(made);
		expect(view.attributes.get("title")).toBe("r00");
	});

	it("can't be called on the background", () => {
		const page = pageOf(
			`<view id="x" ontap={() => move()}></view>`,
			`function move() { "main thread"; }`,
		);
		page.tap("x");

		expect(page.errors.join()).toContain("move runs only on the main thread");
	});

	it("names main-thread:ref for an element it gets in a value", () => {
		const page = pageOf(
			`<view bind:this={own.box}></view><view main-thread:ontap={${shows("own")}}></view>`,
			"const own = {};",
		);

		expect(page.errors.join()).toContain("use main-thread:ref");
	});

	it("says that a captured function of the background isn't there", () => {
		const script = "function save() {}";
		const markup = `<view id="x" main-thread:ontap={() => { "main thread"; save(); }}></view>`;
		const page = pageOf(markup, script);
		page.tap("x");

		expect(page.errors.join()).toContain("save isn't on the main thread");
	});
});
