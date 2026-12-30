import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox, readList } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxUseFilter from "./fixtures/combobox-use-filter.svelte";

const CITIES = ["Ankara", "Berlin", "São Paulo", "St. John's"];

/** The combobox, with focus on its input. */
async function drawFocused(props: AppProps = {}) {
	const combobox = await drawCombobox(props);
	await combobox.focus("input");
	return combobox;
}

describe("Combobox.Root", () => {
	describe("lists what matches the text", () => {
		it.each([
			{ text: "an", found: ["Ankara"] },
			{ text: "BER", found: ["Berlin"] },
			{ text: "sao", found: ["São Paulo"] },
			{ text: "in", found: ["Berlin"] },
			{ text: " ", found: null },
			{ text: "xyz", found: [] },
		])('"$text"', async ({ text, found }) => {
			const { type, names } = await drawFocused({ items: CITIES });
			await type(text);
			expect(names()).toEqual(found);
		});

		it("that is pasted", async () => {
			const { keys, act, names, text } = await drawFocused({ items: CITIES });
			await act(() => keys.pasteBracketedText("berl"));
			expect(text()).toBe("berl");
			expect(names()).toEqual(["Berlin"]);
		});

		it("as the app's `filter` says, given the item and the text", async () => {
			const { type, names, props, act } = await drawFocused({
				items: CITIES,
				root: { filter: (item: string, query: string) => item.startsWith(query) },
			});
			await type("B");
			expect(names()).toEqual(["Berlin"]);
			await type("e");
			props.root = { filter: null };
			await act();
			expect(names()).toEqual(CITIES);
		});

		it("as the app's `filteredItems` say, in their order", async () => {
			const { type, press, names, highlighted, props, act, text } = await drawFocused({
				items: CITIES,
				root: { filteredItems: CITIES },
			});
			await type("a");
			props.root = { filteredItems: ["São Paulo", "Ankara"] };
			await act();
			expect(names()).toEqual(["São Paulo", "Ankara"]);
			await press("Down");
			expect(highlighted()).toEqual(["São Paulo"]);
			await press("Enter");
			expect(text()).toBe("São Paulo");
			// The text is the value's now: the next opening shows every item.
			await press("Down");
			expect(names()).toEqual(CITIES);
		});
	});

	it("lists every item while the text is the value's, and what matches once that is edited", async () => {
		const { press, names, highlighted } = await drawFocused({ items: CITIES, value: "Berlin" });
		await press("Down");
		expect(names()).toEqual(CITIES);
		expect(highlighted()).toEqual(["Berlin"]);
		await press("End");
		await press("Back");
		expect(names()).toEqual(["Berlin"]);
	});

	it("keeps the matches in the list until the popup is gone, not all items for a moment", async () => {
		const seen: (string[] | null)[] = [];
		const { setup, type, press, names } = await drawFocused({ items: CITIES });
		await type("ber");
		await press("Down");
		setup.renderer.on("frame", () => void seen.push(names()));
		await press("Enter");
		expect(seen.filter((lines) => lines !== null && lines.length !== 1)).toEqual([]);
		expect(names()).toBeNull();
	});

	it("goes by its `locale` in what it takes for the same letter", async () => {
		for (const { locale, found } of [
			{ locale: "en", found: ["Ñame"] },
			{ locale: "es", found: [] },
		]) {
			const { type, names } = await drawFocused({ items: ["Ñame", "Higo"], root: { locale } });
			await type("na");
			expect(names()).toEqual(found);
		}
	});
});

describe("Combobox.useFilter", () => {
	async function draw(props: ComponentProps<typeof ComboboxUseFilter>) {
		const screen = await drawScreen(ComboboxUseFilter, props);
		await screen.focus("input");
		return { ...screen, ...readList(screen) };
	}

	it.each([
		{ how: "contains", text: "an", found: ["Ankara", "Lausanne"] },
		{ how: "startsWith", text: "an", found: ["Ankara"] },
		{ how: "endsWith", text: "ne", found: ["Lausanne"] },
	] as const)("finds by $how", async ({ how, text, found }) => {
		const { type, names } = await draw({ how });
		await type(text);
		expect(names()).toEqual(found);
	});

	it.each([
		{ name: "the value's text for every item", options: {}, found: ["Ankara", "Lausanne"] },
		{ name: "it for its item with `multiple`", options: { multiple: true }, found: ["Ankara"] },
	] as const)("takes $name once that is typed again", async ({ options, found }) => {
		const { press, type, names } = await draw({ how: "contains", value: "Ankara", options });
		await press("End");
		await press("Back");
		await type("a");
		expect(names()).toEqual(found);
	});

	it("tells capitals apart with `sensitivity`", async () => {
		const { type, names } = await draw({ how: "contains", options: { sensitivity: "case" } });
		await type("an");
		expect(names()).toEqual(["Lausanne"]);
	});

	it("finds every item while the text is the value's, as the items of the root say", async () => {
		const { press, linesOf, names } = await draw({ how: "contains", value: "Ankara" });
		await press("Down");
		expect(names()).toEqual(["Ankara", "Lausanne"]);
		expect(linesOf("count")).toEqual(["2 cities"]);
	});
});
