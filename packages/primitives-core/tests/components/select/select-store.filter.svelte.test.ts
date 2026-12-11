// A select inside Select.FilterProvider: its list is navigated virtually from the input, an arrow
// opening is a keyboard opening, the input owns typing while open, a multiple select's item press
// clears the query and keeps the toggled item highlighted, and a closing popup ignores the input.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	type SelectFilterProps,
	type SelectFilterProviderView,
	selectListNavigation,
} from "../../../src/components/select/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { keyInput } from "../../kit/kit-list.js";
import { createSelect } from "../../kit/kit-select.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** A provider over `$state` props and query, which the test reads and changes. */
function provider(initial: Partial<SelectFilterProps<PlatformTypes>> = {}) {
	const state = $state({ value: undefined as string | undefined });
	const onValueChange = vi.fn();
	const props = $state({
		defaultValue: undefined,
		onValueChange,
		filter: undefined,
		autoHighlight: undefined,
		locale: "en-US",
		...initial,
	});
	const given: SelectFilterProviderView<PlatformTypes> = {
		props: () => props,
		value: bound(
			() => state.value,
			(next) => (state.value = next),
		),
	};
	return { given, state, props, onValueChange };
}

function setup(
	initial: Parameters<typeof createSelect>[0] = {},
	filterProps: Partial<SelectFilterProps<PlatformTypes>> = {},
) {
	const query = provider(filterProps);
	const select = createSelect(initial, { filter: query.given });
	const filter = select.store.filter;
	if (!filter) {
		throw new Error("The select has no filter.");
	}
	return { ...select, filter, query };
}

