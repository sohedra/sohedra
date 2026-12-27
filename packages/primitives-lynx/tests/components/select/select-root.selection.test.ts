import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	drawDesktop,
	drawOwned,
	drawPhone,
	goBack,
	highlighted,
	isShown,
	selected,
	tap,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

interface Person {
	readonly id: number;
	readonly name: string;
}
const PEOPLE: readonly Person[] = [
	{ id: 1, name: "Ada" },
	{ id: 2, name: "Grace" },
	{ id: 3, name: "Linus" },
];
const peopleOptions = () => PEOPLE.map((person) => ({ value: { ...person }, label: person.name }));
const byPerson = {
	itemToStringLabel: (person: unknown) => (person as Person).name,
	isItemEqualToValue: (item: unknown, chosen: unknown) =>
		(item as Person).id === (chosen as Person).id,
};
const letters = (...names: string[]) => names.map((name) => ({ value: name, label: name }));

describe("Select's value", () => {
	it("is that of the item tapped, which closes the popup", async () => {
		const { log } = await drawPhone();
		expect(byId("value").text).toBe("Choose");
		await tap("trigger");
		await tap("Green");
		expect(log).toEqual([
			"open trigger-press",
			"opened",
			'"green" item-press',
			"close item-press",
			"closed",
		]);
		expect(byId("value").text).toBe("Green");
		expect(isShown("popup")).toBe(false);
	});

	it("marks its item, and no other, in a popup that opens", async () => {
		await drawPhone({ defaultValue: "blue" });
		await tap("trigger");
		expect(selected()).toEqual(["Blue"]);
	});

	it("moves its mark when the app changes it while the popup is open", async () => {
		const { rerender } = await drawPhone({ value: "blue", defaultOpen: true });
		await rerender({ value: "red" });
		expect(selected()).toEqual(["Red"]);
		expect(byId("value").text).toBe("Red");
	});

	it("shows in the trigger when the app sets it before the first opening", async () => {
		const { rerender } = await drawPhone({ value: null });
		await rerender({ value: "black" });
		expect(byId("value").text).toBe("Black");
		await tap("trigger");
		expect(selected()).toEqual(["Black"]);
	});

	it("stays the app's when that doesn't take a choice over", async () => {
		const { log } = await drawOwned({ applies: "never", value: "Small", startsOpen: true });
		await tap("Large");
		expect(log).toContain("value Large");
		expect(byId("value").text).toBe("Small");
		expect(selected()).toEqual(["Small"]);
	});

	it("stays when the app refuses the change, and the popup closes", async () => {
		const { log } = await drawPhone({
			defaultValue: "green",
			onValueChange: (_value, details) => details.cancel(),
		});
		await tap("trigger");
		await tap("Red");
		expect(byId("value").text).toBe("Green");
		expect(isShown("popup")).toBe(false);
		expect(log).toContain("close item-press");
	});

	it.each([
		{ name: "one that no item has", value: "pink" },
		{ name: "none", value: null },
	])("marks no item once the app sets $name", async ({ value }) => {
		const { rerender } = await drawPhone({ value: "green", defaultOpen: true });
		await rerender({ value });
		expect(selected()).toEqual([]);
	});

	it.each([
		{ when: "closed at first", defaultOpen: false },
		{ when: "open from the start", defaultOpen: true },
	])("finds the item of an object with isItemEqualToValue, $when", async ({ defaultOpen }) => {
		await drawPhone({
			...byPerson,
			options: peopleOptions(),
			defaultValue: { ...PEOPLE[1] },
			defaultOpen,
		});
		if (!defaultOpen) {
			await tap("trigger");
		}
		expect(selected()).toEqual(["Grace"]);
		expect(byId("value").text).toBe("Grace");
	});

	it("compares an item with the chosen value, in that order", async () => {
		const compared: string[] = [];
		await drawPhone({
			...byPerson,
			options: peopleOptions().map(({ value, label }) => ({
				value: { ...value, from: "item" },
				label,
			})),
			defaultValue: { ...PEOPLE[1], from: "value" },
			defaultOpen: true,
			isItemEqualToValue: (item: unknown, chosen: unknown) => {
				const [a, b] = [item, chosen] as (Person & { from: string })[];
				compared.push(`${a!.from} with ${b!.from}`);
				return a!.id === b!.id;
			},
		});
		expect(new Set(compared)).toEqual(new Set(["item with value"]));
	});

	it("opens on its item when every item's value is a new object", async () => {
		await drawPhone({ ...byPerson, options: peopleOptions(), value: { ...PEOPLE[2] } });
		await tap("trigger");
		expect(highlighted()).toEqual(["Linus"]);
	});

	it("can be null by a choice of the item for none", async () => {
		const { log } = await drawPhone({
			options: [{ value: null, label: "No color" }, ...letters("Red")],
			defaultValue: "Red",
		});
		await tap("trigger");
		await tap("No color");
		expect(log).toContain("null item-press");
		expect(byId("value").text).toBe("No color");
	});
});

