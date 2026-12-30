import { describe, expect, it, vi } from "vitest";

import {
	byId,
	chips,
	type ComboboxPageProps,
	confirm,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	items,
	selected,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";

holdTimers();

describe("Combobox of one value", () => {
	it("marks its value's item, and takes another in its place", async () => {
		await drawPhone({ defaultValue: "Berlin" });
		await tap("input");
		expect([selected(), highlighted()]).toEqual([["Berlin"], ["Berlin"]]);
		await tap("Athens");
		await later();
		expect(typed()).toBe("Athens");
		await tap("input");
		expect(selected()).toEqual(["Athens"]);
	});

	it("tells of a value that was taken again only as it closes", async () => {
		const { log } = await drawPhone({ defaultValue: "Berlin", defaultOpen: true });
		await tap("Berlin");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["Berlin", false]);
		expect(log.at(-1)).toBe("closed");
	});

	it("keeps its value when the user types and leaves, whose name comes back", async () => {
		await drawPhone({ defaultValue: "Berlin" });
		await type("Berlinx");
		expect(items()).toEqual([]);
		await tap("save");
		await later();
		expect(typed()).toBe("Berlin");
		await tap("input");
		expect([items(), selected()]).toEqual([CITIES, ["Berlin"]]);
	});

	it("forgets a text without a value as it closes", async () => {
		await drawPhone();
		await type("bo");
		await tap("save");
		await later();
		expect(typed()).toBe("");
	});

	it("starts with the text the app gives instead of its value's name", async () => {
		await drawPhone({ defaultValue: "Berlin", defaultInputValue: "Ber" });
		expect(typed()).toBe("Ber");
	});

	it("goes with its text once that is emptied", async () => {
		const { log } = await drawPhone({ defaultValue: "Berlin" });
		await type("");
		expect(log).toContain("null input-clear");
	});

	it("shows what the app says when it refuses a value, with the list closed", async () => {
		await drawPhone({
			defaultValue: "Berlin",
			onValueChange: (_value, details) => details.cancel(),
		});
		await tap("input");
		await tap("Athens");
		await later();
		expect([isShown("popup"), typed(), selected()]).toEqual([true, "Berlin", ["Berlin"]]);
	});
});

describe("Combobox of one value, with the input in the popup", () => {
	it("shows the value on its trigger, and starts each search empty", async () => {
		await drawPhone({ isInside: true });
		expect(byId("value").text).toBe("Pick one");
		await tap("trigger");
		await type("bo");
		await tap("Bologna");
		await later();
		expect(byId("value").text).toBe("Bologna");
		await tap("trigger");
		expect([typed(), items(), selected()]).toEqual(["", CITIES, ["Bologna"]]);
	});

	it("keeps the value as the search is emptied, whose item is highlighted again", async () => {
		const { log, desktop } = await drawDesktop({ isInside: true, defaultValue: "Berlin" });
		await desktop.press("Enter");
		await later();
		await type("ath");
		expect(highlighted()).toEqual([]);
		await type("");
		await later();
		expect([byId("value").text, log.some((entry) => entry.startsWith("null"))]).toEqual([
			"Berlin",
			false,
		]);
		expect(highlighted()).toEqual(["Berlin"]);
	});
});

describe("Combobox of several values", () => {
	const several: ComboboxPageProps = { multiple: true, defaultOpen: true };

	it("takes one after the other and stays open, and gives one back", async () => {
		const { log } = await drawPhone(several);
		await tap("Ankara");
		await tap("Berlin");
		await tap("Ankara");
		expect([selected(), isShown("popup")]).toEqual([["Berlin"], true]);
		expect(log).toEqual([
			"opened",
			'["Ankara"] item-press',
			'["Ankara","Berlin"] item-press',
			'["Berlin"] item-press',
		]);
	});

	it("closes for one that was searched for beside the popup, and forgets the search", async () => {
		const { log } = await drawPhone({ multiple: true });
		await type("bo");
		await tap("Bologna");
		await later();
		expect([isShown("popup"), typed(), chips()]).toEqual([false, "", ["Bologna"]]);
		expect(log).toContain("close item-press");
	});

	it("stays open for one that was searched for in the popup, on the item it took", async () => {
		await drawPhone({ multiple: true, isInside: true });
		await tap("trigger");
		await type("bo");
		await tap("Bologna");
		await later();
		expect([isShown("popup"), typed(), items()]).toEqual([true, "", CITIES]);
		expect([selected(), highlighted()]).toEqual([["Bologna"], ["Bologna"]]);
	});

	it("forgets a search without a choice as it closes", async () => {
		await drawPhone({ multiple: true, defaultValue: ["Berlin"] });
		await type("a");
		await tap("save");
		await later();
		expect([typed(), chips()]).toEqual(["", ["Berlin"]]);
	});

	it("starts on its first value's item", async () => {
		const { desktop } = await drawDesktop({
			multiple: true,
			isInside: true,
			defaultValue: ["Bologna", "Athens"],
		});
		await desktop.press("ArrowDown");
		await later();
		expect(highlighted()).toEqual(["Athens"]);
	});

	it("counts no value from the app as an empty list", async () => {
		const { log } = await drawPhone({ ...several, defaultValue: null });
		await tap("Berlin");
		expect(log.at(-1)).toBe('["Berlin"] item-press');
	});

	it("keeps the search when the app refuses the choice", async () => {
		await drawPhone({
			multiple: true,
			isInside: true,
			defaultOpen: true,
			onValueChange: (_value, details) => details.cancel(),
		});
		await type("bo");
		await tap("Bologna");
		expect([typed(), items(), selected()]).toEqual(["bo", ["Bologna"], []]);
	});
});

