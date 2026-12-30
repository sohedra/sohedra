import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectInlineValues from "./fixtures/select-inline-values.svelte";

const item = (label: string) => ({ value: label.toLowerCase(), label });
const FRUIT = ["Apple", "Banana", "Cherry"].map(item);
const several = { multiple: true };

describe("Select.Root", () => {
	describe("with multiple", () => {
		it("takes a chosen item out when it is pressed again, and leaves the others", async () => {
			const { log, click, chosen, label } = await drawSelect(SelectApp, {
				root: { ...several, defaultValue: ["apple", "banana"] },
			});
			await click("trigger");
			await click("item Apple");
			expect(chosen()).toEqual(["Banana"]);
			expect(label()).toBe("banana");
			expect(log).toEqual(["true:trigger-press", '["banana"]:item-press']);
		});

		it("adds items in the order they are pressed", async () => {
			const { app, click, chosen, listed } = await drawSelect(SelectApp, {
				root: several,
				value: [],
			});
			await click("trigger");
			await click("item Cherry");
			await click("item Apple");
			expect(listed()).not.toBeNull();
			expect(chosen()).toEqual(["Apple", "Cherry"]);
			expect(app.heldValue()).toEqual(["cherry", "apple"]);
		});

		it("marks each value of a `defaultValue` list", async () => {
			const { click, chosen } = await drawSelect(SelectApp, {
				root: { ...several, defaultValue: ["cherry", "apple"] },
			});
			await click("trigger");
			expect(chosen()).toEqual(["Apple", "Cherry"]);
		});

		it("follows a list the app narrows and widens while it is open", async () => {
			const { props, act, click, chosen } = await drawSelect(SelectApp, {
				root: several,
				value: ["apple", "banana"],
			});
			await click("trigger");
			props.value = ["banana"];
			await act();
			expect(chosen()).toEqual(["Banana"]);
			props.value = ["apple", "banana", "cherry"];
			await act();
			expect(chosen()).toEqual(["Apple", "Banana", "Cherry"]);
		});

		it("starts empty with null, and a choice makes a list of one", async () => {
			const { app, click, chosen } = await drawSelect(SelectApp, {
				root: several,
				value: null,
			});
			await click("trigger");
			expect(chosen()).toEqual([]);
			await click("item Banana");
			expect(app.heldValue()).toEqual(["banana"]);
		});

		describe("the highlight", () => {
			it.each(["click", "key"] as const)(
				"starts on the first chosen item in the order shown, by %s",
				async (by) => {
					const { click, focus, press, highlighted, focused } = await drawSelect(SelectApp, {
						root: { ...several, defaultValue: ["cherry", "banana"] },
					});
					if (by === "click") {
						await click("trigger");
					} else {
						await focus("trigger");
						await press("Down");
					}
					expect(highlighted()).toEqual(["Banana"]);
					expect(focused()).toBe("item Banana");
				},
			);

			it("starts on the first chosen item shown across groups", async () => {
				const { click, highlighted } = await drawSelect(SelectApp, {
					root: { ...several, defaultValue: ["plum", "spinach"] },
					groups: [
						{ name: "Vegetables", items: ["Artichoke", "Spinach"].map(item) },
						{ name: "Fruits", items: ["Apple", "Plum"].map(item) },
					],
				});
				await click("trigger");
				expect(highlighted()).toEqual(["Spinach"]);
			});

			it("stays on an item the mouse chooses and takes out again", async () => {
				const { click, highlighted, chosen } = await drawSelect(SelectApp, {
					root: { ...several, defaultValue: ["apple"] },
				});
				await click("trigger");
				await click("item Banana");
				expect(highlighted()).toEqual(["Banana"]);
				expect(chosen()).toEqual(["Apple", "Banana"]);
				await click("item Banana");
				expect(highlighted()).toEqual(["Banana"]);
				expect(chosen()).toEqual(["Apple"]);
			});

			it("stays on an item a key takes out, from which the arrows go on", async () => {
				const { focus, press, highlighted, chosen, focused } = await drawSelect(SelectApp, {
					root: { ...several, defaultValue: ["banana", "cherry"] },
				});
				await focus("trigger");
				await press("Enter");
				await press("Enter");
				expect(chosen()).toEqual(["Cherry"]);
				expect(highlighted()).toEqual(["Banana"]);
				expect(focused()).toBe("item Banana");
				await press("Up");
				expect(highlighted()).toEqual(["Apple"]);
			});

			it("stays on an item a key takes out whose value is a new object every time", async () => {
				const { click, press, highlighted, chosen } = await drawSelect(SelectInlineValues, {
					multiple: true,
					value: [{ id: "b" }, { id: "c" }],
				});
				await click("trigger");
				await press("Enter");
				expect(chosen()).toEqual(["c"]);
				expect(highlighted()).toEqual(["b"]);
			});

			it("starts on the next chosen item once the value of the one it opened on changed", async () => {
				const { props, act, click, press, highlighted } = await drawSelect(SelectApp, {
					root: { ...several, defaultValue: ["apple", "cherry"] },
					inPlace: true,
					items: FRUIT,
				});
				await click("trigger");
				expect(highlighted()).toEqual(["Apple"]);
				await press("Escape");
				props.items = ["Apricot", "Banana", "Cherry"].map(item);
				await act();
				await click("trigger");
				expect(highlighted()).toEqual(["Cherry"]);
			});

			it("starts on the next chosen item once the one it opened on is gone", async () => {
				const { props, act, click, press, highlighted } = await drawSelect(SelectApp, {
					root: { ...several, defaultValue: ["apple", "banana", "cherry"] },
					items: FRUIT,
				});
				await click("trigger");
				await press("Escape");
				props.items = FRUIT.slice(1);
				await act();
				await click("trigger");
				expect(highlighted()).toEqual(["Banana"]);
			});

			it("starts on an earlier item once a new isItemEqualToValue finds the new value there", async () => {
				const rows = [0, 1, 2, 3].map((id) => ({ value: { id }, label: `Row ${id}` }));
				const root = () => ({
					...several,
					isItemEqualToValue: (a: { id: number }, b: { id: number }) => a.id === b.id,
					itemToStringLabel: ({ id }: { id: number }) => `Row ${id}`,
				});
				const { props, act, click, press, highlighted } = await drawSelect(SelectApp, {
					root: root(),
					value: [{ id: 2 }, { id: 3 }],
					items: rows,
				});
				await click("trigger");
				expect(highlighted()).toEqual(["Row 2"]);
				await press("Escape");
				props.root = root();
				props.value = [{ id: 0 }, { id: 1 }];
				await act();
				await click("trigger");
				expect(highlighted()).toEqual(["Row 0"]);
			});
		});
	});
});
