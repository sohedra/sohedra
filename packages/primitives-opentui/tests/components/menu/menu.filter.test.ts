import { describe, expect, it } from "vitest";

import type { MenuFilter } from "../../../src/index.js";
import { drawSearch } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import type { AppItem } from "./fixtures/menu-app.svelte";
import MenuUseFilter from "./fixtures/menu-use-filter.svelte";

const named = (...labels: string[]): AppItem[] => labels.map((label) => ({ label }));

describe("A filterable Menu", () => {
	it.each([
		{ text: "a", found: ["Paste", "Save as", "Élan"] },
		{ text: "SA", found: ["Save as"] },
		{ text: "el", found: ["Élan"] },
		{ text: "save-as", found: ["Save as"] },
		{ text: "zz", found: [] },
	])("lists $found for $text", async ({ text, found: names }) => {
		const { openByMouse, type, found } = await drawSearch({
			items: named("Copy", "Paste", "Save as", "Élan"),
		});
		await openByMouse();
		await type(text);
		expect(found()).toEqual(names);
	});

	it("filters by a text that is pasted", async () => {
		const { act, keys, openByMouse, found, textIn } = await drawSearch();
		await openByMouse();
		await act(() => keys.pasteBracketedText("cu"));
		expect(textIn("input")).toBe("cu");
		expect(found()).toEqual(["Cut"]);
	});

	it("matches an item by its `label`, or by its text without one", async () => {
		const { openByMouse, press, type, found } = await drawSearch({
			items: [
				{ label: "Copy", props: { label: "Duplicate" } },
				{ label: "Cut", bare: true },
			],
		});
		await openByMouse();
		await type("cu");
		expect(found()).toEqual(["Cut"]);
		await press("Back");
		await press("Back");
		await type("dup");
		expect(found()).toEqual(["Copy"]);
	});

	it("matches every kind of item, and keeps what was ticked while it is filtered out", async () => {
		const { openByMouse, type, press, click, found, ticked } = await drawSearch({
			items: [
				{ label: "Wrap", kind: "checkbox" },
				{ label: "Theme", kind: "radio group", items: [{ label: "Dark", kind: "radio" }] },
				{ label: "Share", items: named("Mail") },
			],
		});
		await openByMouse();
		await click("item Wrap");
		await click("item Dark");
		await type("sh");
		expect(found()).toEqual(["Share"]);
		await press("Back");
		await press("Back");
		expect(ticked()).toEqual(["Wrap", "Dark"]);
	});

	it("lists a disabled item like any other", async () => {
		const { openByMouse, type, found } = await drawSearch({
			items: [{ label: "Copy", props: { disabled: true } }, { label: "Paste" }],
		});
		await openByMouse();
		await type("co");
		expect(found()).toEqual(["Copy"]);
	});

	it("hides a group without a match, its label too, and shows it again", async () => {
		const { openByMouse, type, press, found } = await drawSearch({
			items: [
				{ label: "Text", kind: "group", items: named("Copy") },
				{ label: "Theme", kind: "radio group", items: [{ label: "Dark", kind: "radio" }] },
			],
		});
		await openByMouse();
		await type("co");
		expect(found()).toEqual(["Text", "Copy"]);
		await press("Back");
		await press("Back");
		await type("da");
		expect(found()).toEqual(["Theme", "Dark"]);
		await press("Back");
		await press("Back");
		expect(found()).toEqual(["Text", "Copy", "Theme", "Dark"]);
	});

	it("keeps a group while its submenu's trigger stays for the open submenu", async () => {
		const { openByMouse, hover, wait, type, found } = await drawSearch({
			items: [
				{
					label: "File",
					kind: "group",
					items: [
						{
							label: "Share",
							items: named("Mail"),
							root: { onOpenChange: (open, details) => !open && details.cancel() },
						},
					],
				},
			],
		});
		await openByMouse();
		await hover("item Share");
		await wait();
		await type("x");
		expect(found()).toEqual(["File", "Share"]);
	});

	it("scrolls the list back to its top as something is typed", async () => {
		const { openByMouse, press, type, found } = await drawSearch({
			items: Array.from({ length: 30 }, (_, index) => ({ label: `Line ${index}` })),
			list: { maxHeight: 4 },
		});
		await openByMouse();
		await press("Up");
		expect(found()).toContain("Line 29");
		await type("l");
		expect(found()[0]).toBe("Line 0");
	});

	it("leaves the list where it is as the app changes the text itself", async () => {
		const { props, act, openByMouse, press, found } = await drawSearch({
			filter: { value: "" },
			items: Array.from({ length: 30 }, (_, index) => ({ label: `Line ${index}` })),
			list: { maxHeight: 4 },
		});
		await openByMouse();
		await press("Up");
		props.filter = { value: "line" };
		await act();
		expect(found()).toContain("Line 29");
	});

	it("stays above its trigger as what is typed makes it shorter", async () => {
		const { openByMouse, type, boxOf } = await drawSearch({ top: 13 });
		await openByMouse();
		const bottom = () => boxOf("popup")[1] + boxOf("popup")[3];
		const above = boxOf("trigger")[1];
		expect(bottom()).toBe(above);
		await type("cu");
		expect(bottom()).toBe(above);
	});

	it("lists an item that comes while there is a text", async () => {
		const { props, act, openByMouse, type, found } = await drawSearch();
		await openByMouse();
		await type("cr");
		expect(found()).toEqual([]);
		props.items = named("Copy", "Crop");
		await act();
		expect(found()).toEqual(["Crop"]);
	});

	it("follows a new `label` of an item that is filtered out", async () => {
		const { props, act, openByMouse, type, found } = await drawSearch({ items: named("Copy") });
		await openByMouse();
		await type("dup");
		expect(found()).toEqual([]);
		props.items = [{ label: "Copy", props: { label: "Duplicate" } }];
		await act();
		expect(found()).toEqual(["Copy"]);
	});

	it("lists all again on the next opening", async () => {
		const { openByMouse, type, press, found, textIn } = await drawSearch();
		await openByMouse();
		await type("cu");
		await press("Escape");
		await openByMouse();
		expect(textIn("input")).toBe("");
		expect(found()).toEqual(["Copy", "Cut", "Paste"]);
	});

	it("leaves a plain submenu in it as it is", async () => {
		const { openByMouse, type, press, listed, focused } = await drawSearch({
			items: [{ label: "Share", items: named("Mail", "Chat") }],
		});
		await openByMouse();
		await type("sh");
		await press("Down");
		await press("Right");
		expect(listed("popup Share")).toHaveLength(2);
		await type("c");
		expect(focused()).toBe("item Chat");
	});
});

