import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";

import {
	jsonForMainThread,
	mainThreadRef,
	SentToMainThread,
} from "../../src/functions/functions.bts.ts";
import { defineMainThreadFunction, MountFunctions } from "../../src/functions/functions.mts.ts";
import { mainThreadFunction } from "../../src/functions/main-thread-function.ts";
import { WaitingCalls } from "../../src/page/waiting-calls.ts";
import {
	answered,
	callsPage,
	DATA,
	drawnPage,
	FunctionsPage,
	IMPORT,
	pageOf,
	takenOver,
	turn,
} from "../kit/kit-functions-page.ts";
import { endThreads } from "../kit/kit-threads.ts";

afterEach(endThreads);

/** Waits until Node has collected what no code has anymore. */
async function collected(): Promise<void> {
	setFlagsFromString("--expose-gc");
	// Boundary: the flag adds it to contexts made after it.
	const collect = runInNewContext("gc") as () => void;
	for (let turns = 0; turns < 3; turns++) {
		collect();
		await turn();
	}
}

/** A function that shows `value` on the element it is for. */
const shows = (value: string): string => {
	return `(event) => { "main thread"; event.currentTarget.setAttribute("title", ${value}); }`;
};

/** A function that runs `body`, then shows `id` on its element. */
const at = (id: string, body: string): string => {
	return `(event) => { "main thread"; ${body}; event.currentTarget.setAttribute("title", "${id}"); }`;
};

