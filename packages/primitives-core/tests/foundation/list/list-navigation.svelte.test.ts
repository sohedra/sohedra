// ListNavigation: what keys on the popup and the trigger, the pointer and focus do to the highlight
// and the open state, what an opening and a close mean for the highlight, and how focus follows the
// highlight, now or on a frame, without a stale queued focus.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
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

const ITEMS: readonly ListItem[] = [{ label: "a" }, { label: "b", disabled: true }, { label: "c" }];

/** The popup's focus element, which the items sit in. */
const POPUP = fakeElement("popup");

/** A key on the popup's focus element. */
const INSIDE: ListPopupKeyFacts = {
	element: POPUP,
	onPopupFocusElement: true,
	targetInPopup: true,
};

const keydown = event("keydown");
const trigger = fakeElement("trigger");
const TRIGGER_SOURCE = { trigger };

interface SetupOptions {
	props?: ListNavigationProps;
	open?: boolean;
	activeIndex?: number | null;
	/** Whether the positioner is mounted: as `open` unless given. */
	mounted?: boolean;
	/** The items; the test may add some later. */
	items?: ListItem[];
	/** How the platform moves focus: spies by default. */
	focus?: ListFocus;
	/** What a nested list's popup adds: its anchor, a return target, the parent's hand-off. */
	popup?: Pick<ListPopupView, "anchorElement" | "returnFocusTarget" | "handToParent">;
}

/**
 * A navigation over a popup that holds its own highlight: `navigate` writes it, `setOpen` records
 * the request. The test changes `state` as the popup's update would.
 */
function setup(options: SetupOptions = {}) {
	const items = options.items ?? [...ITEMS];
	const elements = items.map((item) => fakeElement(item.label, POPUP));
	const state = $state({
		open: options.open ?? true,
		activeIndex: options.activeIndex ?? null,
		positioner: (options.mounted ?? options.open ?? true) ? element("Positioner") : null,
		props: options.props ?? {},
	});
	const navigate = vi.fn<ListPopupView["navigate"]>((index) => {
		state.activeIndex = index;
	});
	const setOpen = vi.fn<ListPopupView["setOpen"]>(() => true);
	const popup: ListPopupView = {
		get open() {
			return state.open;
		},
		get positionerElement() {
			return state.positioner;
		},
		get activeIndex() {
			return state.activeIndex;
		},
		collection: {
			get size() {
				return items.length;
			},
			elements,
			elementAt: (index) => (index == null || index < 0 ? null : (elements[index] ?? null)),
			indexOf: (item) => elements.findIndex((other) => other === item),
			facts: (index) => {
				const item = items[index];
				return item && itemFacts(item);
			},
		},
		navigate,
		setOpen,
		...options.popup,
	};
	const platform = createFakePlatform();
	const { scheduler } = platform;
	const focus = options.focus ?? recordingFocus();
	const nav = new ListNavigation(() => state.props, {
		popup,
		scheduler,
		focus,
		focusRecord: platform.focus.record,
	});
	/** Focus moves to `target`, and the platform has reported it. */
	const focusOn = (target: object) => {
		moveFocus(platform, target);
		scheduler.runMicrotasks();
	};
	// Focus starts on the first item.
	focusOn(elements[0]!);
	/** Adds an item, as one that registers after the opening. */
	const addItem = (item: ListItem) => {
		items.push(item);
		elements.push(fakeElement(item.label, POPUP));
	};
	return { nav, state, navigate, setOpen, scheduler, elements, addItem, focus, focusOn };
}

/** Spies for how the platform moves focus. */
function recordingFocus() {
	return {
		focusItem: vi.fn<ListFocus["focusItem"]>(() => () => {}),
		scrollItem: vi.fn<ListFocus["scrollItem"]>(),
	};
}

/** Connects `nav` as the select's store does. */
function connect(nav: ListNavigation) {
	root(() => nav.connect());
	flushSync();
}