describe("Menu.Empty", () => {
	it("shows only while nothing matches, right below the field", async () => {
		const { openByMouse, type, press, linesOf, boxOf } = await drawSearch();
		await openByMouse();
		expect(linesOf("empty")).toBeNull();
		await type("zz");
		expect(linesOf("empty")).toEqual(["Nothing"]);
		const rows = ["input", "clear", "empty"].map((id) => [boxOf(id)[1], boxOf(id)[3]]);
		const top = boxOf("input")[1];
		expect(rows).toEqual([
			[top, 1],
			[top + 1, 1],
			[top + 2, 1],
		]);
		await press("Back");
		await press("Back");
		expect(linesOf("empty")).toBeNull();
	});

	it("keeps its row in a popup without room for it and the list", async () => {
		const { openByMouse, type, linesOf } = await drawSearch({
			popup: { height: 5 },
			list: { border: true },
		});
		await openByMouse();
		await type("zz");
		expect(linesOf("empty")).toEqual(["Nothing"]);
	});

	it("isn't made for a moment as a menu with items opens", async () => {
		let made = 0;
		const { openByMouse, type } = await drawSearch({ onEmpty: () => void (made += 1) });
		await openByMouse();
		expect(made).toBe(0);
		await type("zz");
		expect(made).toBe(1);
	});

	it("shows in a menu without items, and goes once one comes", async () => {
		const { props, act, openByMouse, linesOf } = await drawSearch({ items: [] });
		await openByMouse();
		expect(linesOf("empty")).toEqual(["Nothing"]);
		props.items = named("Copy");
		await act();
		expect(linesOf("empty")).toBeNull();
	});
});

describe("Menu.useFilter", () => {
	it("matches anywhere, at the start or at the end", async () => {
		let filter!: MenuFilter;
		await drawScreen(MenuUseFilter, { onFilter: (made) => (filter = made) });
		expect(filter.contains("Café", "AF")).toBe(true);
		expect(filter.startsWith("Café", "ca")).toBe(true);
		expect(filter.startsWith("Café", "fe")).toBe(false);
		expect(filter.endsWith("Café", "fe")).toBe(true);
	});
});
