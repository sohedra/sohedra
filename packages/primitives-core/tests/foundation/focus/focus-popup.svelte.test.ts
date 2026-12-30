// PopupFocus on a popover: into it as it opens, out of it, lost inside it, and back as it closes.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { PopupFocus, type PopupFocusProps } from "../../../src/foundation/focus/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import type { PopupNodeView } from "../../../src/foundation/popup-base/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createFakePlatform,
	type FakeElement,
	fakeElement,
	moveFocus,
} from "../../kit/kit-fake-platform.js";
import { createPopover, type PopoverProps } from "../../kit/kit-popover.svelte.js";

const isFake = (value: unknown): value is FakeElement =>
	typeof value === "object" && value !== null && "name" in value;

const TRIGGER = { payload: undefined, disabled: false, openOnHover: false, closeDelay: 0 };

/** A popover with a trigger, `first` and `second` in its popup, and something else in the app; or one in `around`. */
function setup(
	focus: Partial<PopupFocusProps> = {},
	props: Partial<PopoverProps> = {},
	around?: { platform: ReturnType<typeof createFakePlatform>; popup: FakeElement },
	whenLeft?: (run: () => void) => void,
) {
	const trigger = fakeElement("trigger");
	const popup = fakeElement("popup", around?.popup);
	const inside = { first: fakeElement("first", popup), second: fakeElement("second", popup) };
	const elsewhere = fakeElement("elsewhere");
	const gone = new Set<object>();
	const { store } = createPopover(props);
	const focused = vi.fn<(element: object) => void>();
	const own = createFakePlatform({
		focusDelivery: "now",
		events: { none: () => undefined as never },
		focus: {
			focus(target) {
				focused(target);
				moveFocus(own, target);
			},
		},
	});
	const platform = around?.platform ?? own;
	const popupFocus = new PopupFocus(
		() => ({ initialFocus: undefined, finalFocus: undefined, ...focus }),
		{
			popup: store.popup,
			platform,
			facts: {
				firstStop: () => inside.first,
				elementOf: (value) => (isFake(value) ? value : null),
				isAttached: (element) => !gone.has(element),
				inputOf: () => "keyboard",
				whenShown: platform.scheduler.microtask,
				whenHidden: platform.scheduler.microtask,
				...(whenLeft && { whenLeft }),
			},
		},
	);
	root(() => popupFocus.connect());
	/** Runs what a change left: the effects, core's microtasks and the wait for the first stop. */
	const settle = async () => {
		flushSync();
		platform.scheduler.runMicrotasks();
		await Promise.resolve();
		await Promise.resolve();
		flushSync();
		platform.scheduler.runMicrotasks();
	};
	store.popup.registerTrigger("trigger", trigger, TRIGGER);
	const open = async () => {
		moveFocus(platform, trigger);
		store.popup.setOpenMethod("keyboard");
		store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click", trigger));
		store.popup.setPopupElement(popup);
		await settle();
	};
	/** The app opens it, with focus on something of its own. */
	const openByCode = async () => {
		moveFocus(platform, elsewhere);
		store.popup.setOpen(true, changeDetails(REASONS.imperativeAction, "none"));
		store.popup.setPopupElement(popup);
		await settle();
	};
	const close = async (reason: string = REASONS.escapeKey) => {
		store.popup.setOpen(false, changeDetails(reason, "keydown"));
		await settle();
	};
	const move = async (to: object | null) => {
		moveFocus(platform, to);
		await settle();
	};
	const at = () => platform.focus.record.element;
	return {
		store,
		platform,
		settle,
		trigger,
		popup,
		...inside,
		elsewhere,
		gone,
		focused,
		open,
		openByCode,
		close,
		move,
		at,
	};
}

