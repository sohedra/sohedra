import { describe, expect, it } from "vitest";

import type { MenuFilterProviderChangeEventDetails } from "../../../src/index.js";
import { drawSearch } from "../../kit/kit-menu.js";
import type { AppItem } from "./fixtures/menu-app.svelte";

const named = (...labels: string[]): AppItem[] => labels.map((label) => ({ label }));
type Details = MenuFilterProviderChangeEventDetails;

describe("Menu.FilterProvider", () => {
	it("tells the app that a text was typed, that the field was emptied, and that a close did", async () => {
		const { openByMouse, type, press, click, queries } = await drawSearch();
		await openByMouse();
		await type("c");
		await press("Back");
		await type("cu");
		await click("clear");
		await type("p");
		await press("Escape");
		expect(queries()).toEqual([
			'"c":input-change',
			'"":input-clear',
			'"c":input-change',
			'"cu":input-change',
			'"":clear-press',
			'"p":input-change',
			'"":popup-close',
		]);
	});

	it("leaves the field and the items as they were when the app cancels an edit", async () => {
		const { openByMouse, type, textIn, found } = await drawSearch({
			filter: { onValueChange: (_: string, details: Details) => details.cancel() },
		});
		await openByMouse();
		await type("cu");
		expect(textIn("input")).toBe("");
		expect(found()).toEqual(["Copy", "Cut", "Paste"]);
	});

	it("keeps the text for the next opening when the app cancels that a close empties it", async () => {
		const { openByMouse, type, press, textIn, found } = await drawSearch({
			filter: {
				onValueChange: (_: string, details: Details) =>
					details.reason === "popup-close" && details.cancel(),
			},
		});
		await openByMouse();
		await type("cu");
		await press("Escape");
		await openByMouse();
		expect(textIn("input")).toBe("cu");
		expect(found()).toEqual(["Cut"]);
	});

	it("filters by its `defaultValue` from the first opening, and by the app's `value`", async () => {
		const first = await drawSearch({ filter: { defaultValue: "cu" } });
		await first.openByMouse();
		expect(first.textIn("input")).toBe("cu");
		expect(first.found()).toEqual(["Cut"]);
		const { props, act, openByMouse, textIn, found } = await drawSearch({
			filter: { value: "co" },
		});
		await openByMouse();
		expect(found()).toEqual(["Copy"]);
		props.filter = { value: "pa" };
		await act();
		expect(textIn("input")).toBe("pa");
		expect(found()).toEqual(["Paste"]);
	});

	it("goes by the app's own `filter`, and by none with `null`", async () => {
		const own = await drawSearch({
			filter: { filter: (text: string, query: string) => text.endsWith(query) },
		});
		await own.openByMouse();
		await own.type("e");
		expect(own.found()).toEqual(["Paste"]);
		const none = await drawSearch({ filter: { filter: null } });
		await none.openByMouse();
		await none.type("zz");
		expect(none.found()).toEqual(["Copy", "Cut", "Paste"]);
	});

	it("compares by its `locale`", async () => {
		const items = named("Öl", "Obst");
		const swedish = await drawSearch({ items, filter: { locale: "sv" } });
		await swedish.openByMouse();
		await swedish.type("o");
		expect(swedish.found()).toEqual(["Obst"]);
		const english = await drawSearch({ items, filter: { locale: "en" } });
		await english.openByMouse();
		await english.type("o");
		expect(english.found()).toEqual(["Öl", "Obst"]);
	});

	describe("autoHighlight", () => {
		it("highlights the first match once something is typed, and Enter presses it", async () => {
			const { openByMouse, type, press, highlighted, others } = await drawSearch({
				filter: { autoHighlight: true },
			});
			await openByMouse();
			expect(highlighted()).toEqual([]);
			await type("c");
			expect(highlighted()).toEqual(["Copy"]);
			await type("u");
			expect(highlighted()).toEqual(["Cut"]);
			await press("Enter");
			expect(others()).toEqual(["Cut", "false:item-press"]);
		});

		it("has the arrows stay in the list, and forgets the highlight with the text", async () => {
			const { openByMouse, type, press, highlighted } = await drawSearch({
				filter: { autoHighlight: true },
			});
			await openByMouse();
			await type("c");
			await press("Up");
			expect(highlighted()).toEqual(["Cut"]);
			await press("Down");
			expect(highlighted()).toEqual(["Copy"]);
			await press("Back");
			expect(highlighted()).toEqual([]);
		});

		it('set to "always" highlights the first item at once, also as the mouse leaves', async () => {
			const { openByMouse, hover, type, highlighted } = await drawSearch({
				filter: { autoHighlight: "always" },
			});
			await openByMouse();
			expect(highlighted()).toEqual(["Copy"]);
			await hover("item Cut");
			await hover("page", 35);
			expect(highlighted()).toEqual(["Cut"]);
			await type("p");
			expect(highlighted()).toEqual(["Copy"]);
		});
	});

	it("drops the highlight of items that the app replaces, with `filter={null}`", async () => {
		const { props, act, openByMouse, press, highlighted } = await drawSearch({
			filter: { filter: null },
		});
		await openByMouse();
		await press("Down");
		expect(highlighted()).toEqual(["Copy"]);
		props.items = named("Undo", "Redo");
		await act();
		expect(highlighted()).toEqual([]);
	});
});

describe("Menu.Clear", () => {
	it("is there only while there is a text, empties it, and gives focus back to the field", async () => {
		const { openByMouse, type, press, click, linesOf, textIn, highlighted, focused, found } =
			await drawSearch({ items: named("Copy", "Cut") });
		await openByMouse();
		expect(linesOf("clear")).toBeNull();
		await type("c");
		await press("Down");
		expect(linesOf("clear")).toEqual(["clear"]);
		await click("clear");
		expect(textIn("input")).toBe("");
		expect(highlighted()).toEqual([]);
		expect(focused()).toBe("input");
		expect(found()).toEqual(["Copy", "Cut"]);
		expect(linesOf("clear")).toBeNull();
	});

	it("gives focus back to the field also where a press moves no focus by itself", async () => {
		const { openByMouse, type, focus, click, focused } = await drawSearch(
			{ popupButton: true },
			{ autoFocus: false },
		);
		await openByMouse();
		await type("c");
		await focus("undo");
		await click("clear");
		expect(focused()).toBe("input");
	});

	it("does nothing while it or its menu is disabled", async () => {
		const pressed: string[] = [];
		const own = await drawSearch({
			clear: { disabled: true, onPress: () => void pressed.push("clear") },
		});
		await own.openByMouse();
		await own.type("cu");
		await own.click("clear");
		expect(own.textIn("input")).toBe("cu");
		expect(pressed).toEqual([]);
		const all = await drawSearch({
			root: { disabled: true, defaultOpen: true },
			filter: { defaultValue: "cu" },
		});
		await all.click("clear");
		expect(all.textIn("input")).toBe("cu");
		expect(all.queries()).toEqual([]);
	});

	it("runs the app's own press handler, and is passed over by Tab", async () => {
		const pressed: string[] = [];
		const { openByMouse, type, click, press, focused } = await drawSearch({
			clear: { onPress: () => void pressed.push("clear") },
		});
		await openByMouse();
		await type("cu");
		await click("clear");
		expect(pressed).toEqual(["clear"]);
		await type("cu");
		await press("Tab");
		expect(focused()).toBe("after");
	});
});
