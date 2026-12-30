import { describe, expect, it } from "vitest";

import type { ComboboxRootChangeEventDetails } from "../../../src/index.js";
import { drawCombobox } from "../../kit/kit-combobox.js";

const SIZES = [
	{ value: "s", label: "Small" },
	{ value: "m", label: "Medium" },
	{ value: "l", label: "Large" },
];
interface Person {
	id: number;
	name: string;
}
const PEOPLE: Person[] = [
	{ id: 1, name: "Ada" },
	{ id: 2, name: "Bo" },
];
const nameOf = (item: unknown) => (item as Person).name;
const cancel = (_: unknown, details: ComboboxRootChangeEventDetails) => details.cancel();

describe("Combobox.Root", () => {
	it("shows the item of its `defaultValue`, marks it, and opens on it", async () => {
		const { click, text, chosen, highlighted, names } = await drawCombobox({
			root: { defaultValue: "Banana" },
		});
		expect(text()).toBe("Banana");
		await click("input");
		expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
		expect(chosen()).toEqual(["Banana"]);
		expect(highlighted()).toEqual(["Banana"]);
	});

	it("opens on its chosen item of items the app renders one by one", async () => {
		const { click, press, highlighted, text } = await drawCombobox({
			rendered: ["Apple", "Banana", "Cherry"],
		});
		await click("input");
		await click("item Cherry");
		expect(text()).toBe("Cherry");
		await click("trigger", 0);
		expect(highlighted()).toEqual(["Cherry"]);
		await press("Escape");
		await press("Down");
		expect(highlighted()).toEqual(["Cherry"]);
	});

	it("follows the value the app sets, open or closed, without telling it", async () => {
		const { log, props, act, text, focus, press, chosen, highlighted } = await drawCombobox({
			value: "Apple",
		});
		props.value = "Banana";
		await act();
		expect(text()).toBe("Banana");
		await focus("input");
		await press("Down");
		log.length = 0;
		props.value = "Cherry";
		await act();
		expect(text()).toBe("Cherry");
		expect(chosen()).toEqual(["Cherry"]);
		await press("Escape");
		await press("Down");
		expect(highlighted()).toEqual(["Cherry"]);
		props.value = null;
		await act();
		expect(text()).toBe("");
		expect(chosen()).toEqual([]);
		expect(log).toEqual(["false:escape-key", "true:list-navigation"]);
	});

	it("keeps the app's value when the app drops the user's choice", async () => {
		const { click, text, names, chosen } = await drawCombobox({
			value: "Apple",
			keepsValue: true,
		});
		await click("input");
		await click("item Banana");
		expect(names()).toBeNull();
		expect(text()).toBe("Apple");
		await click("input");
		expect(chosen()).toEqual(["Apple"]);
	});

	it("stays open with the text typed when the app cancels a choice", async () => {
		const { app, focus, type, press, names, text } = await drawCombobox({
			value: "Apple",
			root: { onValueChange: cancel },
		});
		await focus("input");
		for (let i = 0; i < 4; i++) {
			await press("Back");
		}
		await type("p");
		await press("Down");
		await press("Enter");
		expect(names()).toEqual(["Apple"]);
		expect(text()).toBe("Ap");
		expect(app.held().value).toBe("Apple");
	});

	it("is chosen again without a change, and closes", async () => {
		const { app, click, names, text } = await drawCombobox({ value: "Banana" });
		await click("input");
		await click("item Banana");
		expect(names()).toBeNull();
		expect(text()).toBe("Banana");
		expect(app.held().value).toBe("Banana");
	});

	describe("with items that are objects", () => {
		it("shows an item's `label`, filters by it, and gives the app the item", async () => {
			const { app, focus, type, press, names, text } = await drawCombobox({ items: SIZES });
			await focus("input");
			await type("med");
			expect(names()).toEqual(["Medium"]);
			await press("Down");
			await press("Enter");
			expect(text()).toBe("Medium");
			expect(app.held().value).toBe(SIZES[1]);
		});

		it("names them by itemToStringLabel, also once that changes", async () => {
			const { props, act, focus, type, names, text } = await drawCombobox({
				items: PEOPLE,
				label: nameOf,
				value: PEOPLE[1],
				root: { itemToStringLabel: ({ name }: Person) => name },
			});
			expect(text()).toBe("Bo");
			props.root = { itemToStringLabel: ({ name }: Person) => name.toUpperCase() };
			await act();
			expect(text()).toBe("BO");
			await focus("input");
			await type("x");
			expect(names()).toEqual([]);
		});

		it("finds the chosen one by isItemEqualToValue, given the item first", async () => {
			const asked: [unknown, unknown][] = [];
			const { click, chosen, highlighted, text } = await drawCombobox({
				items: PEOPLE,
				label: nameOf,
				value: { id: 2, name: "Bob" },
				root: {
					itemToStringLabel: ({ name }: Person) => name,
					isItemEqualToValue: (item: Person, value: Person) => {
						asked.push([item, value]);
						return item.id === value.id;
					},
				},
			});
			expect(text()).toBe("Bob");
			await click("input");
			expect(chosen()).toEqual(["Bo"]);
			expect(highlighted()).toEqual(["Bo"]);
			expect(asked.every(([, value]) => (value as Person).name === "Bob")).toBe(true);
		});
	});

	describe("its text", () => {
		it("goes back to the value's once it closes on another one", async () => {
			const { click, type, text } = await drawCombobox({ value: "Banana" });
			await click("input");
			await type("x");
			expect(text()).toContain("x");
			await click("after");
			expect(text()).toBe("Banana");
		});

		it("is emptied once it closes without a value", async () => {
			const { log, focus, type, press, text } = await drawCombobox({
				root: { onInputValueChange: (next, { reason }) => void log.push(`"${next}":${reason}`) },
			});
			await focus("input");
			await type("q");
			await press("Tab");
			expect(text()).toBe("");
			expect(log).toEqual([
				'"q":input-change',
				"true:input-change",
				"false:focus-out",
				'"":input-clear',
			]);
		});

		it("takes the value along when the user empties it", async () => {
			const { log, focus, press, text } = await drawCombobox({
				value: "Fig",
				items: ["Fig", "Kiwi"],
			});
			await focus("input");
			for (let i = 0; i < 3; i++) {
				await press("Back");
			}
			expect(text()).toBe("");
			expect(log).toEqual(["true:input-change", "null:input-clear"]);
		});

		it("starts as `defaultInputValue` says, over the value's", async () => {
			const { text } = await drawCombobox({ value: "Apple", root: { defaultInputValue: "Ba" } });
			expect(text()).toBe("Ba");
		});

		it("is the app's: it can set it, and drop or cancel what is typed", async () => {
			for (const props of [{ keepsText: true }, { root: { onInputValueChange: cancel } }]) {
				const {
					props: live,
					act,
					focus,
					type,
					press,
					text,
				} = await drawCombobox({
					inputValue: "Ba",
					...props,
				});
				await focus("input");
				await type("n");
				await press("Back");
				expect(text()).toBe("Ba");
				live.inputValue = "Ch";
				await act();
				expect(text()).toBe("Ch");
			}
		});

		it("keeps the caret where the user types in the middle of an app's text", async () => {
			const { app, focus, type, press, text } = await drawCombobox({ inputValue: "Bnana" });
			await focus("input");
			await press("Home");
			await press("Right");
			await type("a");
			await type("x");
			expect(text()).toBe("Baxnana");
			expect(app.held().text).toBe("Baxnana");
		});

		it("follows a label that comes with its items later", async () => {
			const { props, act, text } = await drawCombobox({
				items: [],
				value: "m",
				root: { itemToStringLabel: (value: string) => value },
			});
			expect(text()).toBe("m");
			props.root = { itemToStringLabel: (value: string) => (value === "m" ? "Medium" : value) };
			await act();
			expect(text()).toBe("Medium");
		});
	});
});
