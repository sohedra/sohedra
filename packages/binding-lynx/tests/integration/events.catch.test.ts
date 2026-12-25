import { describe, expect, it } from "@rstest/core";

import { drawnPage } from "../helpers/app-page.ts";
import { compiledCode } from "../helpers/compile.ts";

function inParent(child: string): string {
	return `<view id="parent" ontap={() => log("parent")}>${child}</view>`;
}

describe("An `oncatch…` handler", () => {
	it.each([
		["a value", `<view id="x" oncatchtap={user}></view>`],
		["the short form", `<view id="x" {oncatchtap}></view>`],
		["a choice", `<view id="x" title='a "b"' oncatchtap={user ? user : null}></view>`],
		["quotes", `<view id="x" oncatchtap="{user}"></view>`],
		[
			"a dynamic element",
			`<svelte:element this={"view"} id="x" oncatchtap={user}></svelte:element>`,
		],
		["beside a spread", `<view id="x" {...{ title: "t" }} oncatchtap={user}></view>`],
	])("lets the parent have the event while it is null: %s", async (_, child) => {
		const heard: string[] = [];
		const log = (text: string): unknown => heard.push(text);
		const own = (): unknown => heard.push("own");
		const page = drawnPage(inParent(child), "const oncatchtap = $derived(user);", {
			log,
			user: null,
		});
		const listeners = (): string[] => page.byId("x").listeners.map(({ type }) => type);
		expect(listeners()).toEqual([]);
		await page.takenOver();
		expect(page.patches).toHaveLength(0);
		page.tap("x");
		expect(heard).toEqual(["parent"]);

		page.update({ user: own });
		page.tap("x");
		expect(heard).toEqual(["parent", "own"]);
		page.update({ user: null });
		page.tap("x");
		expect(heard).toEqual(["parent", "own", "parent"]);
		expect(page.errors).toEqual([]);
	});

	it("stays as it is when it is a function written in its place", async () => {
		const heard: string[] = [];
		const markup = inParent(`<view id="x" oncatchtap={() => log("own")}></view>`);
		const page = drawnPage(markup, "", { log: (text: string) => heard.push(text) });
		await page.takenOver();
		page.tap("x");
		expect(heard).toEqual(["own"]);
		expect(compiledCode({ "Page.svelte": markup }, "client")).not.toContain("attribute_effect");
		expect(page.patches).toHaveLength(0);
	});
});
