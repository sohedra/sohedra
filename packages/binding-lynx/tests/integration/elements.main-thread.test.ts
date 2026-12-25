import { describe, expect, it } from "@rstest/core";

import { pageOf, turn } from "../helpers/app-page.ts";
import type { AppPage } from "../helpers/app-page.ts";

/** A function that runs `body`, then shows `id` on its element. */
const at = (id: string, body: string): string => {
	return `(event) => { "main thread"; ${body}; event.currentTarget.setAttribute("title", "${id}"); }`;
};

/** A page whose element `x` runs `body` with its element, and shows what it returns as JSON. */
function elementPage(body: string, attributes = "", content = ""): AppPage {
	const listener = `async (event) => {
		"main thread";
		const element = event.currentTarget;
		const shown = await (async () => { ${body} })().catch((error) => error.message);
		element.setAttribute("title", JSON.stringify(shown) ?? "undefined");
	}`;
	return pageOf(`<view id="x" ${attributes} main-thread:ontap={${listener}}>${content}</view>`);
}

/** Runs frames until nothing waits for one. */
async function frames(page: AppPage): Promise<void> {
	for (let frame = 0; frame < 3; frame++) {
		await turn();
		page.threads.runFrame();
	}
	await turn();
}

async function shownBy(page: AppPage): Promise<unknown> {
	page.tap("x");
	await frames(page);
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

	it("keeps the properties it set beside a style it sets as an object", async () => {
		const page = elementPage(`
			element.setStyleProperty("color", "blue");
			element.setAttribute("style", { color: "red", width: "2px" });
		`);
		page.tap("x");
		await turn();
		expect(page.engine.markup()).toContain("color: blue");
		expect(page.engine.markup()).toContain("width: 2px");
	});

	it("asks a UI method again once Lynx has made the element a UI", async () => {
		const page = elementPage(`return element.invoke("scrollTo");`);
		page.engine.codes.set("scrollTo", 6);
		const { length } = page.threads.flushes;
		page.tap("x");
		await turn();
		expect(page.engine.invoked).toHaveLength(1);
		// Lynx makes the UI at a flush.
		expect(page.threads.flushes).toHaveLength(length + 1);

		page.engine.codes.delete("scrollTo");
		await frames(page);
		expect(page.engine.invoked).toHaveLength(2);
		expect(JSON.parse(String(page.title("x")))).toEqual({ method: "scrollTo", params: {} });
	});

	it("rejects when a UI method fails", async () => {
		const page = elementPage(`return element.invoke("scrollTo");`);
		page.engine.codes.set("scrollTo", 3);

		expect(await shownBy(page)).toBe("scrollTo: Lynx answered code 3.");
	});
});
