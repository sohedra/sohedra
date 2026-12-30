import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, classesOf, drawPhone, tap } from "../../kit/kit-select.js";
import { holdTimers } from "../../kit/kit-time.js";
import SelectFont from "./fixtures/select-font.svelte";

holdTimers();

const FONTS = [
	{ value: "sans", label: "Sans-serif" },
	{ value: "serif", label: "Serif" },
	{ value: "mono", label: "Monospace" },
];
const BY_VALUE = { sans: "Sans-serif", serif: "Serif", mono: "Monospace" };
const shown = () => byId("value").text;

describe("Select.Value", () => {
	it.each([
		{ kind: "a list", items: FONTS },
		{ kind: "an object", items: BY_VALUE },
		{
			kind: "groups",
			items: [
				{ label: "Plain", items: FONTS.slice(0, 1) },
				{ label: "Code", items: FONTS.slice(1) },
			],
		},
	])("shows the label that $kind gives the value, and follows it", async ({ items }) => {
		const { rerender } = await render(SelectFont, { props: { items, value: "sans" } });
		expect(shown()).toBe("Sans-serif");
		await rerender({ value: "mono" });
		expect(shown()).toBe("Monospace");
	});

	it.each([
		{ kind: "a list", items: FONTS },
		{ kind: "an object", items: BY_VALUE },
	])("shows a value as it is when $kind has no label for it", async ({ items }) => {
		await render(SelectFont, { props: { items, value: "script" } });
		expect(shown()).toBe("script");
	});

	it("shows a label that is a snippet, in its text", async () => {
		await render(SelectFont, { props: { hasStyledLabels: true, value: "mono" } });
		expect(shown()).toBe("Monospace");
		expect(byId("value").children.map((child) => child.attribute("data-testid"))).toEqual([
			"styled-mono",
		]);
	});

	it("follows labels that change, and takes the label of a value that comes late", async () => {
		const { rerender } = await render(SelectFont, { props: { items: FONTS, value: "serif" } });
		await rerender({ items: [{ value: "serif", label: "Old style" }] });
		expect(shown()).toBe("Old style");
		await rerender({ value: "slab" });
		expect(shown()).toBe("slab");
		await rerender({ items: [{ value: "slab", label: "Slab serif" }] });
		expect(shown()).toBe("Slab serif");
	});

	it("shows the text that itemToStringLabel gives an object, from the start and once chosen", async () => {
		const cities = [
			{ code: "OSL", name: "Oslo" },
			{ code: "LIM", name: "Lima" },
		];
		await drawPhone({
			options: cities.map((city) => ({ value: city, label: city.name })),
			isNamed: false,
			itemToStringLabel: (city) => (city as { name: string }).name.toUpperCase(),
			defaultValue: cities[0],
		});
		expect(shown()).toBe("OSLO");
		await tap("trigger");
		await tap("Lima");
		expect(shown()).toBe("LIMA");
	});

	it("shows the label of an object that has one, without a converter", async () => {
		const value = { value: "LIM", label: "Lima" };
		await drawPhone({ options: [{ value, label: "Lima" }], isNamed: false, defaultValue: value });
		expect(shown()).toBe("Lima");
	});
});

describe("Select.Value without a value", () => {
	it("shows a placeholder that is a snippet", async () => {
		await render(SelectFont, { props: { hasStyledPlaceholder: true } });
		expect(byId("placeholder").text).toBe("Pick a font");
		expect(shown()).toBe("Pick a font");
	});

	it.each([
		{ kind: "a list", items: [{ value: null, label: "Default font" }, ...FONTS] },
		{ kind: "an object", items: { null: "Default font", ...BY_VALUE } },
	])("shows the label that $kind has for none, in place of the placeholder", async ({ items }) => {
		await render(SelectFont, { props: { items, value: null } });
		expect(shown()).toBe("Default font");
	});

	it.each([
		{ kind: "a list whose item for none has no label", items: [{ value: null, label: null }] },
		{ kind: "an object without a label for none", items: BY_VALUE },
	])("shows the placeholder with $kind", async ({ items }) => {
		await render(SelectFont, { props: { items, value: null } });
		expect(shown()).toBe("Font");
	});

	it.each([
		{ what: "none", value: null, isEmpty: true },
		{ what: "an empty text", value: "", isEmpty: true },
		{ what: "an empty list", value: [], multiple: true, isEmpty: true },
		{ what: "a font", value: "serif", isEmpty: false },
		{ what: "a list of fonts", value: ["serif"], multiple: true, isEmpty: false },
	])("has the placeholder's look, as its trigger has, for $what: $isEmpty", async (props) => {
		const { value, multiple = false, isEmpty } = props;
		await render(SelectFont, { props: { items: FONTS, value, multiple } });
		for (const id of ["value", "trigger"]) {
			expect(classesOf(id).includes("ui-placeholder")).toBe(isEmpty);
		}
	});

	it("has the placeholder's look also with a label for none", async () => {
		const items = [{ value: null, label: "Default font" }, ...FONTS];
		await render(SelectFont, { props: { items, value: null } });
		expect(classesOf("value")).toContain("ui-placeholder");
		expect(classesOf("trigger")).toContain("ui-placeholder");
	});
});

describe("Select.Value with children of the app's", () => {
	it("shows what they make of the value, over the labels, and follows it", async () => {
		const { rerender } = await render(SelectFont, {
			props: { items: FONTS, value: "sans", hasOwnText: true },
		});
		expect(shown()).toBe("Aa sans");
		await rerender({ value: "mono" });
		expect(shown()).toBe("Aa mono");
	});

	it("gives them none, over the placeholder", async () => {
		await render(SelectFont, { props: { items: FONTS, value: null, hasOwnText: true } });
		expect(shown()).toBe("Aa none");
	});

	it("gives them the list of several values, also an empty one", async () => {
		const { rerender } = await render(SelectFont, {
			props: { items: FONTS, value: ["sans", "mono"], multiple: true, hasOwnText: true },
		});
		expect(shown()).toBe("Aa sans + mono");
		await rerender({ value: undefined });
		await rerender({ value: [] });
		expect(shown()).toBe("Aa nothing yet");
	});
});

describe("Select.Value with several values", () => {
	it.each([
		{ what: "their labels", items: FONTS, value: ["mono", "sans"], text: "Monospace, Sans-serif" },
		{ what: "them as they are", items: undefined, value: ["mono", "sans"], text: "mono, sans" },
		{ what: "one alone", items: FONTS, value: ["serif"], text: "Serif" },
		{ what: "the placeholder for none", items: FONTS, value: [], text: "Font" },
	])("shows $what", async ({ items, value, text }) => {
		await render(SelectFont, { props: { items, value, multiple: true } });
		expect(shown()).toBe(text);
	});

	it("shows each label that is a snippet", async () => {
		await render(SelectFont, {
			props: { hasStyledLabels: true, value: ["mono", "sans"], multiple: true },
		});
		expect(shown()).toBe("Monospace, Sans-serif");
		expect(byId("value").children.map((child) => child.attribute("data-testid"))).toEqual([
			"styled-mono",
			"styled-sans",
		]);
	});

	it("shows nothing for none without a placeholder", async () => {
		await render(SelectFont, {
			props: { items: FONTS, value: [], multiple: true, hasPlaceholder: false },
		});
		expect(shown()).toBe("");
	});
});