describe("PopupFocus", () => {
	it("goes to the first element that takes focus, and back to the trigger", async () => {
		const popover = setup();
		await popover.open();
		expect(popover.at()).toBe(popover.first);
		await popover.close();
		expect(popover.at()).toBe(popover.trigger);
	});

	it("goes where `initialFocus` and `finalFocus` say, which are told the input", async () => {
		const initialFocus = vi.fn();
		const finalFocus = vi.fn();
		const popover = setup({ initialFocus, finalFocus });
		initialFocus.mockReturnValue(popover.second);
		finalFocus.mockReturnValue(popover.elsewhere);
		await popover.open();
		expect(popover.at()).toBe(popover.second);
		expect(initialFocus).toHaveBeenCalledExactlyOnceWith("keyboard");
		await popover.close();
		expect(popover.at()).toBe(popover.elsewhere);
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith("keyboard");
	});

	it("moves nothing for `false`, or into a popup that has focus already", async () => {
		const still = setup({ initialFocus: false, finalFocus: false });
		await still.open();
		await still.move(still.second);
		await still.close();
		expect(still.focused).not.toHaveBeenCalled();
	});

	it("closes when focus leaves it, and leaves focus there", async () => {
		const popover = setup();
		await popover.open();
		await popover.move(popover.second);
		expect(popover.store.popup.open).toBe(true);
		await popover.move(popover.elsewhere);
		expect(popover.store.popup.open).toBe(false);
		expect(popover.store.popup.openChangeReason).toBe(REASONS.focusOut);
		expect(popover.at()).toBe(popover.elsewhere);
	});

	it("waits with that for the press that moved it, which may close it or give it focus back", async () => {
		let answer = () => {};
		const onOpenChange = vi.fn();
		const popover = setup({}, { onOpenChange }, undefined, (run) => (answer = run));
		await popover.open();
		onOpenChange.mockClear();
		await popover.move(popover.elsewhere);
		await popover.move(popover.first);
		answer();
		expect([popover.store.popup.open, onOpenChange.mock.calls]).toEqual([true, []]);
		await popover.move(popover.elsewhere);
		expect(popover.store.popup.open).toBe(true);
		answer();
		answer();
		expect(popover.store.popup.open).toBe(false);
		expect(onOpenChange).toHaveBeenCalledTimes(1);
	});

	it("stays open when focus goes back to its trigger, or was never in it", async () => {
		const popover = setup();
		await popover.open();
		await popover.move(popover.trigger);
		expect(popover.store.popup.open).toBe(true);
		const unfocused = setup({ initialFocus: false });
		await unfocused.openByCode();
		await unfocused.move(fakeElement("another"));
		expect(unfocused.store.popup.open).toBe(true);
	});

	it("takes focus itself when the focused element inside goes away", async () => {
		const popover = setup();
		await popover.open();
		popover.gone.add(popover.first);
		await popover.move(null);
		expect(popover.at()).toBe(popover.popup);
		await popover.move(popover.second);
		await popover.move(null);
		expect(popover.at()).toBeNull();
	});

	it("returns to what had focus before a popup that code opened", async () => {
		const popover = setup();
		await popover.openByCode();
		expect(popover.at()).toBe(popover.first);
		await popover.close();
		expect(popover.at()).toBe(popover.elsewhere);
	});

	it("returns to the trigger the popup moved to, or got after it opened", async () => {
		const popover = setup();
		await popover.openByCode();
		const late = fakeElement("late trigger");
		popover.store.popup.setOpenMethod("keyboard");
		popover.store.popup.registerTrigger("late", late, TRIGGER);
		popover.store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click", late));
		await popover.settle();
		await popover.close();
		expect(popover.at()).toBe(late);
	});

	it("takes `finalFocus={null}`, an element that isn't there, for no choice", async () => {
		const popover = setup({ finalFocus: null });
		await popover.open();
		popover.store.popup.setOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
		moveFocus(popover.platform, popover.elsewhere);
		await popover.settle();
		expect(popover.at()).toBe(popover.elsewhere);
	});

	it("goes to what had focus before an earlier popup, once its own trigger is gone", async () => {
		const popover = setup();
		await popover.openByCode();
		await popover.close();
		await popover.open();
		popover.gone.add(popover.trigger);
		await popover.close();
		expect(popover.at()).toBe(popover.elsewhere);
	});

	it("leaves the return to a popup around it that closes with it", async () => {
		const popover = setup();
		const { popup } = popover.store;
		const outer = { open: true };
		// Only whether it is open is read here.
		popup.tree!.addNode({ id: "outer", parentId: null, context: outer as PopupNodeView });
		popup.joinPopupTree("inner", "outer");
		await popover.open();
		await popover.close();
		expect(popover.at()).toBe(popover.trigger);
		await popover.open();
		outer.open = false;
		await popover.close();
		expect(popover.at()).toBe(popover.first);
		// One that was closed before it opened has no part in it.
		await popover.open();
		await popover.close();
		expect(popover.at()).toBe(popover.trigger);
	});

	it("returns although a popup around it took the focus in the meantime", async () => {
		const popover = setup();
		const { popup } = popover.store;
		const outer = { open: true, popupElement: fakeElement("outer popup") };
		// Only these are read here.
		popup.tree!.addNode({
			id: "outer",
			parentId: null,
			context: outer as unknown as PopupNodeView,
		});
		popup.joinPopupTree("inner", "outer");
		await popover.open();
		popup.setOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
		flushSync();
		moveFocus(popover.platform, outer.popupElement);
		await popover.settle();
		expect(popover.at()).toBe(popover.trigger);
	});

	it("leaves focus where it moved on to, unless `finalFocus` is the app's own element", async () => {
		const target = fakeElement("target");
		for (const explicitFinalFocus of [undefined, false]) {
			const popover = setup({ finalFocus: target, explicitFinalFocus });
			await popover.open();
			popover.store.popup.setOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			flushSync();
			moveFocus(popover.platform, popover.elsewhere);
			await popover.settle();
			expect(popover.at()).toBe(explicitFinalFocus === false ? popover.elsewhere : target);
		}
	});

	it("doesn't ask again for the focus that its target has as it closes", async () => {
		const popover = setup();
		await popover.open();
		await popover.move(popover.trigger);
		popover.focused.mockClear();
		await popover.close();
		expect(popover.focused).not.toHaveBeenCalled();
	});

	it("returns to nothing that only a popup in it had", async () => {
		const dialog = setup();
		await dialog.openByCode();
		const inner = setup({}, {}, dialog);
		moveFocus(dialog.platform, dialog.first);
		inner.store.popup.setOpen(true, changeDetails(REASONS.imperativeAction, "none"));
		inner.store.popup.setPopupElement(inner.popup);
		await inner.settle();
		await inner.close();
		dialog.gone.add(dialog.elsewhere);
		await dialog.move(dialog.second);
		dialog.focused.mockClear();
		await dialog.close();
		expect(dialog.focused).not.toHaveBeenCalled();
	});

	it("drops a return that is due when the popup opens again, or focus moved on", async () => {
		const popover = setup({ initialFocus: false });
		await popover.open();
		await popover.move(popover.first);
		popover.store.popup.setOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
		flushSync();
		popover.store.popup.setOpen(true, changeDetails(REASONS.imperativeAction, "none"));
		await popover.settle();
		expect(popover.at()).toBe(popover.first);
		popover.store.popup.setOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
		flushSync();
		moveFocus(popover.platform, popover.elsewhere);
		await popover.settle();
		expect(popover.at()).toBe(popover.elsewhere);
	});
});
