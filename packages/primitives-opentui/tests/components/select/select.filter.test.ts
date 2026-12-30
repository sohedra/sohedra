import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it } from "vitest";

import type { Select } from "../../../src/index.js";
import { drawSearch } from "../../kit/kit-search.js";
import { drawSelect } from "../../kit/kit-select.svelte.js";
import { COUNTRIES } from "./fixtures/select-search.svelte";
import SelectUseFilter from "./fixtures/select-use-filter.svelte";

const country = (label: string) => ({ value: label, label });
const ALL = COUNTRIES.map(({ label }) => label);

describe("A filterable Select", () => {
	it.each([
		{ text: "GER", keeps: ["Germany"] },
		{ text: "reunion", keeps: ["Réunion"] },
		{ text: "guinea bissau", keeps: ["Guinea-Bissau"] },
		{ text: "an", keeps: ["Germany", "Japan"] },
	])(
		'keeps what matches "$text", whatever its case, accents and punctuation',
		async ({ text, keeps }) => {
			const { click, type, found } = await drawSearch({
				items: ["Germany", "Réunion", "Guinea-Bissau", "Japan"].map(country),
			});
			await click("trigger");
			await type(text);
			expect(found()).toEqual(keeps);
		},
	);

	it("filters by a text that is pasted", async () => {
		const { act, keys, click, found, textIn } = await drawSearch();
		await click("trigger");
		await act(() => keys.pasteBracketedText("jap"));
		expect(textIn("input")).toBe("jap");
		expect(found()).toEqual(["Japan"]);
	});

	it("takes a text longer than a terminal's field does by itself", async () => {
		const { act, keys, click, textIn } = await drawSearch();
		await click("trigger");
		await act(() => keys.pasteBracketedText("a".repeat(5000)));
		expect(textIn("input")).toHaveLength(5000);
	});

	it("matches an item by its `label`, not by its text", async () => {
		const { click, type, press, found } = await drawSearch({
			items: [
				{ value: "us", label: "Option 1", props: { label: "United States" } },
				{ value: "fr", label: "Option 2", props: { label: "France" } },
			],
		});
		await click("trigger");
		await type("united");
		expect(found()).toEqual(["Option 1"]);
		for (let i = 0; i < 6; i++) {
			await press("Back");
		}
		await type("option");
		expect(found()).toEqual([]);
	});

	it("leaves the mark of a chosen item out of its name", async () => {
		const { click, type, linesOf } = await drawSearch({ value: "fr" });
		await click("trigger");
		await type("france");
		expect(linesOf("list")).toEqual(["France ✓"]);
	});

	it("filters a disabled item like any other", async () => {
		const { click, type, found } = await drawSearch({
			items: [{ ...COUNTRIES[0]!, props: { disabled: true } }, ...COUNTRIES.slice(1)],
		});
		await click("trigger");
		await type("au");
		expect(found()).toEqual(["Australia"]);
		await type("x");
		expect(found()).toEqual([]);
	});

	it("goes by the app's own `filter`", async () => {
		const { click, type, found } = await drawSearch({
			provider: { filter: (text, query) => text.length === Number(query) },
		});
		await click("trigger");
		await type("5");
		expect(found()).toEqual(["Japan"]);
	});

	it("shows the items the app finds itself as they are, with `filter={null}`", async () => {
		const { click, type, found } = await drawSearch({
			provider: { filter: null },
			items: (query) => COUNTRIES.filter(({ value }) => String(value).includes(query)),
		});
		await click("trigger");
		await type("jp");
		expect(found()).toEqual(["Japan"]);
	});

	it("hides a group without a match, its label too, and shows it again", async () => {
		const { click, type, press, found } = await drawSearch({
			groups: [
				{ name: "Oceania", items: [COUNTRIES[0]!] },
				{ name: "Europe", items: COUNTRIES.slice(1, 3) },
			],
		});
		await click("trigger");
		await type("ger");
		expect(found()).toEqual(["Europe", "Germany"]);
		for (let i = 0; i < 3; i++) {
			await press("Back");
		}
		expect(found()).toEqual(["Oceania", "Australia", "Europe", "France", "Germany"]);
	});

	it("scrolls the list back to its top as something is typed", async () => {
		const { act, mouse, click, type, boxOf, found } = await drawSearch({
			items: Array.from({ length: 30 }, (_, index) => country(`Place ${index + 10}`)),
			list: { maxHeight: 4 },
		});
		await click("trigger");
		const [x, y] = boxOf("list");
		for (let i = 0; i < 8; i++) {
			await act(() => mouse.scroll(x + 1, y + 1, "down"));
		}
		expect(found()[0]).not.toBe("Place 10");
		await type("p");
		expect(found()[0]).toBe("Place 10");
	});

	describe("Select.Empty", () => {
		it("shows only while nothing matches, and its words can follow the text", async () => {
			const { click, type, press, linesOf } = await drawSearch({
				query: "",
				empty: "No country like {query}",
			});
			await click("trigger");
			expect(linesOf("empty")).toBeNull();
			await type("zz");
			expect(linesOf("empty")).toEqual(["No country like zz"]);
			await type("q");
			expect(linesOf("empty")).toEqual(["No country like zzq"]);
			for (let i = 0; i < 3; i++) {
				await press("Back");
			}
			expect(linesOf("empty")).toBeNull();
		});

		it("keeps its row in a popup without room for it and the list", async () => {
			const { click, type, linesOf } = await drawSearch({
				popup: { height: 5 },
				list: { border: true },
			});
			await click("trigger");
			await type("zz");
			expect(linesOf("empty")).toEqual(["No match"]);
		});

		it("is right below the field, which an empty list takes no row from", async () => {
			const { click, type, boxOf } = await drawSearch();
			await click("trigger");
			await type("zz");
			const [, y, , height] = boxOf("input");
			expect(height).toBe(1);
			expect(boxOf("empty").slice(1)).toEqual([y + 1, boxOf("empty")[2], 1]);
		});

		it("shows once the app takes the last match away, whose group goes too", async () => {
			const europe = { name: "Europe", items: COUNTRIES.slice(1, 3) };
			const { props, act, click, type, found, linesOf } = await drawSearch({
				groups: [{ name: "Oceania", items: [COUNTRIES[0]!] }, europe],
			});
			await click("trigger");
			await type("aus");
			expect(found()).toEqual(["Oceania", "Australia"]);
			props.groups = [{ name: "Oceania", items: [] }, europe];
			await act();
			expect(linesOf("empty")).toEqual(["No match"]);
		});

		it("isn't made for a moment as the popup opens", async () => {
			const made: unknown[] = [];
			const { click, press } = await drawSearch({
				emptyProps: { [createAttachmentKey()]: (element: unknown) => void made.push(element) },
			});
			await click("trigger");
			await press("Escape");
			await click("trigger");
			expect(made).toEqual([]);
		});
	});

	describe("the value", () => {
		it("stays, with its label, while its item is filtered out", async () => {
			const { log, click, type, label, found } = await drawSearch({ value: "de" });
			await click("trigger");
			log.length = 0;
			await type("jap");
			expect(found()).toEqual(["Japan"]);
			expect(label()).toBe("Germany");
			expect(log.every((entry) => entry.endsWith(":input-change"))).toBe(true);
		});

		it("of several gets a match added to those that are filtered out, and stays open", async () => {
			const { click, type, listed, label, choices } = await drawSearch({
				value: ["de"],
				root: { multiple: true },
			});
			await click("trigger");
			await type("jap");
			await click("item Japan");
			expect(choices()).toEqual(['["de","jp"]:item-press']);
			expect(label()).toBe("Germany, Japan");
			expect(listed()).not.toBeNull();
		});
	});

	it("leaves a plain select in its popup as it is", async () => {
		const { click, type, focus, press, linesOf } = await drawSearch({ nested: true });
		await click("trigger");
		await type("jap");
		await focus("region");
		await press("Enter");
		expect(linesOf("regions")).toEqual(["North", "South"]);
	});

	it("shows every item again on the next opening", async () => {
		const { click, type, press, found, textIn } = await drawSearch();
		await click("trigger");
		await type("jap");
		await press("Escape");
		await click("trigger");
		expect(textIn("input")).toBe("");
		expect(found()).toEqual(ALL);
	});
});

describe("Select.useFilter", () => {
	it("matches anywhere, at the start or at the end, and reads an item through itemToString", async () => {
		let filter!: ReturnType<typeof Select.useFilter>;
		await drawSelect(SelectUseFilter, { onFilter: (made) => (filter = made) });
		expect(filter.contains("Résumé", "SUM")).toBe(true);
		expect(filter.startsWith("Résumé", "resu")).toBe(true);
		expect(filter.startsWith("Résumé", "me")).toBe(false);
		expect(filter.endsWith("Résumé", "me")).toBe(true);
		const item = { code: "jp", name: "Japan" };
		expect(filter.contains(item, "apa", ({ name }) => name)).toBe(true);
		expect(filter.contains(item, "jp", ({ name }) => name)).toBe(false);
	});
});
