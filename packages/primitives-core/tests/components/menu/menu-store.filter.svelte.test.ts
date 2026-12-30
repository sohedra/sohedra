// A menu inside Menu.FilterProvider: filterable only there, the highlight it drops when focus comes
// back to the input from an item, its input's elements and focus, and the keys and edits it passes
// on. Matching, the query's timing and the key table are tested in tests/foundation/filter.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import type { MenuFilterProviderView } from "../../../src/components/menu/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { keyInput } from "../../kit/kit-list.js";
import { createMenu } from "../../kit/kit-menu.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** A provider over `$state` props and query. */
function provider(autoHighlight?: boolean | "always") {
	const state = $state({ value: undefined as string | undefined });
	const props = $state({
		defaultValue: undefined,
		onValueChange: vi.fn(),
		filter: undefined,
		autoHighlight,
		locale: "en-US",
	});
	const given: MenuFilterProviderView<PlatformTypes> = {
		props: () => props,
		value: bound(
			() => state.value,
			(next) => (state.value = next),
		),
	};
	return given;
}

describe("a filterable menu", () => {
	it("is filterable only inside a provider", () => {
		expect(createMenu().store.filter).toBe(null);
		expect(createMenu({}, { filter: provider() }).store.filter).not.toBe(null);
	});

	it("clears the highlight when focus comes back to the input from an item", () => {
		const { store } = createMenu({ defaultOpen: true }, { filter: provider() });
		const filter = store.filter;
		if (!filter) {
			throw new Error("The menu has no filter.");
		}
		store.highlight(2);
		flushSync();
		filter.inputFocused(false, false);
		expect(store.activeIndex).toBe(2);
		filter.inputFocused(true, true);
		expect(store.activeIndex).toBe(2);
		filter.inputFocused(true, false);
		flushSync();
		expect(store.activeIndex).toBe(null);
		expect(filter.inputFocusVisible).toBe(true);
	});

	it("follows its provider's automatic highlight", () => {
		const off = createMenu({}, { filter: provider() }).store.filter;
		expect([off?.autoHighlight, off?.allowEscape, off?.resetOnPointerLeave]).toEqual([
			false,
			true,
			true,
		]);
		const on = createMenu({}, { filter: provider(true) }).store.filter;
		expect([on?.autoHighlight, on?.allowEscape, on?.resetOnPointerLeave]).toEqual([
			true,
			false,
			true,
		]);
		const always = createMenu({}, { filter: provider("always") }).store.filter;
		expect([always?.allowEscape, always?.resetOnPointerLeave]).toEqual([false, false]);
	});

	it("keeps the always-on highlight when focus comes back to the input from an item", () => {
		const { store } = createMenu({ defaultOpen: true }, { filter: provider("always") });
		store.highlight(1);
		flushSync();
		store.filter?.inputFocused(true, false);
		flushSync();
		expect(store.activeIndex).toBe(1);
	});

	it("records its input and list, the input's focus, and how the last press came", () => {
		const { store } = createMenu({ defaultOpen: true }, { filter: provider() });
		const filter = store.filter;
		if (!filter) {
			throw new Error("The menu has no filter.");
		}
		const input = element("input");
		filter.setInputElement(input);
		filter.setListId("list");
		filter.pressed(true);
		filter.inputFocused(false, false);
		expect(filter.inputElement).toBe(input);
		expect(filter.listId).toBe("list");
		expect(filter.virtualPress).toBe(true);
		expect(filter.inputHasFocus).toBe(true);
		expect(filter.inputState).toEqual({ highlighted: true });

		filter.inputBlurred();
		expect(filter.inputHasFocus).toBe(false);
		filter.setInputElement(null);
		filter.setListId(undefined);
		expect([filter.inputElement, filter.listId]).toEqual([null, undefined]);
	});

	it("forgets the input's focus once the menu closes", () => {
		const { store } = createMenu({ defaultOpen: true }, { filter: provider() });
		store.filter?.inputFocused(false, false);
		store.popup.setOpen(false, createChangeEventDetails(REASONS.escapeKey, event("keydown")));
		flushSync();
		expect(store.filter?.inputHasFocus).toBe(false);
	});

	it("ignores every key while closed, and asks the key table while open", () => {
		const facts = {
			hasText: false,
			highlightOpensSubmenu: false,
			caretAtStart: true,
			caretAtEnd: true,
		};
		const key = {
			key: "ArrowDown",
			shiftKey: false,
			altKey: false,
			ctrlKey: false,
			metaKey: false,
			composing: false,
		};
		const closed = createMenu({}, { filter: provider() }).store.filter;
		expect(closed?.keyAction(key, facts)).toBe("ignore");
		const open = createMenu({ defaultOpen: true }, { filter: provider() }).store.filter;
		expect(open?.keyAction(key, facts)).not.toBe("ignore");
	});

	it("opens a submenu with none of its list's keys on the trigger, which are the parent's", () => {
		const parent = createMenu({ defaultOpen: true }).store;
		const { store } = createMenu(
			{},
			{ parent: { type: "menu", store: parent }, filter: provider() },
		);
		const trigger = element("trigger");
		for (const key of ["ArrowDown", "ArrowUp"]) {
			const result = store.listNavigation.triggerKeyDown(
				keyInput(key),
				{ trigger },
				event("keydown"),
			);
			flushSync();
			expect([result.stop, store.popup.open]).toEqual([false, false]);
		}
	});

	it("passes edits and clears to the query", () => {
		const given = provider();
		const { store } = createMenu({ defaultOpen: true }, { filter: given });
		const filter = store.filter;
		if (!filter) {
			throw new Error("The menu has no filter.");
		}
		filter.edit("re", event("input"));
		flushSync();
		expect(given.value.value).toBe("re");
		filter.clear({ disabled: false }, event("click"));
		flushSync();
		expect(given.value.value).toBe("");
	});

	it("does nothing when disabled", () => {
		const given = provider();
		const { store } = createMenu({ defaultOpen: true }, { filter: given });
		store.filter?.edit("re", event("input"));
		flushSync();
		store.filter?.clear({ disabled: true }, event("click"));
		flushSync();
		expect(given.value.value).toBe("re");
	});

	it("disables Clear by its own prop or its menu's, and refuses a press on it", () => {
		const given = provider();
		const { store, props } = createMenu({ defaultOpen: true, disabled: true }, { filter: given });
		const filter = store.filter;
		if (!filter) {
			throw new Error("The menu has no filter.");
		}
		filter.edit("re", event("input"));
		flushSync();

		filter.clear({ disabled: false }, event("click"));
		flushSync();

		expect(given.value.value).toBe("re");
		expect([filter.clearDisabled(false), filter.clearDisabled(true)]).toEqual([true, true]);
		props.disabled = false;
		expect([filter.clearDisabled(false), filter.clearDisabled(true)]).toEqual([false, true]);
	});
});