interface Person {
	readonly id: number;
	readonly name: string;
}
const PEOPLE: readonly Person[] = [
	{ id: 1, name: "Ada" },
	{ id: 2, name: "Grace" },
	{ id: 3, name: "Alan" },
];
const people = {
	items: PEOPLE,
	toName: (person: Person) => person.name,
	itemToStringLabel: (person: unknown) => (person as Person).name,
} as unknown as ComboboxPageProps;

describe("Combobox of objects", () => {
	it("shows, finds and searches them by the name the app gives", async () => {
		await drawPhone({ ...people, defaultValue: PEOPLE[1] });
		expect(typed()).toBe("Grace");
		await tap("input");
		expect(selected()).toEqual(["Grace"]);
		await type("a");
		expect(items()).toEqual(["Ada", "Grace", "Alan"]);
		await type("al");
		await tap("Alan");
		await later();
		expect(typed()).toBe("Alan");
	});

	it("shows an object that has a label by that", async () => {
		const sizes = [
			{ value: "s", label: "Small" },
			{ value: "l", label: "Large" },
		];
		await drawPhone({
			items: sizes,
			toName: ((size: { label: string }) => size.label) as never,
			defaultValue: sizes[0],
		});
		expect(typed()).toBe("Small");
		await type("la");
		await tap("Large");
		await later();
		expect(typed()).toBe("Large");
	});

	it("knows another copy of its value with `isItemEqualToValue`", async () => {
		const isItemEqualToValue = (item: unknown, value: unknown) =>
			(item as Person).id === (value as Person).id;
		const { log } = await drawPhone({
			...people,
			multiple: true,
			hasChips: false,
			isItemEqualToValue,
			defaultValue: [{ id: 2, name: "Grace" }],
			defaultOpen: true,
		});
		expect(selected()).toEqual(["Grace"]);
		await tap("Grace");
		expect([selected(), log.at(-1)]).toEqual([[], "[] item-press"]);
	});

	it("doesn't know that copy without it", async () => {
		await drawPhone({ ...people, defaultValue: { id: 2, name: "Grace" }, defaultOpen: true });
		expect([typed(), selected()]).toEqual(["Grace", []]);
	});
});

describe("Combobox with its value from the app", () => {
	it("follows it, in its text and its items, and tells nothing of it", async () => {
		const onInputValueChange = vi.fn();
		const { log, rerender } = await drawPhone({ value: "Berlin", onInputValueChange });
		await rerender({ value: "Athens" });
		expect(typed()).toBe("Athens");
		await tap("input");
		expect(selected()).toEqual(["Athens"]);
		await tap("save");
		await later();
		await rerender({ value: null });
		expect([typed(), log.some((entry) => entry.includes("Athens"))]).toEqual(["", false]);
	});

	it("shows a value that isn't among its items", async () => {
		await drawPhone({ defaultValue: "Oslo" });
		expect(typed()).toBe("Oslo");
		await tap("input");
		expect([items(), selected()]).toEqual([CITIES, []]);
	});

	it("lists all items for a value whose name the user hasn't touched, then finds by it", async () => {
		await drawPhone({ defaultValue: "Berlin", autoHighlight: true });
		await tap("input");
		expect(items()).toEqual(CITIES);
		await type("Berli");
		expect(items()).toEqual(["Berlin"]);
		await confirm();
		await later();
		expect(typed()).toBe("Berlin");
	});
});
