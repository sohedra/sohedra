import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, drawDesktop, highlighted, isShown, selected } from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const names = (...labels: string[]) => labels.map((label) => ({ value: label, label }));
const FRUIT = names("Apple", "Banana", "Avocado");
const shown = () => byId("value").text;

describe("Typing on a closed select", () => {
	it("takes the first match without opening", async () => {
		const { log, desktop } = await drawDesktop({ options: FRUIT });
		await desktop.type("b");
		expect(shown()).toBe("Banana");
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(['"Banana" none']);
	});

	it("takes a match right after the popup has closed too", async () => {
		const { desktop } = await drawDesktop({ options: FRUIT });
		await desktop.press("Enter");
		await desktop.press("Escape");
		await later();
		await desktop.type("b");
		expect(shown()).toBe("Banana");
	});

	it("searches right after a Space took an item", async () => {
		const { desktop } = await drawDesktop({ options: FRUIT });
		await desktop.press("ArrowDown");
		await later();
		await desktop.press(" ");
		await later(100);
		expect([shown(), desktop.focused]).toEqual(["Apple", "trigger"]);
		await desktop.type("b");
		expect(shown()).toBe("Banana");
	});

	it("searches for all that is typed in one go, with a space in it, and doesn't open for that", async () => {
		const { desktop } = await drawDesktop({ options: names("New Haven", "New York", "Newark") });
		await desktop.type("new y");
		expect(shown()).toBe("New York");
		expect(isShown("popup")).toBe(false);
	});

	it("doesn't search for the Space that opens it, also where an item's text starts with one", async () => {
		const { log, desktop } = await drawDesktop({ options: names(" Apple", "Banana") });
		await desktop.press(" ");
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("starts a new search once the focus has left it", async () => {
		const { desktop } = await drawDesktop({ options: FRUIT });
		await desktop.type("b");
		await desktop.focus(byId("save"));
		await later(0);
		await desktop.focus(byId("trigger"));
		await desktop.type("a");
		expect(shown()).toBe("Avocado");
	});

	it("starts a new search after a pause", async () => {
		const { desktop } = await drawDesktop({ options: FRUIT });
		await desktop.type("b");
		await later(750);
		await desktop.type("a");
		expect(shown()).toBe("Avocado");
	});

	it("passes over an item that is off", async () => {
		const { desktop } = await drawDesktop({
			options: [{ value: "Apricot", label: "Apricot", disabled: true }, ...names("Avocado")],
		});
		await desktop.type("a");
		expect(shown()).toBe("Avocado");
	});

	it("takes nothing when only an item that is off matches", async () => {
		const { log, desktop } = await drawDesktop({
			options: [...names("Cherry"), { value: "Banana", label: "Banana", disabled: true }],
		});
		await desktop.type("b");
		expect(log).toEqual([]);
	});

	it("goes on to the next match with the same letter, past an item with a double one that is off", async () => {
		const { desktop } = await drawDesktop({
			options: [{ value: "Aaron", label: "Aaron", disabled: true }, ...names("Apple", "Avocado")],
		});
		await desktop.type("a");
		expect(shown()).toBe("Apple");
		await desktop.type("a");
		expect(shown()).toBe("Avocado");
	});

	it("searches from the value that the app gave it", async () => {
		const { desktop, rerender } = await drawDesktop({
			options: names("Car", "Cat", "Dog"),
			value: "Dog",
		});
		await rerender({ value: "Car" });
		await desktop.type("c");
		expect(shown()).toBe("Cat");
	});

	it("searches from the first item again once the app took the value back", async () => {
		const { desktop, rerender } = await drawDesktop({ options: names("a1", "a2"), value: null });
		await desktop.type("a");
		expect(shown()).toBe("a1");
		await rerender({ value: null });
		await later(750);
		await desktop.type("a");
		expect(shown()).toBe("a1");
	});

	it.each([
		{ what: "is read-only", props: { readOnly: true } },
		{ what: "takes several values", props: { multiple: true } },
	])("takes nothing while it $what", async ({ props }) => {
		const { log, desktop } = await drawDesktop({ options: FRUIT, ...props });
		await desktop.type("b");
		expect(log).toEqual([]);
	});
});

describe("Typing in an open select", () => {
	it("starts a new search, whatever was typed just before it opened", async () => {
		const { desktop } = await drawDesktop({ options: names("Apple", "Banana", "Avocado") });
		await desktop.type("b");
		await desktop.press("Enter");
		await desktop.type("a");
		expect(highlighted()).toEqual(["Avocado"]);
	});

	it("moves the highlight and the focus to the match, scrolls to it and takes nothing", async () => {
		const { log, desktop } = await drawDesktop({ options: FRUIT });
		await desktop.press("Enter");
		const scrolledTo: unknown[] = [];
		hostApp.answer("scrollIntoView", (_, element) => {
			scrolledTo.push(element.attribute("data-testid"));
		});
		await desktop.type("b");
		expect([highlighted(), desktop.focused]).toEqual([["Banana"], "Banana"]);
		expect(scrolledTo).toEqual(["Banana"]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("finds an item by its label where that isn't what it shows", async () => {
		const { desktop } = await drawDesktop({
			options: [
				{ value: "us", label: "Option 1", name: "United States" },
				{ value: "fr", label: "Option 2", name: "France" },
			],
		});
		await desktop.press("Enter");
		await desktop.type("fr");
		expect(desktop.focused).toBe("Option 2");
	});

	it("takes a space for a part of the name, not for a press", async () => {
		const taps: unknown[] = [];
		const { log, desktop } = await drawDesktop({
			options: names("Item One", "Item Two"),
			onItemTap: (value) => void taps.push(value),
		});
		await desktop.press("Enter");
		await desktop.type("item t");
		expect(desktop.focused).toBe("Item Two");
		expect(taps).toEqual([]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it.each([
		{ what: "took an item", disabled: false, taken: ["Apple"] },
		{ what: "was pressed on an item that is off", disabled: true, taken: [] },
	])("starts a name after a Space that $what", async ({ disabled, taken }) => {
		const options = [{ value: "Apple", label: "Apple", disabled }, ...names("Banana")];
		const { desktop } = await drawDesktop({ options, multiple: true });
		await desktop.press("Enter");
		await desktop.focus(byId("Apple"));
		await desktop.press(" ");
		await desktop.type("b");
		expect([selected(), highlighted()]).toEqual([taken, ["Banana"]]);
	});

	it("leaves the item it found to a click, after a search that ended with a space", async () => {
		const { desktop } = await drawDesktop({ options: names("Item One", "Item Two") });
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		await desktop.type("item ");
		const found = desktop.focused!;
		await desktop.click(byId(found));
		expect(shown()).toBe(found);
		expect(isShown("popup")).toBe(false);
	});

	it("passes over an item that is off", async () => {
		const { desktop } = await drawDesktop({
			options: [
				...names("Banana"),
				{ value: "Apricot", label: "Apricot", disabled: true },
				...names("Avocado"),
			],
		});
		await desktop.press("Enter");
		await desktop.type("a");
		expect(highlighted()).toEqual(["Avocado"]);
	});

	it("moves the highlight of a read-only select, and takes nothing", async () => {
		const { log, desktop } = await drawDesktop({ options: FRUIT, readOnly: true });
		await desktop.press("Enter");
		await desktop.type("b");
		expect(highlighted()).toEqual(["Banana"]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});
});
