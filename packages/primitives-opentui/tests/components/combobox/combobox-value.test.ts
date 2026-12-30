import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const FONTS = [
	{ value: "sans", label: "Sans-serif" },
	{ value: "serif", label: "Serif" },
];

/** What the trigger shows for `value`. */
async function shownFor(value: unknown, props: AppProps = {}) {
	const { linesOf } = await drawCombobox({ inside: true, value, ...props });
	return linesOf("value")?.join(" ") ?? "";
}

describe("Combobox.Value", () => {
	it.each([
		{ name: "a text", value: "Fig", shown: "Fig" },
		{ name: "a number", value: 3, shown: "3" },
		{ name: "false", value: false, shown: "false" },
		{ name: "an object with a label", value: FONTS[0], shown: "Sans-serif" },
		{ name: "an object without one", value: { value: "x" }, shown: "x" },
	])("shows $name", async ({ value, shown }) => {
		expect(await shownFor(value)).toBe(shown);
	});

	it("shows the label that the items have for the value, also in groups, and follows it", async () => {
		const { linesOf, props, act } = await drawCombobox({
			inside: true,
			value: "serif",
			items: FONTS,
		});
		expect(linesOf("value")).toEqual(["Serif"]);
		props.items = [{ name: "All", items: [{ value: "serif", label: "With feet" }] }];
		await act();
		expect(linesOf("value")).toEqual(["With feet"]);
	});

	it("shows what itemToStringLabel makes of the value", async () => {
		const root = { itemToStringLabel: ({ id }: { id: number }) => `No ${id}` };
		expect(await shownFor({ id: 7 }, { root })).toBe("No 7");
	});

	it("shows several values with commas between them", async () => {
		const root = { multiple: true };
		expect(await shownFor(["sans", "serif"], { root, items: FONTS })).toBe("Sans-serif, Serif");
	});

	describe("its placeholder", () => {
		it.each([
			{ name: "no value", value: undefined, root: {} },
			{ name: "null", value: null, root: {} },
			{ name: "an empty list", value: [], root: { multiple: true } },
		])("shows for $name", async ({ value, root }) => {
			expect(await shownFor(value, { root })).toBe("Pick one");
		});

		it("gives way to the label the items have for null", async () => {
			const items = [{ value: null, label: "Any font" }, ...FONTS];
			expect(await shownFor(null, { items })).toBe("Any font");
		});
	});

	it("gives its children the values, also an empty list", async () => {
		const { find, props, act } = await drawCombobox({
			chips: true,
			value: ["Apple"],
			root: { multiple: true },
		});
		expect(find("chip Apple")).toBeDefined();
		props.value = [];
		await act();
		expect(find("chip Apple")).toBeUndefined();
	});
});