/** Opens and mounts the popup, as an accepted opening renders it. */
function openPopup(state: ReturnType<typeof setup>["state"]) {
	state.open = true;
	state.positioner = element("Positioner");
	flushSync();
}

describe("ListNavigation", () => {
	describe("keys on the popup", () => {
		it("enters the list at its ends when focus rests on the container", () => {
			const { nav, navigate, focusOn } = setup();
			focusOn(POPUP);
			expect(nav.popupKeyDown(keyInput("ArrowUp"), INSIDE, keydown)).toEqual({ stop: true });
			expect(navigate).toHaveBeenLastCalledWith(2, "keyboard", keydown);
		});

		it("asks the platform to focus the item when entering at an unchanged highlight", () => {
			const { nav, focusOn } = setup({ activeIndex: 2 });
			focusOn(POPUP);
			expect(nav.popupKeyDown(keyInput("ArrowUp"), INSIDE, keydown)).toEqual({
				stop: true,
				focus: "item",
			});
		});

		it("steps onto aria-disabled items, over natively disabled ones, and stops at the end", () => {
			const { nav, navigate } = setup({
				activeIndex: 0,
				items: [
					{ label: "a" },
					{ label: "b", disabled: true },
					{ label: "c", disabled: true, nativelyDisabled: true },
					{ label: "d" },
				],
			});
			expect(nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown)).toEqual({ stop: true });
			expect(navigate).toHaveBeenLastCalledWith(1, "keyboard", keydown);
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(3, "keyboard", keydown);
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(3, "keyboard", keydown);
			nav.popupKeyDown(keyInput("ArrowUp"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(1, "keyboard", keydown);
		});

		it("goes Home and End", () => {
			const { nav, navigate } = setup({ activeIndex: 2 });
			nav.popupKeyDown(keyInput("Home"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(0, "keyboard", keydown);
			nav.popupKeyDown(keyInput("End"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(2, "keyboard", keydown);
		});

		it("leaves other keys to the platform", () => {
			const { nav, navigate } = setup({ activeIndex: 0 });
			expect(nav.popupKeyDown(keyInput("a"), INSIDE, keydown)).toEqual({ stop: false });
			expect(navigate).not.toHaveBeenCalled();
		});

		it("ignores a key an IME composition handles, and every key while disabled", () => {
			const { nav, navigate, state } = setup({ activeIndex: 0 });
			expect(nav.popupKeyDown(keyInput("ArrowDown", { composing: true }), INSIDE, keydown)).toEqual(
				{
					stop: false,
				},
			);
			state.props = { ...state.props, enabled: false };
			expect(nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown)).toEqual({ stop: false });
			expect(navigate).not.toHaveBeenCalled();
		});

		it("doesn't navigate a closing list from its focus element", () => {
			const { nav, navigate } = setup({ open: false, mounted: true, activeIndex: 0 });
			expect(nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown)).toEqual({ stop: false });
			expect(navigate).not.toHaveBeenCalled();
		});

		it("moves from the highlight the popup kept when it declined a navigation", () => {
			const { nav, navigate, state } = setup({
				activeIndex: 0,
				items: [{ label: "a" }, { label: "b" }, { label: "c" }, { label: "d" }],
			});
			navigate.mockImplementation(() => {});
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(1, "keyboard", keydown);
			// The popup kept 0, then moved to 3 itself; the next step starts from there.
			state.activeIndex = 3;
			nav.popupKeyDown(keyInput("ArrowUp"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(2, "keyboard", keydown);
		});

		it("closes on Shift+Tab with `focus-out` and returns focus to the trigger", () => {
			const { nav, setOpen } = setup();
			expect(nav.popupKeyDown(keyInput("Tab", { shiftKey: true }), INSIDE, keydown)).toEqual({
				stop: true,
				focus: "anchor",
			});
			expect(setOpen).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.focusOut, event: keydown }),
			);
		});

		it("leaves Tab alone, and Shift+Tab from a popup nested in it", () => {
			const { nav, setOpen } = setup();
			expect(nav.popupKeyDown(keyInput("Tab"), INSIDE, keydown)).toEqual({ stop: false });
			nav.popupKeyDown(
				keyInput("Tab", { shiftKey: true }),
				{ ...INSIDE, targetInPopup: false },
				keydown,
			);
			expect(setOpen).not.toHaveBeenCalled();
		});

		it("keeps focus where it is when the app cancels the Shift+Tab close", () => {
			const { nav, setOpen } = setup();
			setOpen.mockImplementation((_open, details) => {
				details.cancel();
				return false;
			});
			expect(nav.popupKeyDown(keyInput("Tab", { shiftKey: true }), INSIDE, keydown)).toEqual({
				stop: true,
			});
		});
	});

	describe("the trigger", () => {
		it("opens on an arrow through the owner, and highlights from the key's end once mounted", () => {
			const { nav, setOpen, state, navigate } = setup({ open: false, mounted: false });
			connect(nav);
			expect(nav.triggerKeyDown(keyInput("ArrowUp"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: true,
			});
			expect(setOpen).toHaveBeenCalledWith(
				true,
				expect.objectContaining({ reason: REASONS.listNavigation, event: keydown, trigger }),
				{ eventType: "keydown" },
			);
			openPopup(state);
			expect(navigate).toHaveBeenLastCalledWith(2, undefined, undefined);
		});

		it("opens a horizontal list on its trigger's own orientation, and highlights by it", () => {
			const { nav, setOpen, state, navigate } = setup({
				open: false,
				mounted: false,
				props: { orientation: "horizontal", triggerOrientation: "vertical" },
			});
			connect(nav);
			expect(nav.triggerKeyDown(keyInput("ArrowRight"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: false,
			});
			expect(setOpen).not.toHaveBeenCalled();
			nav.triggerKeyDown(keyInput("ArrowDown"), TRIGGER_SOURCE, keydown);
			expect(setOpen).toHaveBeenCalledOnce();
			openPopup(state);
			expect(navigate).toHaveBeenLastCalledWith(0, undefined, undefined);
		});

		it("highlights the first item after an opening by ArrowDown", () => {
			const { nav, state, navigate } = setup({ open: false, mounted: false });
			connect(nav);
			nav.triggerKeyDown(keyInput("ArrowDown"), TRIGGER_SOURCE, keydown);
			openPopup(state);
			expect(navigate).toHaveBeenLastCalledWith(0, undefined, undefined);
		});

		it("enters the open list at its ends on an arrow while focus is on the trigger", () => {
			const { nav, navigate, focusOn } = setup({ props: { selectedIndex: 1 } });
			focusOn(trigger);
			expect(nav.triggerKeyDown(keyInput("ArrowDown"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: true,
			});
			expect(navigate).toHaveBeenLastCalledWith(0, "keyboard", keydown);
			nav.triggerKeyDown(keyInput("ArrowUp"), TRIGGER_SOURCE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(2, "keyboard", keydown);
		});

		it("steps from the selected index on an arrow while focus is elsewhere", () => {
			const { nav, navigate } = setup({ props: { selectedIndex: 1 } });
			nav.triggerKeyDown(keyInput("ArrowDown"), { trigger }, keydown);
			expect(navigate).toHaveBeenLastCalledWith(2, "keyboard", keydown);
		});

		it("leaves keys other than the arrows to the platform, and every key while disabled", () => {
			const { nav, setOpen, state } = setup({ open: false });
			expect(nav.triggerKeyDown(keyInput("Enter"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: false,
			});
			state.props = { enabled: false };
			expect(nav.triggerKeyDown(keyInput("ArrowDown"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: false,
			});
			expect(setOpen).not.toHaveBeenCalled();
		});

		it("clears the highlight when the open trigger takes focus", () => {
			const { nav, navigate } = setup({ activeIndex: 2 });
			nav.triggerFocus(keydown);
			expect(navigate).toHaveBeenLastCalledWith(null, undefined, keydown);
		});

		it("keeps the highlight when a closed trigger takes focus", () => {
			const { nav, navigate } = setup({ open: false, activeIndex: 2 });
			nav.triggerFocus(keydown);
			expect(navigate).not.toHaveBeenCalled();
		});

		it.each([
			["a virtual click", (nav: ListNavigation) => nav.triggerMouse(true)],
			["a virtual press", (nav: ListNavigation) => nav.triggerPointer(true)],
		])("highlights the first item of an opening by %s", (_name, press) => {
			const { nav, state, navigate } = setup({ open: false, mounted: false });
			connect(nav);
			press(nav);
			openPopup(state);
			expect(navigate).toHaveBeenLastCalledWith(0, undefined, undefined);
		});

		it("highlights nothing on an opening by a plain pointer press", () => {
			const { nav, state, navigate } = setup({ open: false, mounted: false });
			connect(nav);
			nav.triggerMouse(true);
			nav.triggerPointer(false);
			nav.triggerMouse(false);
			openPopup(state);
			expect(navigate).not.toHaveBeenCalled();
		});
	});

	describe("the pointer", () => {
		it("highlights a hovered item, and clears it when the pointer leaves for no other item", () => {
			const { nav, navigate } = setup();
			nav.itemPointerMove(2, keydown);
			expect(navigate).toHaveBeenLastCalledWith(2, "pointer", keydown);
			expect(nav.itemPointerLeave({ touch: false, intoItem: true }, keydown)).toBe(null);
			expect(nav.itemPointerLeave({ touch: false, intoItem: false }, keydown)).toEqual({
				focus: "popup",
			});
			expect(navigate).toHaveBeenLastCalledWith(null, "pointer", keydown);
		});

		it("leaves the highlight on a touch", () => {
			const { nav, state } = setup();
			nav.itemPointerMove(2, keydown);
			expect(nav.itemPointerLeave({ touch: true, intoItem: false }, keydown)).toBe(null);
			expect(state.activeIndex).toBe(2);
		});

		it("doesn't highlight on hover when focusItemOnHover is off", () => {
			const { nav, navigate } = setup({ props: { focusItemOnHover: false } });
			nav.itemPointerMove(2, keydown);
			expect(nav.itemPointerLeave({ touch: false, intoItem: false }, keydown)).toBe(null);
			expect(navigate).not.toHaveBeenCalled();
		});

		it("highlights a focused item, and nothing while the popup is closed", () => {
			const { nav, navigate, state } = setup();
			nav.itemFocus(2, keydown);
			expect(navigate).toHaveBeenLastCalledWith(2, undefined, keydown);
			state.open = false;
			nav.itemFocus(0, keydown);
			expect(navigate).toHaveBeenCalledTimes(1);
		});

		it("doesn't clear the highlight after a key until the pointer moves over the popup", () => {
			const { nav, state } = setup({ activeIndex: 0 });
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			expect(nav.itemPointerLeave({ touch: false, intoItem: false }, keydown)).toBe(null);
			nav.popupPointerMove();
			expect(nav.itemPointerLeave({ touch: false, intoItem: false }, keydown)).toEqual({
				focus: "popup",
			});
			expect(state.activeIndex).toBe(null);
		});

		it("answers neither keys nor the pointer while disabled", () => {
			const { nav, navigate } = setup({ props: { enabled: false } });
			nav.itemPointerMove(2, keydown);
			nav.itemFocus(2, keydown);
			nav.triggerFocus(keydown);
			expect(nav.itemPointerLeave({ touch: false, intoItem: false }, keydown)).toBe(null);
			expect(navigate).not.toHaveBeenCalled();
		});
	});

	describe("lifetime", () => {
		it("starts an opening at the selected index and forgets the highlight on close", () => {
			const { nav, state, navigate } = setup({
				props: { selectedIndex: 2 },
				open: false,
				mounted: false,
			});
			connect(nav);
			openPopup(state);
			expect(navigate).toHaveBeenLastCalledWith(2, undefined, undefined);
			state.open = false;
			state.positioner = null;
			flushSync();
			expect(navigate).toHaveBeenLastCalledWith(null, undefined, undefined);
		});

		it("waits for the items before an opening's first highlight", () => {
			const { nav, state, navigate, scheduler } = setup({
				open: false,
				mounted: false,
				items: [],
			});
			connect(nav);
			nav.triggerMouse(true);
			openPopup(state);
			expect(navigate).not.toHaveBeenCalled();
			scheduler.runMicrotasks();
			scheduler.runFrames();
			expect(navigate).not.toHaveBeenCalled();
		});

		it("highlights the first item once it registers within a frame of the opening", () => {
			const { nav, state, navigate, scheduler, addItem } = setup({
				open: false,
				mounted: false,
				items: [],
			});
			connect(nav);
			nav.triggerMouse(true);
			openPopup(state);
			scheduler.runMicrotasks();
			addItem({ label: "late" });
			scheduler.runFrames();
			expect(navigate).toHaveBeenLastCalledWith(0, undefined, undefined);
		});

		it("keeps the selected item an opening reaches while its first highlight waits for the items", () => {
			const { nav, state, navigate, scheduler, addItem } = setup({
				open: false,
				mounted: false,
				items: [],
			});
			connect(nav);
			nav.triggerPointer(true);
			openPopup(state);
			for (const item of ITEMS) {
				addItem(item);
			}
			state.props = { selectedIndex: 2 };
			flushSync();
			expect(navigate).toHaveBeenLastCalledWith(2, undefined, undefined);
			scheduler.runMicrotasks();
			scheduler.runFrames();
			expect(navigate).toHaveBeenLastCalledWith(2, undefined, undefined);
		});

		it("drops the pending first highlight when the list goes", () => {
			const { nav, state, scheduler } = setup({ open: false, mounted: false, items: [] });
			const destroy = root(() => nav.connect());
			flushSync();
			nav.triggerMouse(true);
			openPopup(state);
			expect(scheduler.pending.microtasks).toBe(1);
			destroy();
			expect(scheduler.pending.microtasks).toBe(0);
		});

		it("follows nothing while disabled", () => {
			const { nav, state, navigate, focus } = setup({
				props: { selectedIndex: 2, enabled: false },
				open: false,
				mounted: false,
			});
			connect(nav);
			openPopup(state);
			state.activeIndex = 0;
			flushSync();
			expect(navigate).not.toHaveBeenCalled();
			expect(focus.focusItem).not.toHaveBeenCalled();
		});
	});

	describe("focus", () => {
		it("moves focus to the highlighted item, now after a key and on a frame otherwise", () => {
			const { nav, state, elements, scheduler, focus: view } = setup({ activeIndex: null });
			connect(nav);
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			flushSync();
			expect(view.focusItem).toHaveBeenLastCalledWith(elements[0], true);
			expect(view.scrollItem).toHaveBeenLastCalledWith(elements[0]);

			nav.popupPointerMove();
			state.activeIndex = null;
			flushSync();
			state.activeIndex = 2;
			flushSync();
			expect(view.focusItem).toHaveBeenLastCalledWith(elements[2], false);
			const scrolled = vi.mocked(view.scrollItem).mock.calls.length;
			scheduler.runFrames();
			// The pointer leads: the item isn't scrolled into view.
			expect(view.scrollItem).toHaveBeenCalledTimes(scrolled);
		});

		it("scrolls the selected item into view on an opening, even for the pointer", () => {
			const {
				nav,
				state,
				elements,
				scheduler,
				focus: view,
			} = setup({
				props: { selectedIndex: 2 },
				open: false,
				mounted: false,
			});
			connect(nav);
			openPopup(state);
			expect(view.focusItem).toHaveBeenLastCalledWith(elements[2], false);
			scheduler.runFrames();
			expect(view.scrollItem).toHaveBeenLastCalledWith(elements[2]);
		});

		it("focuses the highlighted item again when the platform applies a key's item target", () => {
			const { nav, state, elements, focus: view } = setup();
			connect(nav);
			state.activeIndex = 2;
			flushSync();
			nav.focusItem();
			expect(view.focusItem).toHaveBeenCalledTimes(2);
			expect(view.focusItem).toHaveBeenLastCalledWith(elements[2], false);
		});

		it("moves no focus to an index the list doesn't hold", () => {
			const { nav, state, focus: view } = setup();
			connect(nav);
			state.activeIndex = 7;
			flushSync();
			expect(view.focusItem).not.toHaveBeenCalled();
		});

		it("cancels the item focus it queued before queuing focus on another item", () => {
			const log: string[] = [];
			const { nav, state } = setup({
				items: [{ label: "One" }, { label: "Two" }],
				focus: {
					focusItem(item, sync) {
						const name = (item as unknown as { name: string }).name;
						log.push(`${sync ? "focus" : "queue"} ${name}`);
						return () => log.push(`cancel ${name}`);
					},
					scrollItem: () => {},
				},
			});
			connect(nav);
			state.activeIndex = 0;
			flushSync();
			state.activeIndex = 1;
			flushSync();

			expect(log).toEqual(["queue One", "cancel One", "queue Two"]);
		});

		it("drops the deferred focus when the list goes", () => {
			const { nav, state, scheduler } = setup();
			const destroy = root(() => nav.connect());
			flushSync();
			state.activeIndex = 2;
			flushSync();
			expect(scheduler.pending.frames).toBe(1);
			destroy();
			expect(scheduler.pending.frames).toBe(0);
		});
	});

	describe("options", () => {
		const THREE: ListItem[] = [{ label: "a" }, { label: "b" }, { label: "c" }];

		it("moves along a horizontal list with Left and Right, swapped in right-to-left text", () => {
			const { nav, navigate } = setup({
				props: { orientation: "horizontal" },
				activeIndex: 0,
				items: THREE,
			});
			expect(nav.popupKeyDown(keyInput("ArrowRight"), INSIDE, keydown)).toEqual({ stop: true });
			expect(navigate).toHaveBeenLastCalledWith(1, "keyboard", keydown);
			navigate.mockClear();
			expect(nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown)).toEqual({ stop: false });
			expect(navigate).not.toHaveBeenCalled();

			const rtl = setup({
				props: { orientation: "horizontal", rtl: true },
				activeIndex: 0,
				items: THREE,
			});
			rtl.nav.popupKeyDown(keyInput("ArrowLeft"), INSIDE, keydown);
			expect(rtl.navigate).toHaveBeenLastCalledWith(1, "keyboard", keydown);
		});

		it("steps over disabled items, wraps with loop, and reports the keyboard", () => {
			const { nav, navigate, state } = setup({
				props: { loop: true },
				activeIndex: 2,
				items: [{ label: "a" }, { label: "b", nativelyDisabled: true }, { label: "c" }],
			});
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(0, "keyboard", keydown);
			nav.popupKeyDown(keyInput("ArrowUp"), INSIDE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(2, "keyboard", keydown);
			state.activeIndex = 0;
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			// `b` is natively disabled: the step goes over it.
			expect(navigate).toHaveBeenLastCalledWith(2, "keyboard", keydown);
		});

		it("closes on Tab too with `closeOnTab`, and leaves Tab alone without it", () => {
			const { nav, setOpen } = setup({ props: { closeOnTab: true } });
			expect(nav.popupKeyDown(keyInput("Tab"), INSIDE, keydown)).toEqual({
				stop: true,
				focus: "anchor",
			});
			expect(setOpen).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.focusOut, event: keydown }),
			);

			const plain = setup();
			expect(plain.nav.popupKeyDown(keyInput("Tab"), INSIDE, keydown)).toEqual({ stop: false });
			expect(plain.setOpen).not.toHaveBeenCalled();
		});

		it("returns focus to the popup's return target instead of the anchor", () => {
			const target = element("return target");
			const { nav } = setup({ popup: { returnFocusTarget: target } });
			expect(nav.popupKeyDown(keyInput("Tab", { shiftKey: true }), INSIDE, keydown)).toEqual({
				stop: true,
				focus: { element: target },
			});
		});

		it("doesn't open on an arrow when the list opens only otherwise", () => {
			const { nav, state, setOpen, navigate } = setup({
				props: { openOnArrowKeyDown: false },
				open: false,
				mounted: false,
			});
			connect(nav);
			expect(nav.triggerKeyDown(keyInput("ArrowDown"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: false,
			});
			expect(setOpen).not.toHaveBeenCalled();
			// The arrow left no opening key: an opening by other means highlights nothing.
			openPopup(state);
			expect(navigate).not.toHaveBeenCalled();
		});
	});

	describe("a nested list", () => {
		const anchor = element("submenu trigger");

		it("opens with its parent's cross-axis key, and highlights its first item when open", () => {
			const { nav, setOpen, navigate, state } = setup({
				props: { nested: true },
				open: false,
				mounted: false,
			});
			expect(nav.triggerKeyDown(keyInput("ArrowDown"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: false,
			});
			expect(nav.triggerKeyDown(keyInput("ArrowRight"), TRIGGER_SOURCE, keydown)).toEqual({
				stop: true,
			});
			expect(setOpen).toHaveBeenCalledExactlyOnceWith(
				true,
				expect.objectContaining({ reason: REASONS.listNavigation, event: keydown, trigger }),
				{ eventType: "keydown" },
			);
			state.open = true;
			nav.triggerKeyDown(keyInput("ArrowRight"), TRIGGER_SOURCE, keydown);
			expect(navigate).toHaveBeenLastCalledWith(0, "keyboard", keydown);

			const rtl = setup({ props: { nested: true, rtl: true }, open: false, mounted: false });
			rtl.nav.triggerKeyDown(keyInput("ArrowLeft"), TRIGGER_SOURCE, keydown);
			expect(rtl.setOpen).toHaveBeenCalledOnce();
		});

		it("closes with its cross-axis key through the owner, and focus returns to the trigger", () => {
			const { nav, setOpen } = setup({ props: { nested: true }, popup: { anchorElement: anchor } });
			expect(nav.popupKeyDown(keyInput("ArrowLeft"), INSIDE, keydown)).toEqual({
				stop: true,
				focus: "anchor",
			});
			expect(setOpen).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.listNavigation, event: keydown }),
			);
		});

		it("hands its close key to the parent when it is the parent's main-axis key", () => {
			const item = element("next menubar item");
			const answers: (boolean | object)[] = [true, item, false];
			const handToParent = vi.fn(() => answers.shift()!);
			const { nav, setOpen } = setup({
				props: { nested: true, parentOrientation: "horizontal" },
				popup: { anchorElement: anchor, handToParent },
			});
			const close = () => nav.popupKeyDown(keyInput("ArrowLeft"), INSIDE, keydown);
			expect(close()).toEqual({ stop: false });
			expect(handToParent).toHaveBeenLastCalledWith(anchor, "ArrowLeft", keydown);
			expect(close()).toEqual({ stop: true, focus: { item } });
			expect(close()).toEqual({ stop: false, focus: "anchor" });
			expect(setOpen).toHaveBeenCalledTimes(3);
		});

		it("tells a closed nested list's platform to return focus to the parent", () => {
			const returnToParent = vi.fn();
			const { nav, state } = setup({
				props: { nested: true },
				focus: { ...recordingFocus(), returnToParent },
			});
			connect(nav);
			state.open = false;
			state.positioner = null;
			flushSync();
			expect(returnToParent).toHaveBeenCalledOnce();

			// After a key, the keyboard leads: focus stays where the key put it.
			openPopup(state);
			nav.popupKeyDown(keyInput("ArrowDown"), INSIDE, keydown);
			state.open = false;
			state.positioner = null;
			flushSync();
			expect(returnToParent).toHaveBeenCalledOnce();
		});
	});
});
