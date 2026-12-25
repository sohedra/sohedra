import { describe, expect, it } from "@rstest/core";

import { pageOf } from "../helpers/app-page.ts";
import type { AppPage } from "../helpers/app-page.ts";

/** A list that comes with its one row off screen, which holds `<input id="f" {attribute} />`. */
async function offScreen(attribute: string): Promise<AppPage> {
	const page = pageOf(
		`{#if shown}<list><list-item item-key="k"><input id="f" ${attribute} /></list-item></list>{/if}`,
		"",
		{ user: "first", shown: false },
	);
	page.engine.rowsOnScreen = 0;
	page.update({ shown: true });
	await page.answered();
	return page;
}

describe("a row off screen", () => {
	it.each([
		["text", "last"],
		["a number", 5],
		["true", true],
		["false", false],
		["an object", { x: 1 }],
	])("comes on screen with the last value of an attribute: %s", async (_, value) => {
		const page = await offScreen("title={user}");
		page.update({ user: null });
		page.update({ user: value });
		await page.scrollTo(0, 1);
		expect(page.title("f")).toEqual(value);
		expect(page.errors).toEqual([]);
	});

	it("comes on screen without an attribute that went", async () => {
		const page = await offScreen("title={user}");
		page.update({ user: null });
		await page.scrollTo(0, 1);
		expect(page.byId("f").attributes.has("title")).toBe(false);
	});

	it.each([
		["last", "last"],
		[5, "5"],
		[true, "true"],
		[false, "false"],
		[null, ""],
	])("comes on screen with its field's last text: %j", async (value, text) => {
		const page = await offScreen("value={user}");
		page.update({ user: "between" });
		page.update({ user: value });
		await page.scrollTo(0, 1);
		expect(page.text("f")).toBe(text);
		expect(page.errors).toEqual([]);
	});

	it("comes on screen with the main-thread function it got last", async () => {
		const mark = `(event) => { "main thread"; event.currentTarget.setAttribute("title", "ran"); }`;
		const page = await offScreen(`main-thread:ontap={user === "marked" ? ${mark} : null}`);
		page.update({ user: "marked" });
		await page.scrollTo(0, 1);
		page.tap("f");
		expect(page.title("f")).toBe("ran");
		expect(page.errors).toEqual([]);
	});
});

describe("a row's attribute", () => {
	it("reaches the list as the object it is", async () => {
		const page = pageOf(
			`{#if shown}<list><list-item item-key="k" full-span={user}><text>r</text></list-item></list>{/if}`,
			"",
			{ user: { x: 1 }, shown: false },
		);
		page.update({ shown: true });
		await page.answered();

		const list = page.engine.find(({ tag }) => tag === "list")?.list;
		expect(list?.toldOf.get("k")?.["full-span"]).toEqual({ x: 1 });
		expect(page.errors).toEqual([]);
	});
});

function inRow(content: string): string {
	return `<list><list-item item-key="k">${content}</list-item></list>`;
}

/** The patches sent as `user` changes on a page with `markup`. */
async function sentByChange(markup: string): Promise<unknown[]> {
	const page = pageOf(markup, "", { user: "a" });
	await page.answered();
	const before = page.patches.length;

	page.update({ user: "b" });
	await page.answered();

	return page.patches.slice(before).map(({ ops }) => ops);
}

describe("an attribute that writes no op", () => {
	it.each(["default-value={user}", "reuse-identifier={user}", "main-thread:foo={user}"])(
		"sends no patch when %s changes on an element in a row",
		async (attribute) => {
			expect(await sentByChange(inRow(`<input id="f" ${attribute} />`))).toEqual([]);
		},
	);

	it("sends none for an element outside every row either", async () => {
		expect(await sentByChange('<input id="f" default-value={user} />')).toEqual([]);
	});
});
