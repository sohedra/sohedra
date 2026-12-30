// ListNavigation's virtual focus, as a filterable list has it: focus stays on the popup's input
// while keys and the pointer move the highlight; `allowEscape` lets it step off either end, and
// `resetOnPointerLeave: false` keeps the pointer's highlight when the pointer leaves.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	type ListFocus,
	ListNavigation,
	type ListNavigationProps,
	type ListPopupKeyFacts,
	type ListPopupView,
} from "../../../src/foundation/list/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, fakeElement, moveFocus } from "../../kit/kit-fake-platform.js";
import { itemFacts, keyInput, type ListItem } from "../../kit/kit-list.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const ITEMS: readonly ListItem[] = [{ label: "a" }, { label: "b" }, { label: "c" }];

/** The popup's focus element, which the input and the items sit in. */
const POPUP = fakeElement("popup");

/** A key on the input inside the popup: focus is in the popup, on no item. */
const FROM_INPUT: ListPopupKeyFacts = {
	element: POPUP,
	onPopupFocusElement: true,
	targetInPopup: true,
};

const keydown = event("keydown");
const pointermove = event("pointermove");

/** A virtual navigation over an open popup that holds its own highlight, connected. */
function setup(props: ListNavigationProps = {}, activeIndex: number | null = null) {
	const elements = ITEMS.map((item) => fakeElement(item.label, POPUP));
	const state = $state({ activeIndex });
	const navigate = vi.fn<ListPopupView["navigate"]>((index) => {
		state.activeIndex = index;
	});
	const popup: ListPopupView = {
		open: true,
		positionerElement: element("Positioner"),
		get activeIndex() {
			return state.activeIndex;
		},
		collection: {
			size: ITEMS.length,
			elements,
			elementAt: (index) => (index == null || index < 0 ? null : (elements[index] ?? null)),
			indexOf: (item) => elements.findIndex((other) => other === item),
			facts: (index) => {
				const item = ITEMS[index];
				return item && itemFacts(item);
			},
		},
		navigate,
		setOpen: vi.fn<ListPopupView["setOpen"]>(() => true),
	};
	const focus = {
		focusItem: vi.fn<ListFocus["focusItem"]>(() => () => {}),
		scrollItem: vi.fn<ListFocus["scrollItem"]>(),
	};
	const platform = createFakePlatform();
	const { scheduler } = platform;
	const nav = new ListNavigation(() => ({ virtual: true, ...props }), {
		popup,
		scheduler,
		focus,
		focusRecord: platform.focus.record,
	});
	// Focus is on the filter input.
	moveFocus(platform, fakeElement("input", POPUP));
	scheduler.runMicrotasks();
	root(() => nav.connect());
	flushSync();
	/** Presses `key` on the input, applies the update, and returns what the key asked for. */
	const press = (key: string) => {
		const result = nav.popupKeyDown(keyInput(key), FROM_INPUT, keydown);
		flushSync();
		return result;
	};
	return { nav, state, navigate, focus, press, scheduler };
}

describe("ListNavigation", () => {
	describe("virtual focus", () => {
		it("moves the highlight with the arrows from where it is, without moving focus", () => {
			const { state, focus, press } = setup();
			expect(press("ArrowDown")).toEqual({ stop: true });
			expect(state.activeIndex).toBe(0);
			expect(press("ArrowDown")).toEqual({ stop: true });
			expect(state.activeIndex).toBe(1);
			press("End");
			expect(state.activeIndex).toBe(2);

			expect(focus.focusItem).not.toHaveBeenCalled();
		});

		it("highlights a hovered item without moving focus to it", () => {
			const { nav, state, focus } = setup();
			nav.itemPointerMove(1, pointermove);
			flushSync();

			expect(state.activeIndex).toBe(1);
			expect(focus.focusItem).not.toHaveBeenCalled();
		});

		it("scrolls the item a key highlights into view", () => {
			const { focus, press, scheduler } = setup();
			press("ArrowDown");
			scheduler.runFrames();

			expect(focus.scrollItem).toHaveBeenCalled();
		});
	});

	describe("the list's ends with loop", () => {
		it("steps off either end back to the input with allowEscape, then wraps", () => {
			const { state, press } = setup({ loop: true, allowEscape: true }, 0);
			press("ArrowUp");
			expect(state.activeIndex).toBe(null);
			press("ArrowUp");
			expect(state.activeIndex).toBe(2);
			press("ArrowDown");
			expect(state.activeIndex).toBe(null);
			press("ArrowDown");

			expect(state.activeIndex).toBe(0);
		});

		it("wraps from one end to the other without allowEscape", () => {
			const { state, press } = setup({ loop: true, allowEscape: false }, 0);
			press("ArrowUp");
			expect(state.activeIndex).toBe(2);
			press("ArrowDown");

			expect(state.activeIndex).toBe(0);
		});
	});

	describe("the pointer leaving an item", () => {
		it("clears the highlight by default", () => {
			const { nav, state } = setup({}, 1);
			nav.popupPointerMove();
			nav.itemPointerLeave({ touch: false, intoItem: false }, pointermove);
			flushSync();

			expect(state.activeIndex).toBe(null);
		});

		it("keeps the highlight with resetOnPointerLeave off", () => {
			const { nav, state } = setup({ resetOnPointerLeave: false }, 1);
			nav.popupPointerMove();
			nav.itemPointerLeave({ touch: false, intoItem: false }, pointermove);
			flushSync();

			expect(state.activeIndex).toBe(1);
		});
	});
});
