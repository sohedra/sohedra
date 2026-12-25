import { describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";

import { pageOf, turn } from "../helpers/app-page.ts";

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
		const page = pageOf(
			calling("runOnMainThread(add)(1, 2)", "runOnMainThread(later)().then(log, log)"),
			script,
			{ a: 4, log: (value: unknown) => heard.push(value) },
		);
		page.tap("x");
		await page.answered();

		expect(heard).toEqual(expect.arrayContaining([{ sum: 7 }, undefined]));
	});

	it.each([
		["what the function throws", `throw new TypeError("no")`, "no"],
		["what an async one rejects with", `return Promise.reject(new Error("later"))`, "later"],
		["an element as the answer", "return box.current", "An element can't go to the background"],
	])("rejects with %s", async (_, body, problem) => {
		const heard: string[] = [];
		const script = `const box = mainThreadRef(); const f = () => { "main thread"; ${body}; };`;
		const page = pageOf(
			calling("runOnMainThread(f)()", "", "<view main-thread:ref={box}></view>"),
			script,
			{ log: (value: unknown) => heard.push(String(value)) },
		);
		page.tap("x");
		await page.answered();

		expect(heard.join()).toContain(problem);
	});

	it("sees all that changed with it, and shows with it", async () => {
		const script = `const box = mainThreadRef(); let isOn = $state(false);
			const mark = () => { "main thread"; box.current.setAttribute("title", box.current.getAttribute("alt")); };`;
		const markup = `<view ontap={() => { runOnMainThread(mark)(); isOn = true; }} id="x"></view>{#if isOn}<view id="y" alt="here" main-thread:ref={box}></view>{/if}`;
		const page = pageOf(markup, script);
		page.tap("x");
		flushSync();
		page.threads.sendNow();

		expect(page.title("y")).toBe("here");
		expect(page.patches).toHaveLength(1);
	});

	it("waits for the first frame's page, when the component calls it", async () => {
		const heard: unknown[] = [];
		const script = `const twice = (n) => { "main thread"; return n * 2; };
			runOnMainThread(twice)(4).then(log);`;
		const page = pageOf(`<view></view>`, script, { log: (value: unknown) => heard.push(value) });
		await page.answered();

		expect(heard).toEqual([8]);
		expect(page.errors).toEqual([]);
	});

	it("rejects when the page is gone", async () => {
		const heard: string[] = [];
		const props = { log: (value: unknown) => heard.push(String(value)) };
		const script = `const never = () => { "main thread"; return new Promise(() => {}); };`;
		const page = pageOf(calling("runOnMainThread(never)()"), script, props);
		page.tap("x");
		await page.answered();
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
		const page = pageOf("<view></view>", script, { log }, { mainProps: {} });
		page.threads.destroy();
		await run?.().catch((error: unknown) => heard.push(String(error)));

		expect(heard.join()).toContain("The page is gone");
	});

	it("needs a main-thread function", () => {
		const page = pageOf(`<view id="x" ontap={() => runOnMainThread(() => 1)()}></view>`);
		page.tap("x");

		expect(page.errors.join()).toContain("runOnMainThread needs a main-thread function");
	});
});