describe("a filterable select", () => {
	it("is filterable only inside a provider", () => {
		expect(createSelect().store.filter).toBe(null);
		expect(setup().store.filter).not.toBe(null);
	});

	it("records an arrow opening as a keyboard opening, and forgets it on close", () => {
		const { store, props, filter } = setup();
		store.popup.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event("keydown")));
		flushSync();
		expect(filter.keyboardOpen).toBe(true);

		props.open = false;
		flushSync();

		expect(filter.keyboardOpen).toBe(false);
	});

	it("counts a trigger press without a pointer gesture as a keyboard opening", () => {
		const { store, filter } = setup();
		store.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event("click")), {
			keyboardClick: true,
		});
		flushSync();

		expect(filter.keyboardOpen).toBe(true);
	});

	it("forgets a keyboard opening that the bound `open` ignored, a task later", () => {
		const { store, props, filter, scheduler } = setup();
		store.popup.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event("keydown")));
		// The app's `open` stays closed.
		props.open = false;
		flushSync();
		scheduler.advance(0);

		expect(filter.keyboardOpen).toBe(false);
	});

	it("leaves typing to the input while open, and to typeahead while closed", () => {
		const { store, props } = setup();
		expect(store.typeaheadEnabled).toBe(true);
		props.open = true;
		flushSync();

		expect(store.typeaheadEnabled).toBe(false);
	});

	it("ignores the input's keys and text while the popup closes", () => {
		const { filter, query } = setup();
		expect(filter.keyAction(keyInput("ArrowDown"), false)).toBe("ignore");

		filter.edit("fr", event("input"));

		expect(query.onValueChange).not.toHaveBeenCalled();
	});

	it("drops the highlight when the user edits the query", () => {
		const { store, props, filter, addItems } = setup();
		props.open = true;
		flushSync();
		addItems(["au", "fr"]);
		store.setActiveIndex(1);

		filter.edit("a", event("input"));
		flushSync();

		expect(store.activeIndex).toBe(null);
		expect(filter.navigateFromSelected).toBe(false);
	});

	it("clears the query on a multiple item press and keeps the toggled item highlighted", () => {
		const { store, props, filter, addItems, query, scheduler } = setup({
			multiple: true,
			value: [],
		});
		props.open = true;
		flushSync();
		const [, france] = addItems(["au", "fr"]);
		filter.edit("fr", event("input"));
		flushSync();

		store.pressItem("fr", event("click"));
		flushSync();
		scheduler.runMicrotasks();

		expect(query.state.value).toBe("");
		const details = query.onValueChange.mock.lastCall?.[1];
		expect(details).toMatchObject({ reason: REASONS.inputClear, isItemPress: true });
		expect(store.activeIndex).toBe(1);
		expect(france?.store.selected).toBe(true);
	});

	it("hands the trigger's arrows to the list while open, which highlights without focus", () => {
		const { store, props, addItems } = setup();
		props.open = true;
		flushSync();
		store.popup.setPositionerElement(element("positioner"));
		addItems(["au", "fr"]);
		const keyDown = () =>
			store.listNavigation.triggerKeyDown(
				keyInput("ArrowDown"),
				{ trigger: element("trigger") },
				event("keydown"),
			);

		keyDown();
		flushSync();

		expect(store.activeIndex).toBe(0);
	});

	it("maps the input's keys while open", () => {
		const { props, filter } = setup();
		props.open = true;
		flushSync();

		expect(filter.keyAction(keyInput("ArrowDown"), false)).toBe("navigate");
		expect(filter.keyAction(keyInput("Enter"), false)).toBe("block");
	});

	it("clears the query from the Clear button and drops the highlight", () => {
		const { store, props, filter, addItems, query } = setup();
		props.open = true;
		flushSync();
		addItems(["au", "fr"]);
		filter.edit("a", event("input"));
		store.setActiveIndex(1);

		filter.clear({ disabled: false }, event("click"));
		flushSync();

		expect(query.state.value).toBe("");
		expect(query.onValueChange.mock.lastCall?.[1]).toMatchObject({ reason: REASONS.clearPress });
		expect(store.activeIndex).toBe(null);
	});

	it("clears the highlight when focus comes back to the input from an item", () => {
		const { store, props, filter, addItems } = setup();
		props.open = true;
		flushSync();
		addItems(["au", "fr", "de"]);
		store.setActiveIndex(2);
		filter.inputFocused(false, false);
		expect(store.activeIndex).toBe(2);
		filter.inputFocused(true, true);
		expect(store.activeIndex).toBe(2);

		filter.inputFocused(true, false);

		expect(store.activeIndex).toBe(null);
		expect(filter.modality.highlighted).toBe(true);
	});

	it("keeps the always-on highlight when focus comes back to the input from an item", () => {
		const { store, props, filter, addItems } = setup({}, { autoHighlight: "always" });
		props.open = true;
		flushSync();
		addItems(["au", "fr"]);
		store.setActiveIndex(1);

		filter.inputFocused(true, false);

		expect(store.activeIndex).toBe(1);
	});

	it("does nothing while disabled", () => {
		const { props, filter, query } = setup();
		props.open = true;
		flushSync();
		filter.edit("a", event("input"));

		filter.clear({ disabled: true }, event("click"));
		flushSync();

		expect(query.state.value).toBe("a");
	});

	it("disables Clear by its own prop or its select's, and refuses a press on it", () => {
		const { props, filter, query } = setup({ disabled: true });
		props.open = true;
		flushSync();
		filter.edit("a", event("input"));

		filter.clear({ disabled: false }, event("click"));
		flushSync();

		expect(query.state.value).toBe("a");
		expect([filter.clearDisabled(false), filter.clearDisabled(true)]).toEqual([true, true]);
		props.disabled = false;
		expect([filter.clearDisabled(false), filter.clearDisabled(true)]).toEqual([false, true]);
	});

	it.each([
		{ title: "keeps a deselected option highlighted once the query clears", value: ["fr"] },
		{
			title: "highlights an option deselected from the middle of the value once the query clears",
			value: ["au", "fr", "jp"],
		},
	])("$title", ({ value }) => {
		const { store, props, filter, addItems, scheduler } = setup({ multiple: true, value });
		props.open = true;
		flushSync();
		const items = addItems(["de", "au", "fr", "jp"]);
		filter.edit("fra", event("input"));
		flushSync();

		store.pressItem("fr", event("click"));
		flushSync();
		scheduler.runMicrotasks();

		expect(items[2]?.store.selected).toBe(false);
		expect(store.activeIndex).toBe(2);
	});

	it("keeps a toggled option whose value is null highlighted once the query clears", () => {
		const { store, props, filter, addItems, scheduler } = setup({ multiple: true, value: [] });
		props.open = true;
		flushSync();
		addItems(["a", { value: null, label: "Nothing" }, "b"]);
		filter.edit("nothing", event("input"));
		flushSync();

		store.pressItem(null, event("click"));
		flushSync();
		scheduler.runMicrotasks();

		expect(store.activeIndex).toBe(1);
	});

	it("doesn't bring the toggled option's highlight back when the query clears again", () => {
		const { store, props, filter, addItems, scheduler } = setup({ multiple: true, value: [] });
		props.open = true;
		flushSync();
		addItems(["au", "de"]);
		filter.edit("ger", event("input"));
		flushSync();
		store.pressItem("de", event("click"));
		flushSync();
		scheduler.runMicrotasks();
		expect(store.activeIndex).toBe(1);

		filter.edit("x", event("input"));
		flushSync();
		filter.edit("", event("input"));
		flushSync();
		scheduler.runMicrotasks();

		expect(store.activeIndex).toBe(null);
	});

	it("doesn't bring a toggled highlight back once a query the app kept through the clear empties", () => {
		const { store, props, filter, addItems, query, scheduler } = setup({
			multiple: true,
			value: [],
		});
		props.open = true;
		flushSync();
		addItems(["au", "fr"]);
		query.state.value = "a";
		store.setActiveIndex(0);

		store.pressItem("au", event("click"));
		// The app holds its query through the clear.
		query.state.value = "a";
		flushSync();
		store.setActiveIndex(1);
		scheduler.runMicrotasks();

		expect(filter.query.shown).toBe("a");
		expect(store.activeIndex).toBe(1);

		query.state.value = "";
		flushSync();
		scheduler.runMicrotasks();

		expect(store.activeIndex).not.toBe(0);
	});

	it("keeps the highlight on an item press with no query to clear", () => {
		const { store, props, filter, addItems, query, scheduler } = setup({
			multiple: true,
			value: [],
		});
		props.open = true;
		flushSync();
		addItems(["au", "fr"]);
		store.setActiveIndex(0);

		filter.itemToggled("fr", event("click"));
		scheduler.runMicrotasks();

		expect(query.onValueChange).not.toHaveBeenCalled();
		expect(store.activeIndex).toBe(0);
	});

	it("holds what its parts report: the input, the list's id and a screen reader's press", () => {
		const { filter } = setup();
		const input = element("input");
		filter.setInputElement(input);
		filter.setListId("list");
		filter.triggerPressed(true);

		expect(filter.inputElement).toBe(input);
		expect(filter.listId).toBe("list");
		expect(filter.virtualPress).toBe(true);
	});

	it("never lines the selected item up with the trigger", () => {
		const { store, props } = setup();
		store.alignItemWithTriggerClaim.claim({}, true);
		props.open = true;
		flushSync();

		expect(store.alignItemWithTriggerActive).toBe(false);
	});
});

describe("selectListNavigation", () => {
	const plain = { disabled: false, highlightItemOnHover: true, selectedIndex: 2, filter: null };

	it("navigates a plain select from the selected item", () => {
		expect(selectListNavigation(plain)).toEqual({
			enabled: true,
			focusItemOnHover: true,
			selectedIndex: 2,
		});
	});

	it("navigates a filterable select virtually, in a loop the input is part of", () => {
		const filter = { navigateFromSelected: true, keyboardOpen: false, autoHighlight: false };
		expect(selectListNavigation({ ...plain, filter })).toEqual({
			enabled: true,
			focusItemOnHover: true,
			selectedIndex: 2,
			virtual: true,
			loop: true,
			focusItemOnOpen: true,
			allowEscape: true,
			resetOnPointerLeave: true,
		});
	});

	it("drops the selected item once the query changed, and keeps the loop closed with autoHighlight", () => {
		const filter = {
			navigateFromSelected: false,
			keyboardOpen: true,
			autoHighlight: "always" as const,
		};
		expect(selectListNavigation({ ...plain, filter })).toMatchObject({
			selectedIndex: null,
			focusItemOnOpen: true,
			allowEscape: false,
			resetOnPointerLeave: false,
		});
	});
});
