import { describe, expect, it } from "@rstest/core";

import { drawnPage, pageOf, turn } from "../helpers/app-page.ts";

/** A function that shows `value` on the element it is for. */
const shows = (value: string): string => {
	return `(event) => { "main thread"; event.currentTarget.setAttribute("title", ${value}); }`;
};

/** A function that shows `value` on the element `box` has. */
const set = (value: string): string => {
	return `() => { "main thread"; box.current.setAttribute("title", ${value}); }`;
};

describe("A main-thread ref", () => {
	it("has the element it is given to", () => {
		const markup = `<view id="x" main-thread:ref={box}></view><view id="y" main-thread:ontap={${set("a")}}></view>`;
		const page = pageOf(markup, "const box = mainThreadRef();", { a: 4 });
		page.tap("y");

		expect(page.title("x")).toBe(4);
		expect(page.errors).toEqual([]);
	});

	it("has its element in the first frame, and a new element after it", () => {
		const script = "const box = mainThreadRef();";
		const markup = `{#key a}<view id="x" main-thread:ref={box}></view>{/key}<view id="y" main-thread:ontap={${set("a")}}></view>`;
		const page = drawnPage(markup, script, { a: 1 });
		page.tap("y");
		expect(page.title("x")).toBe(1);

		page.threads.releaseToBackground();
		page.update({ a: 2 });
		page.tap("y");
		expect(page.title("x")).toBe(2);
	});

	it("is null once its element is gone, or has another ref", () => {
		const script = "const box = mainThreadRef(); const other = mainThreadRef();";
		const show = `(event) => { "main thread"; event.currentTarget.setAttribute("title", String([!box.current, !other.current])); }`;
		const markup = `{#if shown}<view main-thread:ref={a ? other : box}></view>{/if}<view id="y" main-thread:ontap={${show}}></view>`;
		const page = pageOf(markup, script);
		page.tap("y");
		expect(page.title("y")).toBe("false,true");

		page.update({ a: 1 });
		page.tap("y");
		expect(page.title("y")).toBe("true,false");

		page.update({ shown: false });
		page.tap("y");
		expect(page.title("y")).toBe("true,true");
	});

	it("keeps the element it goes to in the update that takes away the one before", () => {
		const script = "const box = mainThreadRef();";
		const markup = `{#if shown}<view main-thread:ref={box}></view>{:else}<view id="x" main-thread:ref={box}></view>{/if}<view id="y" main-thread:ontap={${set("1")}}></view>`;
		const page = pageOf(markup, script);
		page.update({ shown: false });
		page.tap("y");

		expect(page.title("x")).toBe(1);
	});

	const count = `const taps = mainThreadRef(0);
		const add = (event) => { "main thread"; taps.current++; event.currentTarget.setAttribute("title", taps.current); };`;

	it("shares a value between functions, and from the first frame on", async () => {
		const markup = `<view id="x" main-thread:ontap={add}></view><view id="y" main-thread:ontap={add}></view>`;
		const page = drawnPage(markup, count);
		page.tap("x");
		page.tap("y");
		expect(page.title("y")).toBe(2);

		await page.takenOver();
		page.tap("x");
		page.tap("y");
		expect(page.title("y")).toBe(4);
	});

	it("keeps its value for an element that comes after the first frame's is gone", async () => {
		const markup = `{#if shown}<view id="x" main-thread:ontap={add}></view>{:else}<view id="y" main-thread:ontap={add}></view>{/if}`;
		const page = drawnPage(markup, count);
		page.tap("x");
		await page.takenOver();
		page.update({ shown: false });
		page.tap("y");

		expect(page.title("y")).toBe(2);
	});

	it("that a function in the first frame holds is the one it has afterwards", async () => {
		const script = `const box = mainThreadRef(1);
			const wait = async (event) => { "main thread"; await new Promise((done) => setTimeout(done, 0)); box.current = 7; };`;
		const markup = `<view id="x" main-thread:ontap={wait}></view><view id="y" main-thread:ontap={${shows("box.current")}}></view>`;
		const page = drawnPage(markup, script);
		page.tap("x");
		page.threads.releaseToBackground();
		page.threads.sendNow();
		await turn();
		page.tap("y");

		expect(page.title("y")).toBe(7);
	});

	it("is let go when the background no longer has it", async () => {
		const markup = `<view id="x" main-thread:ontap={add}></view>{#if !shown}<view id="y" main-thread:ontap={add}></view>{/if}`;
		const page = pageOf(markup, count);
		const { observers } = page.threads;
		expect(observers).toHaveLength(1);
		page.tap("x");
		page.tap("x");
		expect(page.title("x")).toBe(2);
		observers[0]?.();
		await page.answered();
		page.update({ shown: false });
		page.tap("y");

		// The main thread has let go of the value, so an element that comes later starts it again.
		expect(page.title("y")).toBe(1);
		expect(page.errors).toEqual([]);
	});

	it.each([
		["read", "box.current"],
		["set", "(box.current = 2)"],
	])("can't be %s on the background", (_, use) => {
		const script = "const box = mainThreadRef(1);";
		const page = pageOf(`<view id="x" ontap={() => ${use}}></view>`, script);
		page.tap("x");

		expect(page.errors.join()).toContain("Only a main-thread function can use");
	});

	it("doesn't stand in the way of another object's current", () => {
		const script = "const state = { current: 3 };";
		const page = pageOf(
			`<view id="x" main-thread:ontap={${shows("state.current")}}></view>`,
			script,
		);
		page.tap("x");

		expect(page.title("x")).toBe(3);
	});

	it.each([["f"], ["() => {}"], ["3"]])("is the only value of main-thread:ref, not %s", (value) => {
		const page = pageOf(
			`<view main-thread:ref={${value}}></view>`,
			`const f = () => { "main thread"; };`,
		);

		expect(page.errors.join()).toContain("takes only a ref that mainThreadRef() made");
	});

	it("gets the element of a list's row that Lynx asked for a second time", () => {
		const row = `<list-item item-key={id}><view id={id} main-thread:ref={id === "r0" ? box : null}></view></list-item>`;
		const rows = Array.from({ length: 20 }, (_, index) => `r${index}`);
		const page = pageOf(
			`<list>{#each rows as id (id)}${row}{/each}</list><view id="y" main-thread:ontap={${set("1")}}></view>`,
			"const box = mainThreadRef();",
			{ rows },
		);
		const list = page.engine.find(({ tag }) => tag === "list")?.list;
		for (const first of [...rows.keys(), 0]) {
			list?.scrollTo(first, 2);
			page.threads.runFrame();
			page.threads.sendNow();
		}
		page.tap("y");

		expect(list?.shown[0]?.children[0]?.attributes.get("title")).toBe(1);
	});
});