describe("Select with several values", () => {
	it("adds each item tapped and takes it out with a second tap, while the popup stays open", async () => {
		const { log } = await drawPhone({ multiple: true, defaultOpen: true });
		await tap("Red");
		await tap("Black");
		await tap("Red");
		expect(log.slice(1)).toEqual([
			'["red"] item-press',
			'["red","black"] item-press',
			'["black"] item-press',
		]);
		expect(isShown("popup")).toBe(true);
	});

	it("marks each value it starts with", async () => {
		await drawPhone({ multiple: true, defaultValue: ["black", "red"] });
		await tap("trigger");
		expect(selected()).toEqual(["Red", "Black"]);
	});

	it.each([
		{ how: "narrows", value: ["green"], marks: ["Green"] },
		{ how: "widens", value: ["red", "green", "blue"], marks: ["Red", "Green", "Blue"] },
	])("follows a list the app $how while the popup is open", async ({ value, marks }) => {
		const { rerender } = await drawPhone({
			multiple: true,
			value: ["red", "green"],
			defaultOpen: true,
		});
		await rerender({ value });
		expect(selected()).toEqual(marks);
	});

	it("starts empty with null, and gives a list with the first choice", async () => {
		const { log } = await drawPhone({ multiple: true, value: null, defaultOpen: true });
		expect(byId("value").text).toBe("Choose");
		await tap("Green");
		expect(log).toContain('["green"] item-press');
	});

	it("never compares an item with the whole list", async () => {
		const isItemEqualToValue = vi.fn((a: unknown, b: unknown) => a === b);
		await drawPhone({ multiple: true, value: ["red"], isItemEqualToValue, defaultOpen: true });
		await tap("Green");
		expect(isItemEqualToValue).toHaveBeenCalled();
		expect(isItemEqualToValue).not.toHaveBeenCalledWith(expect.anything(), expect.any(Array));
	});

	it("opens on the first selected item in the order shown, not the order chosen", async () => {
		await drawPhone({ multiple: true, defaultValue: ["black", "green"] });
		await tap("trigger");
		expect(highlighted()).toEqual(["Green"]);
	});

	it("opens on it across groups, with a key too", async () => {
		const groups = [
			{ name: "Warm", options: letters("Red", "Orange") },
			{ name: "Cold", options: letters("Blue", "Green") },
		];
		const { desktop } = await drawDesktop({
			groups,
			multiple: true,
			defaultValue: ["Green", "Orange"],
		});
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Orange"]);
		expect(desktop.focused).toBe("Orange");
	});

	it("scrolls to the first selected item as it opens", async () => {
		await drawPhone({
			options: letters(...Array.from({ length: 40 }, (_, index) => `Color ${index}`)),
			multiple: true,
			defaultValue: ["Color 30", "Color 20"],
		});
		const scrolledTo = new Set<unknown>();
		hostApp.answer("scrollIntoView", (_, element) => {
			scrolledTo.add(element.attribute("data-testid"));
		});
		await tap("trigger");
		await later();
		expect([...scrolledTo]).toEqual(["Color 20"]);
	});

	it("keeps the highlight on an item that a tap chooses and unchooses", async () => {
		await drawPhone({ multiple: true, defaultValue: ["red"] });
		await tap("trigger");
		await tap("Red");
		expect(selected()).toEqual([]);
		expect(highlighted()).toEqual(["Red"]);
		await tap("Red");
		expect(selected()).toEqual(["Red"]);
		expect(highlighted()).toEqual(["Red"]);
	});

	it("keeps it on an item that a key unchooses, also with new objects for values", async () => {
		const { desktop } = await drawDesktop({
			...byPerson,
			options: peopleOptions(),
			multiple: true,
			defaultValue: [{ ...PEOPLE[1] }, { ...PEOPLE[2] }],
		});
		await desktop.press("Enter");
		await desktop.press("Enter");
		expect(selected()).toEqual(["Linus"]);
		expect(highlighted()).toEqual(["Grace"]);
		expect(desktop.focused).toBe("Grace");
	});

	it.each([
		{ what: "takes another value", options: letters("Pink", "Green", "Blue") },
		{ what: "is gone", options: letters("Green", "Blue") },
	])("opens on the next selected item once the first $what", async ({ options }) => {
		const { rerender } = await drawPhone({
			options: letters("Red", "Green", "Blue"),
			isKeyedByPlace: true,
			multiple: true,
			defaultValue: ["Red", "Blue"],
		});
		await tap("trigger");
		expect(highlighted()).toEqual(["Red"]);
		await goBack();
		await rerender({ options });
		await tap("trigger");
		expect(highlighted()).toEqual(["Blue"]);
	});

	it("opens on an earlier item once the app's comparison finds one", async () => {
		const { desktop, rerender } = await drawDesktop({
			...byPerson,
			options: peopleOptions(),
			multiple: true,
			value: [{ ...PEOPLE[2] }],
		});
		await desktop.press("Enter");
		expect(highlighted()).toEqual(["Linus"]);
		await desktop.press("Escape");
		await later();
		await rerender({ isItemEqualToValue: (item: unknown) => (item as Person).id < 3 });
		await desktop.press("Enter");
		expect(highlighted()).toEqual(["Ada"]);
	});

	it("highlights the item just taken when a second tap opens it", async () => {
		await drawPhone();
		await tap("trigger");
		await tap("Blue");
		await tap("trigger");
		expect(highlighted()).toEqual(["Blue"]);
	});
});