describe("A main-thread function", () => {
	it("runs on the main thread before the background has the page", () => {
		const files = {
			"Page.svelte": `<script>let { a } = $props();</script>
				<view id="x" main-thread:ontap={${shows("a")}}></view>`,
		};
		const page = new FunctionsPage(files, { a: 4 });
		page.threads.holdToBackground();
		page.threads.renderPage();
		page.tap("x");

		expect(page.title("x")).toBe(4);
		expect(page.errors).toEqual([]);
	});

	it("sends nothing at the handover when both threads read the same", () => {
		const page = pageOf(`<view id="x" main-thread:ontap={${shows("a")}}></view>`, "", { a: 4 });

		expect(page.patches).toBe(0);
	});

	it("gets the background's values at the handover", () => {
		const markup = `<view id="x" main-thread:ontap={${shows("a")}}></view>`;
		const page = pageOf(markup, "", { a: "background" }, { a: "main" });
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
		expect(page.patches).toBe(1);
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
		const script = "";
		const files = {
			"Page.svelte": `<script module>let total = $state(10);</script>
				<script>${DATA}${script}</script>
				{#each rows as { id, label }, index (id)}
					<view id={id} main-thread:ontap={${shows("label + index + total")}}></view>
				{/each}`,
		};
		const rows = [
			{ id: "p", label: "one" },
			{ id: "q", label: "two" },
		];
		const page = new FunctionsPage(files, { rows });
		page.threads.renderPage();
		flushSync();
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
		const markup = `{#if user}<view><view id="x" main-thread:ontap={${shows("user.name")}}></view></view>{/if}`;
		const page = pageOf(markup, "", { user: { name: "Ada" } });
		page.update({ user: null });
		expect(page.engine.markup()).toBe("");
		expect(page.errors).toEqual([]);

		const { patches } = page;
		page.update({ a: 1 });
		expect(page.patches).toBe(patches);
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
		expect(page.patches).toBe(0);

		page.update({ a: 4 });
		expect(page.patches).toBe(1);
	});

	it("can be in the module's script", () => {
		const script = `function mark(event) { "main thread"; event.currentTarget.setAttribute("title", "m"); }`;
		const page = new FunctionsPage(
			{
				"Page.svelte": `<script module>${script}</script><view id="x" main-thread:ontap={mark}></view>`,
			},
			{},
		);
		page.threads.renderPage();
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

/** A function that shows `value` on the element `box` has. */
const set = (value: string): string => {
	return `() => { "main thread"; box.current.setAttribute("title", ${value}); }`;
};

describe("A main-thread ref", () => {
	it("has the element it is given to", () => {
		const markup = `<view id="x" main-thread:ref={box}></view><view id="y" main-thread:ontap={${set("a")}}></view>`;
		const page = callsPage(markup, "const box = mainThreadRef();", { a: 4 });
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
		const page = callsPage(markup, script);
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
		const page = callsPage(markup, script);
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

		await takenOver(page);
		page.tap("x");
		page.tap("y");
		expect(page.title("y")).toBe(4);
	});

	it("keeps its value for an element that comes after the first frame's is gone", async () => {
		const markup = `{#if shown}<view id="x" main-thread:ontap={add}></view>{:else}<view id="y" main-thread:ontap={add}></view>{/if}`;
		const page = drawnPage(markup, count);
		page.tap("x");
		await takenOver(page);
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
		const page = callsPage(`<view id="x" main-thread:ontap={add}></view>`, count);
		const { observers } = page.threads;
		expect(observers).toHaveLength(1);
		page.tap("x");
		observers[0]?.();
		await answered(page);

		expect(page.errors).toEqual([]);
	});

	it("can't be read on the background", () => {
		const script = "const box = mainThreadRef(1);";
		const page = callsPage(`<view id="x" ontap={() => box.current}></view>`, script);
		page.tap("x");

		expect(page.errors.join()).toContain("Only a main-thread function can use");
	});

	it("doesn't stand in the way of another object's current", () => {
		const script = "const state = { current: 3 };";
		const page = callsPage(
			`<view id="x" main-thread:ontap={${shows("state.current")}}></view>`,
			script,
		);
		page.tap("x");

		expect(page.title("x")).toBe(3);
	});

	it.each([["f"], ["() => {}"], ["3"]])("is the only value of main-thread:ref, not %s", (value) => {
		const page = callsPage(
			`<view main-thread:ref={${value}}></view>`,
			`const f = () => { "main thread"; };`,
		);

		expect(page.errors.join()).toContain("takes only a ref that mainThreadRef() made");
	});

	it("gets the element of a list's row that Lynx asked for a second time", () => {
		const row = `<list-item item-key={id}><view id={id} main-thread:ref={id === "r0" ? box : null}></view></list-item>`;
		const rows = Array.from({ length: 20 }, (_, index) => `r${index}`);
		const page = callsPage(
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

/** A page whose element `x` calls `log` with what `call` gives, or with its error's text. */
const calling = (call: string, script = "", markup = ""): string => {
	return `<view id="x" ontap={() => { ${script}; ${call}.then(log, (error) => log(error.message)); }}></view>${markup}`;
};

describe("runOnMainThread", () => {
	it("gives what the function returns, also after a promise", async () => {
		const heard: unknown[] = [];
		const script = `
			const add = (n, m) => { "main thread"; return { sum: n + m + a }; };
			const later = async () => { "main thread"; await null; return undefined; };
		`;
		const page = callsPage(
			calling("runOnMainThread(add)(1, 2)", "runOnMainThread(later)().then(log, log)"),
			script,
			{ a: 4, log: (value: unknown) => heard.push(value) },
		);
		page.tap("x");
		await answered(page);

		expect(heard).toEqual(expect.arrayContaining([{ sum: 7 }, undefined]));
	});

	it.each([
		["what the function throws", `throw new TypeError("no")`, "no"],
		["what an async one rejects with", `return Promise.reject(new Error("later"))`, "later"],
		["an element as the answer", "return box.current", "An element can't go to the background"],
	])("rejects with %s", async (_, body, problem) => {
		const heard: string[] = [];
		const script = `const box = mainThreadRef(); const f = () => { "main thread"; ${body}; };`;
		const page = callsPage(
			calling("runOnMainThread(f)()", "", "<view main-thread:ref={box}></view>"),
			script,
			{ log: (value: unknown) => heard.push(String(value)) },
		);
		page.tap("x");
		await answered(page);

		expect(heard.join()).toContain(problem);
	});

	it("sees all that changed with it, and shows with it", async () => {
		const script = `const box = mainThreadRef(); let isOn = $state(false);
			const mark = () => { "main thread"; box.current.setAttribute("title", box.current.getAttribute("alt")); };`;
		const markup = `<view ontap={() => { runOnMainThread(mark)(); isOn = true; }} id="x"></view>{#if isOn}<view id="y" alt="here" main-thread:ref={box}></view>{/if}`;
		const page = callsPage(markup, script);
		page.tap("x");
		flushSync();
		page.threads.sendNow();

		expect(page.title("y")).toBe("here");
		expect(page.patches).toBe(1);
	});

	it("waits for the first frame's page, when the component calls it", async () => {
		const heard: unknown[] = [];
		const script = `const twice = (n) => { "main thread"; return n * 2; };
			runOnMainThread(twice)(4).then(log);`;
		const page = callsPage(`<view></view>`, script, { log: (value: unknown) => heard.push(value) });
		await answered(page);

		expect(heard).toEqual([8]);
		expect(page.errors).toEqual([]);
	});

	it("rejects when the page is gone", async () => {
		const heard: string[] = [];
		const props = { log: (value: unknown) => heard.push(String(value)) };
		const script = `const never = () => { "main thread"; return new Promise(() => {}); };`;
		const page = callsPage(calling("runOnMainThread(never)()"), script, props);
		page.tap("x");
		await answered(page);
		expect(heard).toEqual([]);
		page.threads.destroy();
		await turn();

		expect(heard).toEqual(["The page is gone: the call can't be answered."]);
	});

	it("rejects at once when called after the page is gone", async () => {
		const heard: string[] = [];
		const script = 'const f = () => { "main thread"; }; log?.(runOnMainThread(f));';
		let run: (() => Promise<unknown>) | undefined;
		const log = (called: () => Promise<unknown>): void => {
			run = called;
		};
		const page = callsPage("<view></view>", script, { log }, {});
		page.threads.destroy();
		await run?.().catch((error: unknown) => heard.push(String(error)));

		expect(heard.join()).toContain("The page is gone");
	});

	it("needs a main-thread function", () => {
		const page = callsPage(`<view id="x" ontap={() => runOnMainThread(() => 1)()}></view>`);
		page.tap("x");

		expect(page.errors.join()).toContain("runOnMainThread needs a main-thread function");
	});
});

/** The ids the main thread told the background are free. */
const freed = ({ threads }: FunctionsPage): number[] => {
	return threads.toBackground.flatMap((sent) => (sent.t === "freed" ? sent.ids : []));
};

describe("runOnBackground", () => {
	it("calls the background's function with state as it is then, and gives its answer", async () => {
		const script = `let total = $state(1);
			const save = async (n) => { total += n; return { total }; };
			const tap = async (event) => {
				"main thread";
				const target = event.currentTarget;
				const { total } = await runOnBackground(save)(2);
				target.setAttribute("title", total);
			};`;
		const page = callsPage(
			`<view id="x" main-thread:ontap={tap}></view><text>{total}</text>`,
			script,
		);
		page.tap("x");
		await answered(page);
		expect(page.title("x")).toBe(3);

		page.tap("x");
		await answered(page);
		expect(page.title("x")).toBe(5);
		expect(page.engine.markup()).toContain("5</text>");
		expect(page.errors).toEqual([]);
	});

	it("takes a function written there, a member, and one of a function it captures", async () => {
		const heard: unknown[] = [];
		const script = `
			const inner = () => { "main thread"; runOnBackground(user.log)("member"); };
			function tap() {
				"main thread";
				runOnBackground((n) => {
					log(n + a);
				})(1);
				inner();
			}`;
		const log = (value: unknown): number => heard.push(value);
		const page = callsPage(`<view id="x" main-thread:ontap={tap}></view>`, script, {
			a: 1,
			log,
			user: { log },
		});
		page.update({ a: 5 });
		page.tap("x");
		await answered(page);

		expect(heard).toEqual([6, "member"]);
	});

	it("can call back to the main thread from a function written there", async () => {
		const heard: unknown[] = [];
		const script = `const tap = () => { "main thread";
			runOnBackground(async () => { log(await runOnMainThread(() => { "main thread"; return a + 1; })()); })(); };`;
		const page = callsPage(`<view id="x" main-thread:ontap={tap}></view>`, script, {
			a: 1,
			log: (value: unknown) => heard.push(value),
		});
		page.tap("x");
		await answered(page);
		await answered(page);

		expect(heard).toEqual([2]);
	});

	it.each([
		["what the function throws", `() => { throw new Error("no"); }`, "", "no"],
		[
			"an answer that can't cross",
			"() => { const own = {}; own.own = own; return own; }",
			"",
			"circular",
		],
		["an argument that can't cross", "() => {}", "event.currentTarget", "An element can't go"],
		["a value that is no function", "a", "", "was given no function"],
	])("rejects with %s", async (_, given, argument, problem) => {
		const tap = `async (event) => { "main thread"; const target = event.currentTarget;
			await runOnBackground(${given})(${argument}).catch((error) => target.setAttribute("title", error.message)); }`;
		const page = callsPage(`<view id="x" main-thread:ontap={${tap}}></view>`);
		page.tap("x");
		await answered(page);

		expect(page.title("x")).toContain(problem);
	});

	const saving = `const save = (n) => log(n + a);
		const tap = (event) => { "main thread"; runOnBackground(save)(1).catch((error) => event.currentTarget.setAttribute("title", error.message)); };`;

	it("of the first frame waits for the background", async () => {
		const heard: unknown[] = [];
		const page = drawnPage(`<view id="x" main-thread:ontap={tap}></view>`, saving, {
			a: 3,
			log: (value: unknown) => heard.push(value),
		});
		page.tap("x");
		page.tap("x");
		await turn();
		expect(heard).toEqual([]);

		await takenOver(page);
		expect(heard).toEqual([4, 4]);
		page.tap("x");
		await answered(page);
		expect(heard).toEqual([4, 4, 4]);
	});

	it("of the first frame rejects when the background's page has no such function", async () => {
		const script = `${saving} const isHere = log !== undefined;`;
		const page = new FunctionsPage(
			{
				"Page.svelte": `<script>${IMPORT}${DATA}${script}</script><view id="x" main-thread:ontap={isHere ? null : tap}></view>`,
			},
			{ log: () => {} },
			{},
		);
		page.threads.holdToBackground();
		page.threads.renderPage();
		page.tap("x");
		await takenOver(page);

		expect(page.title("x")).toContain("The background has no such function");
	});

	it.each([
		["has no such element", "{#if !log}", "{/if}", ""],
		["failed to start", "", "", 'if (log) throw new Error("no start");'],
	])(
		"of the first frame rejects when the background's page %s",
		async (_, before, after, start) => {
			const page = new FunctionsPage(
				{
					"Page.svelte": `<script>${IMPORT}${DATA}${saving}${start}</script>${before}<view id="x" main-thread:ontap={tap}></view>${after}`,
				},
				{ log: () => {} },
				{},
				true,
			);
			page.threads.renderPage();
			const tapped = page.byId("x");
			page.tap("x");
			page.threads.startBackground();
			await answered(page);

			expect(tapped.attributes.get("title")).toContain("The background has no such function");
		},
	);

	it("doesn't get the answer to a call of the page before a reload", async () => {
		const answers: ((value: string) => void)[] = [];
		const script = `const ask = () => new Promise((resolve) => log(resolve));
			const tap = async (event) => { "main thread"; event.currentTarget.setAttribute("title", await runOnBackground(ask)()); };`;
		const page = callsPage(`<view id="x" main-thread:ontap={tap}></view>`, script, {
			log: (answer: (value: string) => void) => answers.push(answer),
		});
		page.tap("x");
		await answered(page);
		page.threads.reload();
		await answered(page);
		page.tap("x");
		await answered(page);
		answers[0]?.("old");
		await answered(page);
		expect(page.title("x")).toBeUndefined();

		answers[1]?.("new");
		await answered(page);
		expect(page.title("x")).toBe("new");
	});

	it("reaches the background after its element is gone", async () => {
		const heard: unknown[] = [];
		const script = `let isHere = $state(true); const close = () => { isHere = false; };
			const tap = async () => { "main thread"; await runOnBackground(close)(); runOnBackground(log)("saved"); };`;
		const page = callsPage(
			`{#if isHere}<view id="x" main-thread:ontap={tap}></view>{/if}`,
			script,
			{ log: (value: unknown) => heard.push(value) },
		);
		page.tap("x");
		await answered(page);
		await answered(page);

		expect(page.engine.markup()).toBe("");
		expect(heard).toEqual(["saved"]);
		expect(page.errors).toEqual([]);
	});

	describe("keeps a function", () => {
		const tap = `() => { "main thread"; runOnBackground(log)(a); }`;
		it("only as long as it is sent or the main thread has it", async () => {
			const page = callsPage(
				`{#if shown}<view id="x" main-thread:ontap={${tap}}></view>{/if}`,
				"",
				{ log: () => {} },
			);
			page.update({ a: 1 });
			page.update({ a: 2 });
			await collected();
			await answered(page);
			expect(freed(page)).toEqual([]);

			page.update({ shown: false });
			await collected();
			await answered(page);
			expect(freed(page)).toHaveLength(1);
		});

		it("that elements take from each other", async () => {
			const heard: unknown[] = [];
			const script = `const tap = ${tap};`;
			const markup = `{#if shown}<view id="x" main-thread:ontap={tap}></view>{:else}<view id="y" main-thread:ontap={tap}></view>{/if}`;
			const page = callsPage(markup, script, { log: (value: unknown) => heard.push(value), a: 1 });
			for (let times = 0; times < 3; times++) {
				page.update({ shown: times % 2 === 1 });
				await collected();
				await answered(page);
			}
			page.tap("y");
			await answered(page);

			expect(heard).toEqual([1]);
		});

		it("until a call with it is answered", async () => {
			const script = `const run = () => runOnMainThread(() => { "main thread"; return runOnBackground(log)(a); })();`;
			const heard: unknown[] = [];
			const page = callsPage(`<view id="x" ontap={run}></view>`, script, {
				a: 2,
				log: (value: unknown) => heard.push(value),
			});
			page.tap("x");
			await answered(page);
			await answered(page);
			await collected();
			await answered(page);

			expect(heard).toEqual([2]);
			expect(freed(page)).toHaveLength(1);
		});
	});

	it("works only in a main-thread function", () => {
		const page = callsPage(`<view id="x" ontap={() => runOnBackground(log)()}></view>`);
		page.tap("x");

		expect(page.errors.join()).toContain("works only in a main-thread function");
	});

	it("rejects when the page reloads before the answer", async () => {
		const script = `const never = () => new Promise(() => {});
			const tap = (event) => { "main thread"; runOnBackground(never)().catch((error) => event.currentTarget.setAttribute("title", error.message)); };`;
		const page = callsPage(`<view id="x" main-thread:ontap={tap}></view>`, script);
		const asked = page.byId("x");
		page.tap("x");
		await answered(page);
		page.threads.reload();
		await answered(page);

		expect(asked.attributes.get("title")).toContain("The page is gone");
	});
});

/** A function that calls the page's main-thread `add` with the event and `text`. */
function adds(text: string): string {
	return `(event) => { "main thread"; add(event, "${text}"); }`;
}

describe("A main-thread event", () => {
	it("runs the background's handler of the element after the main thread's", () => {
		const heard: string[] = [];
		const markup = `<view id="x" ontap={log} main-thread:ontap={${at("x", "")}}></view>`;
		const page = pageOf(markup, "", { log: () => heard.push(String(page.title("x"))) }, {});
		page.tap("x");

		expect(heard).toEqual(["x"]);
	});

	it("stops where a function stops it", () => {
		const heard: string[] = [];
		const inner = `<view id="y" ontap={log} main-thread:ontap={${at("y", "event.stopPropagation()")}}></view>`;
		const markup = `<view id="x" ontap={log} main-thread:ontap={${at("x", "")}}>${inner}</view>`;
		const page = pageOf(markup, "", {
			log: (event: { currentTarget: { id: string } }) => heard.push(event.currentTarget.id),
		});
		page.tap("y");

		expect([page.title("x"), page.title("y")]).toEqual([undefined, "y"]);
		expect(heard).toEqual(["y"]);
	});

	it("stops the element's own background handler with stopImmediatePropagation", () => {
		const heard: string[] = [];
		const stop = at("x", "event.stopImmediatePropagation()");
		const page = pageOf(`<view id="x" ontap={log} main-thread:ontap={${stop}}></view>`, "", {
			log: () => heard.push("x"),
		});
		page.tap("x");

		expect(heard).toEqual([]);
	});

	it("gives another function, or none, without keeping a catch", () => {
		const inner = `<view id="y" main-thread:oncatchtap={shown ? ${at("y", "")} : null}></view>`;
		const markup = `<view id="x" main-thread:ontap={${at("x", "")}}>${inner}</view>`;
		const page = pageOf(markup);
		page.tap("y");
		expect([page.title("x"), page.title("y")]).toEqual([undefined, "y"]);

		page.update({ shown: false });
		page.tap("y");
		expect(page.title("x")).toBe("x");
	});

	it("runs each listener of an element in its phase", () => {
		const script = `const add = (event, text) => {
			"main thread";
			const { currentTarget } = event;
			currentTarget.setAttribute("title", (currentTarget.getAttribute("title") ?? "") + text);
		};`;
		const markup = `<view id="x" main-thread:ontap={${adds("bubble ")}} main-thread:ontapcapture={${adds("capture ")}} main-thread:onglobaltap={${adds("global ")}}></view>`;
		const page = pageOf(markup, script);
		page.tap("x");

		expect(page.title("x")).toBe("global capture bubble ");
	});

	it("keeps the other thread's handler when one goes", () => {
		const heard: string[] = [];
		const markup = `<view id="x" {...user} main-thread:ontap={b ? ${at("x", "")} : null}></view>`;
		const given = { user: { ontap: () => heard.push("x") }, b: 1 };
		const page = pageOf(markup, "", given);
		page.update({ b: 0 });
		page.tap("x");
		expect([page.title("x"), heard]).toEqual([undefined, ["x"]]);

		page.update({ b: 1 });
		page.update({ user: {} });
		page.tap("x");
		expect([page.title("x"), heard]).toEqual(["x", ["x"]]);
	});

	it("reports what a function throws, or an async one rejects with", async () => {
		const script = `
			const fail = () => { "main thread"; throw new Error("now"); };
			const later = async () => { "main thread"; throw new Error("later"); };
		`;
		const markup = `<view id="x" main-thread:ontap={fail}></view><view id="y" main-thread:ontap={later}></view>`;
		const page = pageOf(markup, script);
		page.tap("x");
		page.tap("y");
		await turn();

		expect(page.errors).toEqual(["Error: now", "Error: later"]);
	});

	it("flushes once for all a function changes", async () => {
		const change = `
			event.currentTarget.setStyleProperty("opacity", 0);
			event.currentTarget.setStyleProperties({ color: "red" });
		`;
		const page = pageOf(`<view id="x" main-thread:ontap={${at("x", change)}}></view>`);
		const flushes = page.threads.flushes.length;
		page.tap("x");
		expect(page.threads.flushes).toHaveLength(flushes);
		await turn();

		expect(page.threads.flushes).toHaveLength(flushes + 1);
	});

	it.each([
		["main-thread:bindtap={f}", "write an event, as main-thread:ontap"],
		["main-thread:onbindlongpress={f}", "write an event, as main-thread:onlongpress"],
		["main-thread:ontap={log}", 'Start its body with "main thread"'],
	])("tells of %s", (attribute, problem) => {
		const script = `const f = () => { "main thread"; };`;
		const page = pageOf(`<view ${attribute}></view>`, script, { log: () => {} });

		expect([...page.threads.warnings, ...page.errors].join()).toContain(problem);
	});
});

/** A page whose element `x` runs `body` with its element, and shows what it returns as JSON. */
function elementPage(body: string, attributes = "", content = ""): FunctionsPage {
	const listener = `async (event) => {
		"main thread";
		const element = event.currentTarget;
		const shown = await (async () => { ${body} })().catch((error) => error.message);
		element.setAttribute("title", JSON.stringify(shown) ?? "undefined");
	}`;
	return pageOf(`<view id="x" ${attributes} main-thread:ontap={${listener}}>${content}</view>`);
}

async function shownBy(page: FunctionsPage): Promise<unknown> {
	page.tap("x");
	for (let frame = 0; frame < 3; frame++) {
		await turn();
		page.threads.runFrame();
	}
	await turn();
	return JSON.parse(String(page.title("x")));
}

describe("An element on the main thread", () => {
	it.each([
		["an attribute", `return element.getAttribute("alt");`, "here"],
		["null for an attribute it doesn't have", `return element.getAttribute("none");`, null],
		["its attributes' names", `return element.getAttributeNames();`, ["alt"]],
		["a computed style", `return element.getComputedStyleProperty("color");`, "red"],
		["a child by its class", `return element.querySelector(".b").getAttribute("alt");`, "b"],
		["null for no such child", `return element.querySelector(".none");`, null],
		[
			"its children by their tag",
			`return element.querySelectorAll("image").map((each) => each.getAttribute("alt"));`,
			["a", "b"],
		],
		[
			"a UI method's answer",
			`return element.invoke("scrollTo", { offset: 2 });`,
			{ method: "scrollTo", params: { offset: 2 } },
		],
	])("gives %s", async (_, body, expected) => {
		const content = `<image alt="a" /><image class="b" alt="b" />`;
		const page = elementPage(body, `alt="here" style="color: red"`, content);

		expect(await shownBy(page)).toEqual(expected);
		expect(page.errors).toEqual([]);
	});

	it("sets data, a class and an id where Lynx keeps them", async () => {
		const page = elementPage(`
			element.setAttribute("data-n", 2);
			element.setAttribute("class", "big");
			element.setAttribute("id", "y");
		`);
		page.tap("x");
		await turn();

		expect(page.byId("y")).toMatchObject({ dataset: { n: 2 }, classes: "big" });
	});

	it("keeps a style it set when Svelte writes the element's style again", () => {
		const set = at("x", `event.currentTarget.setStyleProperty("opacity", shown ? 0.5 : null)`);
		const page = pageOf(
			`<view id="x" style="opacity: 1; width: {a}px" main-thread:ontap={${set}}></view>`,
		);
		page.tap("x");
		page.update({ a: 5 });
		expect(page.engine.markup()).toContain("opacity: 0.5");
		expect(page.engine.markup()).toContain("width: 5px");

		page.update({ shown: false });
		page.tap("x");
		expect(page.engine.markup()).not.toContain("0.5");
	});

	it("asks a UI method again once Lynx has made the element a UI", async () => {
		const page = elementPage(`return element.invoke("scrollTo");`);
		page.engine.codes.set("scrollTo", 6);
		page.tap("x");
		await turn();
		expect(page.engine.invoked).toHaveLength(1);

		page.engine.codes.delete("scrollTo");
		expect(await shownBy(page)).toEqual({ method: "scrollTo", params: {} });
	});

	it("rejects when a UI method fails", async () => {
		const page = elementPage(`return element.invoke("scrollTo");`);
		page.engine.codes.set("scrollTo", 3);

		expect(await shownBy(page)).toBe("scrollTo: Lynx answered code 3.");
	});
});

/** The background's keeper, with the ids it asked the main thread to free. */
function keeper(): { readonly sent: SentToMainThread; readonly asked: number[] } {
	const asked: number[] = [];
	const sent = new SentToMainThread({
		freeFunction: (id) => asked.push(id),
		freeRef() {},
		observer() {},
	});
	return { sent, asked };
}

/** The main thread's, with what it told the background is free. */
function onMainThread(): { readonly functions: MountFunctions; readonly freed: number[] } {
	const freed: number[] = [];
	const functions = new MountFunctions({
		calls: new WaitingCalls(),
		send: (message) => {
			if (message.t === "freed") {
				freed.push(...message.ids);
			}
		},
	});
	return { functions, freed };
}

describe("What the threads keep for each other", () => {
	it("is a background function until the main thread answered as often as it was asked", async () => {
		const { sent, asked } = keeper();
		const own = mainThreadFunction(
			"f",
			() => ({}),
			"f",
			() => [() => () => "here"],
		);
		const { sent: given = [] } = jsonForMainThread(own);
		const id = own.background[0]?.id ?? 0;
		const here = { ok: true, value: "here" };
		sent.hold(given);
		sent.letGo(given);
		sent.hold(given);
		sent.freed([id]);
		expect(await sent.call(id, "[]")).toEqual(here);

		sent.letGo(given);
		sent.hold(given);
		sent.letGo(given);
		expect(asked).toEqual([id, id, id]);
		sent.freed([id]);
		expect(await sent.call(id, "[]")).toEqual(here);

		sent.freed([id]);
		expect(await sent.call(id, "[]")).toMatchObject({ ok: false });
	});

	it("is a background function while any main-thread function has it", async () => {
		defineMainThreadFunction("kept", (_, background) => () => background);
		const { functions, freed } = onMainThread();
		const json = JSON.stringify(
			mainThreadFunction(
				"kept",
				() => ({}),
				"kept",
				() => [() => null],
			),
		).replace("[null]", "[7]");
		const kept = [functions.read(json)];
		functions.read(json);
		functions.freeFunction(7);
		await collected();
		expect(kept).toHaveLength(1);
		expect(freed).toEqual([]);

		kept.pop();
		await collected();
		expect(freed).toEqual([7]);
	});

	it("is a ref until the background has it no more", () => {
		const { functions } = onMainThread();
		const json = JSON.stringify(mainThreadRef(1));
		// Boundary: the JSON is of a ref.
		const read = (): { current: unknown } => functions.read(json) as { current: unknown };
		read().current = 2;
		expect(read().current).toBe(2);

		const id = Number(/-?\d+/.exec(json.replace("\uE000", ""))?.[0]);
		functions.freeRef(id);
		expect(read().current).toBe(1);
	});
});
