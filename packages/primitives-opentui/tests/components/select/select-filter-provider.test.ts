import { describe, expect, it } from "vitest";

import type { SelectFilterProviderChangeEventDetails } from "../../../src/index.js";
import { drawSearch } from "../../kit/kit-search.js";
import { COUNTRIES } from "./fixtures/select-search.svelte";

const ALL = COUNTRIES.map(({ label }) => label);
const letters = (...labels: string[]) => labels.map((label) => ({ value: label, label }));
const several = { multiple: true };

type Details = SelectFilterProviderChangeEventDetails;

describe("Select.FilterProvider", () => {
	it("tells the app that a text was typed, and that the field was emptied", async () => {
		const { click, type, press, queries } = await drawSearch();
		await click("trigger");
		await type("j");
		await press("Back");
		expect(queries()).toEqual(['"j":input-change', '"":input-clear']);
	});

	it("leaves the field and the items as they were when the app cancels an edit", async () => {
		const { click, type, textIn, found } = await drawSearch({
			provider: { onValueChange: (_: string, details: Details) => details.cancel() },
		});
		await click("trigger");
		await type("j");
		expect(textIn("input")).toBe("");
		expect(found()).toEqual(ALL);
	});

	it("filters by its `defaultValue` from the first opening", async () => {
		const { click, found, textIn } = await drawSearch({ provider: { defaultValue: "ja" } });
		await click("trigger");
		expect(textIn("input")).toBe("ja");
		expect(found()).toEqual(["Japan"]);
	});

	it.each([
		{ locale: "en", keeps: ["Öland", "Oslo"] },
		{ locale: "sv", keeps: ["Oslo"] },
	])("compares letters as its `locale` $locale does", async ({ locale, keeps }) => {
		const { click, type, found } = await drawSearch({
			provider: { locale },
			items: letters("Öland", "Oslo"),
		});
		await click("trigger");
		await type("o");
		expect(found()).toEqual(keeps);
	});

	it("filters by the app's `value`, whatever is typed", async () => {
		const { props, act, click, type, found, textIn } = await drawSearch({
			query: "ja",
			keepsQuery: true,
		});
		await click("trigger");
		await type("x");
		expect(textIn("input")).toBe("ja");
		expect(found()).toEqual(["Japan"]);
		props.query = "ger";
		await act();
		expect(textIn("input")).toBe("ger");
		expect(found()).toEqual(["Germany"]);
	});

	describe("once the popup closed", () => {
		it("empties the text and says why, after the close", async () => {
			const { log, click, type, press } = await drawSearch();
			await click("trigger");
			await type("jap");
			log.length = 0;
			await press("Escape");
			expect(log).toEqual(["false:escape-key", '"":popup-close']);
		});

		it("keeps the text for the next opening when the app cancels that", async () => {
			const { click, type, press, found, textIn } = await drawSearch({
				provider: {
					onValueChange: (_: string, details: Details) => {
						if (details.reason === "popup-close") {
							details.cancel();
						}
					},
				},
			});
			await click("trigger");
			await type("jap");
			await press("Escape");
			await click("trigger");
			expect(textIn("input")).toBe("jap");
			expect(found()).toEqual(["Japan"]);
		});

		it("empties the app's text too when the select goes right after", async () => {
			const { props, act, find, click, type, press, queries } = await drawSearch({
				root: { onOpenChange: (open, details) => !open && details.preventUnmountOnClose() },
			});
			await click("trigger");
			await type("jap");
			await press("Escape");
			expect(queries()).toHaveLength(3);
			props.mounted = false;
			await act();
			expect(find("trigger")).toBeUndefined();
			expect(queries().at(-1)).toBe('"":popup-close');
		});

		it("still shows the items it closed with in a popup kept mounted, and takes no more keys", async () => {
			const { act, find, keys, press, click, type, found, textIn, queries, choices } =
				await drawSearch({
					root: {
						onOpenChange: (open, details) => {
							if (!open) {
								details.preventUnmountOnClose();
							}
						},
					},
				});
			await click("trigger");
			await type("jap");
			await press("Escape");
			expect(found()).toEqual(["Japan"]);
			await act(() => find("input")!.focus());
			await act(() => keys.pressKey("x"));
			await press("Down");
			await press("Enter");
			expect(textIn("input")).toBe("jap");
			expect(found()).toEqual(["Japan"]);
			expect(queries()).toHaveLength(3);
			expect(choices()).toEqual([]);
		});
	});

	describe("once an item of a multiple select is pressed", () => {
		it("empties the text, and says that the press did", async () => {
			const { click, type, queries, found, textIn } = await drawSearch({ root: several });
			await click("trigger");
			await type("jap");
			await click("item Japan");
			expect(queries().at(-1)).toBe('"":input-clear:item');
			expect(textIn("input")).toBe("");
			expect(found()).toEqual(ALL);
		});

		it("keeps the text when the app cancels the choice", async () => {
			const { click, type, textIn, chosen } = await drawSearch({
				root: { ...several, onValueChange: (_, details) => details.cancel() },
			});
			await click("trigger");
			await type("jap");
			await click("item Japan");
			expect(chosen()).toEqual([]);
			expect(textIn("input")).toBe("jap");
		});

		it("keeps the text when the app cancels that", async () => {
			const { click, type, found, textIn, chosen } = await drawSearch({
				root: several,
				provider: {
					onValueChange: (_: string, details: Details) => {
						if (details.isItemPress) {
							details.cancel();
						}
					},
				},
			});
			await click("trigger");
			await type("jap");
			await click("item Japan");
			expect(textIn("input")).toBe("jap");
			expect(found()).toEqual(["Japan"]);
			expect(chosen()).toEqual(["Japan"]);
		});

		it("keeps a text of spaces alone", async () => {
			const { click, textIn, chosen } = await drawSearch({
				root: several,
				provider: { defaultValue: " " },
			});
			await click("trigger");
			await click("item France");
			expect(textIn("input")).toBe(" ");
			expect(chosen()).toEqual(["France"]);
		});

		it.each([
			{ name: "chosen", value: [], text: "ger", item: "Germany", isChosen: true },
			{ name: "taken out", value: ["de"], text: "ger", item: "Germany", isChosen: false },
			{
				name: "taken out of the middle",
				value: ["au", "fr", "jp"],
				text: "fra",
				item: "France",
				isChosen: false,
			},
		])("keeps the highlight on the item $name", async ({ value, text, item, isChosen }) => {
			const { click, type, press, highlighted, chosen, found } = await drawSearch({
				value,
				root: several,
			});
			await click("trigger");
			await type(text);
			await press("Down");
			await press("Enter");
			expect(found()).toEqual(ALL);
			expect(highlighted()).toEqual([item]);
			expect(chosen().includes(item)).toBe(isChosen);
		});
	});

	describe("as the app changes the items", () => {
		it("drops the highlight of items it replaced, with `filter={null}`", async () => {
			const { props, act, click, type, press, highlighted } = await drawSearch({
				provider: { filter: null },
				items: letters("A", "B", "C"),
			});
			await click("trigger");
			await type("q");
			for (let i = 0; i < 3; i++) {
				await press("Down");
			}
			expect(highlighted()).toEqual(["C"]);
			props.items = letters("X", "Y", "Z");
			await act();
			expect(highlighted()).toEqual([]);
		});

		it("keeps `autoHighlight` on the first item, with `filter={null}`", async () => {
			const { props, act, click, type, highlighted } = await drawSearch({
				provider: { filter: null, autoHighlight: true },
				items: letters("A", "B"),
			});
			await click("trigger");
			await type("q");
			expect(highlighted()).toEqual(["A"]);
			props.items = [];
			await act();
			expect(highlighted()).toEqual([]);
			props.items = letters("X", "Y");
			await act();
			expect(highlighted()).toEqual(["X"]);
		});

		it("drops the highlight of items put in another order without a text", async () => {
			const { props, act, click, press, highlighted } = await drawSearch({
				items: letters("A", "B"),
			});
			await click("trigger");
			await press("Down");
			await press("Down");
			expect(highlighted()).toEqual(["B"]);
			props.items = letters("B", "A");
			await act();
			expect(highlighted()).toEqual([]);
		});

		it("matches an item that comes while there is a text", async () => {
			const { props, act, click, type, found } = await drawSearch({ items: letters("Oslo") });
			await click("trigger");
			await type("ro");
			props.items = letters("Oslo", "Rome", "Lima");
			await act();
			expect(found()).toEqual(["Rome"]);
		});
	});
});
