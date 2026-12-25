import { describe, expect, it } from "@rstest/core";

import { pageOf } from "../helpers/app-page.ts";

const REFUSED = "An element from bind:this can't go to the main thread";

/** The script of a page that has the element `el`, alone and in `held`. */
const HOLDS = `let el = $state(), other = $state(), isShown = $state(true); const held = $derived({ el });`;

/** What a page of `markup` hears as `x` is tapped, beside the element \`el\`. */
async function tapped(
	markup: string,
	script = "",
): Promise<{ heard: unknown[]; title: unknown; errors: string[] }> {
	const heard: unknown[] = [];
	const page = pageOf(
		`<view bind:this={el}></view>{#if isShown}<view bind:this={other}></view>{/if}${markup}`,
		`${HOLDS}${script}`,
		{ log: (value: unknown) => heard.push(value) },
	);
	await page.answered();
	page.tap("x");
	await page.answered();
	return { heard, title: page.title("x"), errors: page.errors };
}

describe("An element from bind:this", () => {
	it.each([
		["an attribute", "data-value={held}"],
		[
			"what a main-thread function captured",
			`main-thread:onlongpress={() => { "main thread"; return held; }}`,
		],
	])("is reported in %s, which is left out", async (_, attribute) => {
		const { errors } = await tapped(`<view id="x"></view>{#if el}<view ${attribute}></view>{/if}`);
		expect(errors).toEqual([expect.stringContaining(REFUSED)]);
	});

	it.each([
		["on the page", ""],
		["off the page", "isShown = false; flushSync();"],
	])("%s, rejects the UI method that has it as a parameter", async (_, before) => {
		const ask = `const ask = () => { const to = other; ${before} el.invoke("scrollTo", { to }).catch((error) => log(error.message)); };`;
		const { heard } = await tapped(
			`<view id="x" ontap={ask}></view>`,
			`import { flushSync } from "svelte";${ask}`,
		);
		expect(heard).toEqual([expect.stringContaining(REFUSED)]);
	});

	it("rejects the call of the background function that answers with it", async () => {
		const tap = `async (event) => { "main thread"; const target = event.currentTarget;
			await runOnBackground(() => held)().catch((error) => target.setAttribute("title", error.message)); }`;
		const { title } = await tapped(`<view id="x" main-thread:ontap={${tap}}></view>`);
		expect(title).toContain(REFUSED);
	});

	it("is itself in a snapshot of the state that has it", async () => {
		const copy = `const copy = () => { const made = $state.snapshot({ el, list: [1] }); log(made.el === el); log(made.list); };`;
		const { heard, errors } = await tapped(`<view id="x" ontap={copy}></view>`, copy);
		expect(errors).toEqual([]);
		expect(heard).toEqual([true, [1]]);
	});
});
