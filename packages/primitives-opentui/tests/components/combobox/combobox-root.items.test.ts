import { describe, expect, it } from "vitest";

import { Combobox } from "../../../src/index.js";
import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const FOOD = [
	{ name: "Fruit", items: ["Apple", "Banana", "Cherry"] },
	{ name: "Roots", items: ["Beet", "Carrot"] },
	{ name: "Nuts", items: ["Almond"] },
];
interface Country {
	code: string;
	name: string;
}
const COUNTRIES: Country[] = [
	{ code: "at", name: "Austria" },
	{ code: "de", name: "Germany" },
	{ code: "tr", name: "Türkiye" },
];
const collection = (data: Country[] | undefined) =>
	Combobox.createItems(data, { getValue: ({ code }) => code, getLabel: ({ name }) => name });
const byCode = {
	label: (item: unknown) => (item as Country).name,
	valueFor: (item: unknown) => (item as Country).code,
} satisfies AppProps;

/** The combobox, its list opened by a key. */
async function drawOpen(props: AppProps = {}) {
	const combobox = await drawCombobox(props);
	await combobox.focus("input");
	await combobox.press("Down");
	combobox.log.length = 0;
	return combobox;
}

describe("Combobox.Root", () => {
	describe("with groups of items", () => {
		it("lists them under their labels, and the arrows go from group to group", async () => {
			const { names, press, highlighted, log } = await drawOpen({ items: FOOD });
			expect(names()).toEqual([
				"Fruit:",
				"Apple",
				"Banana",
				"Cherry",
				"Roots:",
				"Beet",
				"Carrot",
				"Nuts:",
				"Almond",
			]);
			for (let i = 0; i < 3; i++) {
				await press("Down");
			}
			expect(highlighted()).toEqual(["Beet"]);
			await press("Enter");
			expect(log[0]).toBe('"Beet":item-press');
		});

		it("leaves out a group without a match, its label too", async () => {
			const { names, type } = await drawOpen({ items: FOOD });
			await type("c");
			expect(names()).toEqual(["Fruit:", "Cherry", "Roots:", "Carrot"]);
			await type("h");
			expect(names()).toEqual(["Fruit:", "Cherry"]);
		});

		it("shows at most `limit` items over all of them", async () => {
			const { names, type, props, act } = await drawOpen({ items: FOOD, root: { limit: 4 } });
			expect(names()).toEqual(["Fruit:", "Apple", "Banana", "Cherry", "Roots:", "Beet"]);
			await type("a");
			expect(names()).toEqual(["Fruit:", "Apple", "Banana", "Roots:", "Carrot", "Nuts:", "Almond"]);
			props.root = { limit: 1 };
			await act();
			expect(names()).toEqual(["Fruit:", "Apple"]);
		});
	});

	it.each([
		{ limit: 0, found: [] },
		{ limit: 2, found: ["Apple", "Banana"] },
		{ limit: -1, found: ["Apple", "Banana", "Cherry"] },
	])(
		"shows at most $limit items with `limit`, and all of them with -1",
		async ({ limit, found }) => {
			const { names } = await drawOpen({ root: { limit } });
			expect(names()).toEqual(found);
		},
	);

	describe("with a collection of createItems()", () => {
		it("lists its items, filters by their labels and gives the app their values", async () => {
			const { app, names, type, press, text, chosen, act } = await drawOpen({
				items: collection(COUNTRIES),
				...byCode,
			});
			expect(names()).toEqual(["Austria", "Germany", "Türkiye"]);
			await type("tur");
			expect(names()).toEqual(["Türkiye"]);
			await press("Down");
			await press("Enter");
			await act();
			expect(app.held().value).toBe("tr");
			expect(text()).toBe("Türkiye");
			await press("Down");
			expect(chosen()).toEqual(["Türkiye"]);
		});

		it("shows the label of a value from the start, and once its data has loaded", async () => {
			const { props, act, text, names } = await drawOpen({
				items: collection(undefined),
				value: "de",
				...byCode,
			});
			expect(text()).toBe("de");
			expect(names()).toEqual([]);
			props.items = collection(COUNTRIES);
			await act();
			expect(text()).toBe("Germany");
			expect(names()).toEqual(["Austria", "Germany", "Türkiye"]);
		});

		it("can be of groups", async () => {
			const groups = [
				{ name: "EU", items: COUNTRIES.slice(0, 2) },
				{ name: "Other", items: COUNTRIES.slice(2) },
			];
			const { app, names, type, press } = await drawOpen({
				items: Combobox.createItems(groups, {
					getValue: ({ code }) => code,
					getLabel: ({ name }) => name,
				}),
				...byCode,
			});
			await type("ger");
			expect(names()).toEqual(["EU:", "Germany"]);
			await press("Down");
			await press("Enter");
			expect(app.held().value).toBe("de");
		});
	});

	describe("whose items change while it is open", () => {
		it("lists the new ones, and the highlight stays with its item", async () => {
			const { props, act, press, names, highlighted, log } = await drawOpen();
			await press("Down");
			expect(highlighted()).toEqual(["Banana"]);
			props.items = ["Avocado", "Apple", "Banana", "Date"];
			await act();
			expect(names()).toEqual(["Avocado", "Apple", "Banana", "Date"]);
			expect(highlighted()).toEqual(["Banana"]);
			await press("Enter");
			expect(log[0]).toBe('"Banana":item-press');
		});

		it("drops the highlight once it is past the end, and the arrows start over", async () => {
			const { props, act, press, highlighted } = await drawOpen();
			await press("Up");
			await press("Up");
			expect(highlighted()).toEqual(["Cherry"]);
			props.items = ["Fig"];
			await act();
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(highlighted()).toEqual(["Fig"]);
		});

		it("follows items the app renders one by one, in the order they are shown", async () => {
			const { props, act, press, highlighted, log } = await drawOpen({
				rendered: ["Apple", "Banana", "Cherry"],
			});
			props.rendered = ["Cherry", "Banana", "Apple", "Date"];
			await act();
			await press("Escape");
			await press("Down");
			expect(highlighted()).toEqual(["Cherry"]);
			await press("Down");
			await press("Enter");
			expect(log.at(-2)).toBe('"Banana":item-press');
		});

		it("keeps a value that is no longer listed, and its text", async () => {
			const { props, act, app, press, text, chosen } = await drawOpen({ value: "Banana" });
			props.items = ["Apple"];
			await act();
			expect(app.held().value).toBe("Banana");
			await press("Escape");
			expect(text()).toBe("Banana");
			await press("Down");
			expect(chosen()).toEqual([]);
		});
	});

	it("chooses from the few items the app renders of many, with `virtualized`", async () => {
		const lines = Array.from({ length: 100 }, (_, index) => `Line ${index}`);
		const around = (index: number) => lines.slice(Math.max(index - 1, 0), index + 2);
		const combobox = await drawCombobox({
			rendered: around(0),
			root: {
				items: lines,
				virtualized: true,
				onItemHighlighted: (_, { index }) =>
					index >= 0 && (combobox.props.rendered = around(index)),
			},
		});
		const { focus, press, click, names, highlighted, app } = combobox;
		await focus("input");
		for (let i = 0; i < 6; i++) {
			await press("Down");
		}
		expect(names()).toEqual(["Line 4", "Line 5", "Line 6"]);
		expect(highlighted()).toEqual(["Line 5"]);
		await press("Enter");
		expect(app.held().value).toBe("Line 5");
		await click("trigger", 0);
		await click("item Line 6");
		expect(app.held().value).toBe("Line 6");
	});
});
