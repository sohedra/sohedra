import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectSnippets from "./fixtures/select-snippets.svelte";

const FONTS = [
	{ value: "sans", label: "Sans-serif" },
	{ value: "serif", label: "Serif" },
	{ value: "mono", label: "Monospace" },
];
const BY_NAME = { sans: "Sans-serif", serif: "Serif", mono: "Monospace" };
const NONE_IN_LIST = [{ value: null, label: "Any font" }, ...FONTS];

/** What the trigger says with `value` and the Root's `items`. */
async function shownFor(value: unknown, items?: object, root: object = {}) {
	const { label } = await drawSelect(SelectApp, {
		value,
		root: { ...root, ...(items && { items: items as typeof BY_NAME }) },
		items: FONTS,
	});
	return label();
}

describe("Select.Value", () => {
	describe("with the Root's items", () => {
		it.each([
			{ name: "an array", items: FONTS },
			{ name: "an object of labels", items: BY_NAME },
			{
				name: "groups",
				items: [
					{ value: "text", items: FONTS.slice(0, 2) },
					{ value: "code", items: FONTS.slice(2) },
				],
			},
		])("as $name, shows the value's label", async ({ items }) => {
			expect(await shownFor("mono", items)).toBe("Monospace");
		});

		it.each([
			{ name: "an array", items: FONTS },
			{ name: "an object", items: BY_NAME },
		])("shows a value $name has no label for as it is", async ({ items }) => {
			expect(await shownFor("comic", items)).toBe("comic");
		});

		it("follows labels that change, and finds that of a value they newly have", async () => {
			const { props, act, label } = await drawSelect(SelectApp, {
				value: "sans",
				root: { items: FONTS.slice(0, 1) },
			});
			expect(label()).toBe("Sans-serif");
			props.root = { items: { sans: "Inter", slab: "Slab" } };
			await act();
			expect(label()).toBe("Inter");
			props.value = "slab";
			await act();
			expect(label()).toBe("Slab");
		});
	});

	it("shows the label of an empty text without a placeholder", async () => {
		const { label } = await drawSelect(SelectApp, {
			value: "",
			root: { items: [{ value: "", label: "No font" }, ...FONTS] },
			shown: { placeholder: undefined },
		});
		expect(label()).toBe("No font");
	});

	it("shows the value itself without items", async () => {
		expect(await shownFor("serif")).toBe("serif");
	});

	describe("its placeholder", () => {
		it.each([undefined, null])("shows for %s, until an item is chosen", async (value) => {
			const { click, label } = await drawSelect(SelectApp, { value });
			expect(label()).toBe("Pick one");
			await click("trigger");
			await click("item Banana");
			expect(label()).toBe("banana");
		});

		it.each([
			{ name: "an array", items: NONE_IN_LIST },
			{ name: "an object", items: { null: "Any font", ...BY_NAME } },
		])("gives way to the label $name has for null", async ({ items }) => {
			expect(await shownFor(null, items)).toBe("Any font");
		});

		it.each([
			{ name: "an array's label for null is null", items: [{ value: null, label: null }] },
			{ name: "an object has no label for null", items: BY_NAME },
		])("shows when $name", async ({ items }) => {
			expect(await shownFor(null, items)).toBe("Pick one");
		});

		it("can be a snippet", async () => {
			const { label } = await drawSelect(SelectSnippets, {});
			expect(label()).toBe("Pick a weight");
		});
	});

	describe("an object value", () => {
		const COUNTRIES = [
			{ code: "US", country: "United States" },
			{ code: "CA", country: "Canada" },
		];
		const root = { itemToStringLabel: ({ country }: { country: string }) => country };
		const items = COUNTRIES.map((value) => ({ value, label: value.country }));

		it("is named by itemToStringLabel, from the start and once chosen", async () => {
			const { click, label } = await drawSelect(SelectApp, { value: COUNTRIES[1], root, items });
			expect(label()).toBe("Canada");
			await click("trigger");
			await click("item United States");
			expect(label()).toBe("United States");
		});

		it("with a label and a value shows its label", async () => {
			expect(await shownFor({ value: "CA", label: "Canada" })).toBe("Canada");
		});
	});

	describe("its children", () => {
		it("are given the value, follow it, and win over the items' labels", async () => {
			const { props, act, label } = await drawSelect(SelectApp, {
				value: "sans",
				root: { items: BY_NAME },
				format: (value) => `Font: ${String(value)}`,
			});
			expect(label()).toBe("Font: sans");
			props.value = "mono";
			await act();
			expect(label()).toBe("Font: mono");
		});

		it("win over the placeholder", async () => {
			const { label } = await drawSelect(SelectApp, {
				format: (value) => (value === null ? "No fruit yet" : "Some fruit"),
			});
			expect(label()).toBe("No fruit yet");
		});

		it("are given the list of a multiple select, an empty one without a value", async () => {
			const { click, label } = await drawSelect(SelectApp, {
				root: { multiple: true },
				format: (values) => `${(values as string[]).length} chosen`,
			});
			expect(label()).toBe("0 chosen");
			await click("trigger");
			await click("item Apple");
			await click("item Cherry");
			expect(label()).toBe("2 chosen");
		});
	});

	describe("with multiple", () => {
		const several = { multiple: true };

		it.each([
			{
				name: "an array's labels",
				value: ["serif", "mono"],
				items: FONTS,
				says: "Serif, Monospace",
			},
			{
				name: "an object's labels",
				value: ["sans", "mono"],
				items: BY_NAME,
				says: "Sans-serif, Monospace",
			},
			{
				name: "the values without items",
				value: ["serif", "mono"],
				items: undefined,
				says: "serif, mono",
			},
			{ name: "a single one alone", value: ["sans"], items: FONTS, says: "Sans-serif" },
		])("joins $name with commas", async ({ value, items, says }) => {
			expect(await shownFor(value, items, several)).toBe(says);
		});

		it("shows nothing for an empty list without a placeholder", async () => {
			const { label } = await drawSelect(SelectApp, {
				value: [],
				root: several,
				shown: { placeholder: undefined },
			});
			expect(label()).toBe("");
		});
	});

	it.each([
		{ name: "", root: {}, says: "Bold!" },
		{ name: ", each of several", root: { multiple: true }, says: "Bold!, Light~" },
	])("draws labels that are snippets$name", async ({ root, says }) => {
		const { label } = await drawSelect(SelectSnippets, {
			root,
			value: "multiple" in root ? ["bold", "light"] : "bold",
		});
		expect(label()).toBe(says);
	});
});
