import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawOwned,
	drawPhone,
	goBack,
	highlighted,
	isShown,
	items,
	selected,
	tap,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const letters = (...names: string[]) => names.map((name) => ({ value: name, label: name }));
const ABC = letters("a", "b", "c");
/** The value changes the app was told of. */
const changes = (log: readonly string[]) => log.filter((entry) => /^["[n]/.test(entry));

describe("Select whose items change while it is open", () => {
	it("drops a value whose item goes, for good", async () => {
		const { log, rerender } = await drawOwned({ value: "Small", startsOpen: true });
		await rerender({ values: ["Medium", "Large"] });
		await later();
		expect(log).toEqual(["opened", "value none"]);
		await rerender({ values: ["Small", "Medium", "Large"] });
		await later();
		expect(selected()).toEqual([]);
		expect(byId("value").text).toBe("Size");
	});

	it.each([
		{ what: "its item", options: letters("a", "b", "d") },
		{ what: "every item", options: letters("x", "y", "z") },
	])("drops a value when as many items replace $what", async ({ options }) => {
		const { log, rerender } = await drawPhone({ options: ABC, value: "c", defaultOpen: true });
		await rerender({ options });
		await later();
		expect(changes(log)).toEqual(["null none"]);
		expect(byId("value").text).toBe("Choose");
	});

	it("keeps the value while its items are only put in another order", async () => {
		const { log, rerender } = await drawPhone({ options: ABC, value: "c", defaultOpen: true });
		await rerender({ options: letters("c", "a", "b") });
		await later();
		expect(items()).toEqual(["c", "a", "b"]);
		expect(selected()).toEqual(["c"]);
		expect(changes(log)).toEqual([]);
	});

	it("goes back to the default value when the chosen item goes, then to none", async () => {
		const { log, rerender } = await drawPhone({ options: ABC, defaultValue: "b" });
		await tap("trigger");
		await tap("c");
		await tap("trigger");
		await rerender({ options: letters("a", "b") });
		await later();
		expect(byId("value").text).toBe("b");
		await rerender({ options: letters("a") });
		await later();
		expect(byId("value").text).toBe("Choose");
		expect(changes(log)).toEqual(['"c" item-press', '"b" none', "null none"]);
	});

	it.each([
		{ mode: "one value", multiple: false, value: "b", emptied: "null none" },
		{ mode: "several", multiple: true, value: ["a", "b"], emptied: "[] none" },
	])("drops $mode once when it is emptied, and brings nothing back", async (props) => {
		const { multiple, value, emptied } = props;
		const { log, rerender } = await drawPhone({
			options: ABC,
			multiple,
			defaultValue: value,
			defaultOpen: true,
		});
		await rerender({ options: [] });
		await later();
		expect(changes(log)).toEqual([emptied]);
		await rerender({ options: ABC });
		await later();
		expect(changes(log)).toEqual([emptied]);
		expect(selected()).toEqual([]);
	});

	it.each([
		{ what: "removed", options: letters("a", "b") },
		{ what: "replaced", options: letters("a", "b", "d") },
	])("drops only the value whose item was $what, of several", async ({ options }) => {
		const { log, rerender } = await drawPhone({
			options: ABC,
			multiple: true,
			defaultValue: ["a", "c"],
			defaultOpen: true,
		});
		await rerender({ options });
		await later();
		expect(changes(log)).toEqual(['["a"] none']);
		expect(selected()).toEqual(["a"]);
	});

	it("keeps its values as items are added", async () => {
		const { log, rerender } = await drawPhone({
			options: letters("a", "b"),
			multiple: true,
			defaultValue: ["a"],
			defaultOpen: true,
		});
		await rerender({ options: ABC });
		await later();
		expect(selected()).toEqual(["a"]);
		expect(changes(log)).toEqual([]);
	});

	it("keeps the value of rows that come back as new objects", async () => {
		const load = () => ["Ada", "Grace"].map((name) => ({ value: { name }, label: name }));
		const first = load();
		const { log, rerender } = await drawPhone({
			options: first,
			isKeyedByPlace: true,
			value: first[1]!.value,
			itemToStringLabel: (person) => (person as { name: string }).name,
			defaultOpen: true,
		});
		await rerender({ options: load() });
		await later();
		expect(changes(log)).toEqual([]);
		expect(byId("value").text).toBe("Grace");
	});

	it("keeps the value as items come and change places in its group", async () => {
		const groups = (...names: string[]) => [
			{ name: "Used often", options: letters(...names) },
			{ name: "Others", options: letters("z") },
		];
		const { log, rerender } = await drawPhone({
			groups: groups("b", "c"),
			defaultValue: "b",
			defaultOpen: true,
		});
		await rerender({ groups: groups("a", "b", "c") });
		await rerender({ groups: groups("c", "b", "a") });
		await later();
		expect(items()).toEqual(["c", "b", "a", "z"]);
		expect(selected()).toEqual(["b"]);
		expect(changes(log)).toEqual([]);
	});
});

describe("Select whose items and value change at once", () => {
	it.each([
		{ mode: "one value", multiple: false, value: "dave", next: "bob" },
		{ mode: "several", multiple: true, value: ["dave"], next: ["bob"] },
	])("keeps the new value, the focus and the highlight, with $mode", async (props) => {
		const { multiple, value, next } = props;
		const { log, desktop, rerender } = await drawDesktop({
			options: letters("alice", "bob", "carol", "dave"),
			multiple,
			value,
		});
		await desktop.press("Enter");
		await desktop.press("Home");
		expect(desktop.focused).toBe("alice");
		await rerender({ options: letters("alice", "bob"), value: next });
		await later();
		expect(selected()).toEqual(["bob"]);
		expect(changes(log)).toEqual([]);
		expect(desktop.focused).toBe("alice");
		expect(highlighted()).toEqual(["alice"]);
	});

	it("goes by the `multiple` that came with them", async () => {
		const { log, rerender } = await drawPhone({ options: ABC, value: "a", defaultOpen: true });
		await rerender({ options: letters("a", "b"), value: ["a"], multiple: true });
		await later();
		expect(selected()).toEqual(["a"]);
		expect(changes(log)).toEqual([]);
	});

	it("goes by the comparison that came with them", async () => {
		const people = ["alice", "bob", "carol"].map((id) => ({ value: { id }, label: id }));
		const { log, rerender } = await drawPhone({
			options: people,
			value: people[0]!.value,
			isItemEqualToValue: Object.is,
			defaultOpen: true,
		});
		await rerender({
			options: people.slice(0, 2),
			value: { id: "bob" },
			isItemEqualToValue: (item: unknown, chosen: unknown) =>
				(item as { id: string }).id === (chosen as { id: string }).id,
		});
		await later();
		expect(selected()).toEqual(["bob"]);
		expect(changes(log)).toEqual([]);
	});
});

describe("Select whose value has no item", () => {
	it("keeps the value as it closes and opens again", async () => {
		const { log } = await drawPhone({ options: ABC, defaultValue: "z", isNamed: false });
		await tap("trigger");
		await goBack();
		await tap("trigger");
		await later();
		expect(byId("value").text).toBe("z");
		expect(changes(log)).toEqual([]);
	});

	it("keeps the value for an item that comes after the second opening", async () => {
		const { log, rerender } = await drawPhone({ options: [], defaultValue: "z", isNamed: false });
		await tap("trigger");
		await goBack();
		await tap("trigger");
		await rerender({ options: letters("z") });
		await later();
		expect(selected()).toEqual(["z"]);
		expect(changes(log)).toEqual([]);
	});
});

describe("Select whose items change while it is closed", () => {
	it("keeps the value on a phone, and opens with no item marked", async () => {
		const { log, rerender } = await drawPhone({ options: ABC, defaultValue: "c" });
		await tap("trigger");
		await goBack();
		await rerender({ options: letters("a", "b") });
		expect(byId("value").text).toBe("c");
		await tap("trigger");
		await later();
		expect(selected()).toEqual([]);
		expect(changes(log)).toEqual([]);
	});
});

describe("The item a select opens on", () => {
	it("waits for the item of a value the app set while it is open", async () => {
		const { rerender } = await drawPhone({
			options: letters("a", "b"),
			value: "a",
			defaultOpen: true,
		});
		await rerender({ value: "c" });
		expect(highlighted()).toEqual(["a"]);
		await rerender({ options: ABC });
		expect(highlighted()).toEqual(["c"]);
	});

	it("is an open item that takes the value over", async () => {
		const { rerender } = await drawPhone({
			options: ABC,
			isKeyedByPlace: true,
			value: "z",
			defaultOpen: true,
		});
		expect(highlighted()).toEqual([]);
		await rerender({ options: letters("a", "b", "z") });
		expect(highlighted()).toEqual(["z"]);
	});

	it("is that of the value the app set while it was closed", async () => {
		const { rerender } = await drawPhone({ options: ABC, value: "a" });
		await tap("trigger");
		await goBack();
		await rerender({ value: "c" });
		await tap("trigger");
		expect(highlighted()).toEqual(["c"]);
	});

	it.each([
		{ kind: "a text", of: (name: string): unknown => name },
		{ kind: "an object", of: (name: string): unknown => ({ name }) },
	])("is that of $kind the app sets as it opens", async ({ of }) => {
		const textOf = (value: unknown) =>
			typeof value === "string" ? value : (value as { name: string }).name;
		await drawOwned({
			values: ["Small", "Medium", "Large"].map(of),
			value: of("Small"),
			setsOnOpen: () => of("Large"),
			textOf,
		});
		await tap("trigger");
		expect(highlighted()).toEqual(["Large"]);
		expect(byId("value").text).toBe("Large");
	});

	it("is that of such a value too when it opens again on its way out", async () => {
		await drawOwned({
			value: "Small",
			setsOnOpen: (value) => (value === "Large" ? "Medium" : "Large"),
		});
		await tap("trigger");
		startTransitions();
		await goBack();
		expect(classesOf("popup")).toContain("ui-ending-style");
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
		expect(classesOf("popup")).toContain("ui-open");
		expect(highlighted()).toEqual(["Medium"]);
	});
});
