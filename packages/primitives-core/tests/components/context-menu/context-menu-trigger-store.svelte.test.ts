// ContextMenuTriggerStore: a right click opens the menu at the pointer, a single-finger long press
// at the fingertip; the release that ends the opening gesture keeps the menu open, a late release
// outside the menu tree cancels the opening once, and no timer outlives the trigger.

import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import {
	CONTEXT_MENU_LONG_PRESS_DELAY,
	ContextMenuTriggerStore,
} from "../../../src/components/context-menu/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createFakePlatform, fakeElement } from "../../kit/kit-fake-platform.js";

const POSITIONER = fakeElement("positioner");
const outside = { target: fakeElement("outside"), rootOwnerId: null };
const event = { type: "mouseup" } as never;
const details = { reason: REASONS.triggerPress } as never;

function setup(disabled = false) {
	const { scheduler, tree } = createFakePlatform();
	const setOpen = vi.fn(() => true);
	const popup = $state({ open: false });
	const menu = {
		popup: {
			get open() {
				return popup.open;
			},
			positionerElement: POSITIONER,
			setOpen,
		},
		disabled,
		rootId: "root",
		pressGesture: { allow: vi.fn(), reset: vi.fn() },
		closeTree: vi.fn(),
	};
	const contextMenu = { openAt: vi.fn() };
	const store = new ContextMenuTriggerStore({ menu, contextMenu, scheduler, tree });
	const cleanup = $effect.root(() => store.connect());
	onTestFinished(cleanup);
	flushSync();
	return { scheduler, popup, menu, contextMenu, store, cleanup };
}

describe("ContextMenuTriggerStore", () => {
	it("opens at the pointer on a right click, and lets a release pick an item", () => {
		const { menu, contextMenu, store } = setup();
		expect(store.rightClicked({ x: 3, y: 4 }, details, { keyboardClick: true })).toBe(true);
		expect(menu.pressGesture.allow).toHaveBeenCalledOnce();
		expect(contextMenu.openAt).toHaveBeenCalledWith({ x: 3, y: 4 }, false);
		expect(menu.popup.setOpen).toHaveBeenCalledWith(true, details, { keyboardClick: true });
	});

	it("does nothing on a right click while disabled", () => {
		const { menu, contextMenu, store } = setup(true);
		expect(store.rightClicked({ x: 3, y: 4 }, details, {})).toBe(false);
		expect(menu.pressGesture.allow).not.toHaveBeenCalled();
		expect(contextMenu.openAt).not.toHaveBeenCalled();
	});

	it("keeps the menu open on a release within the opening gesture", () => {
		const { scheduler, menu, store } = setup();
		store.open({ x: 0, y: 0 }, false, details, {});
		scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY - 1);
		expect(store.released(outside, event)).toBe(false);
		expect(menu.pressGesture.reset).toHaveBeenCalledOnce();
		expect(menu.closeTree).not.toHaveBeenCalled();
	});

	it("cancels the opening on a late release outside the menu tree, once", () => {
		const { scheduler, menu, store } = setup();
		store.open({ x: 0, y: 0 }, false, details, {});
		scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
		expect(store.released(outside, event)).toBe(true);
		expect(store.released(outside, event)).toBe(false);
		expect(menu.closeTree).toHaveBeenCalledExactlyOnceWith(REASONS.cancelOpen, event);
	});

	it("keeps the menu open on a late release in its positioner or its tree", () => {
		const { scheduler, menu, store } = setup();
		store.open({ x: 0, y: 0 }, false, details, {});
		scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
		expect(
			store.released({ target: fakeElement("item", POSITIONER), rootOwnerId: null }, event),
		).toBe(false);
		store.open({ x: 0, y: 0 }, false, details, {});
		scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
		expect(store.released({ target: null, rootOwnerId: "root" }, event)).toBe(false);
		expect(menu.closeTree).not.toHaveBeenCalled();
	});

	it("follows the menu's open state", () => {
		const { popup, store } = setup();
		expect(store.state).toEqual({ open: false });
		popup.open = true;
		expect(store.state).toEqual({ open: true });
	});

	it("leaves no timer behind when the trigger goes", () => {
		const { scheduler, store, cleanup } = setup();
		store.open({ x: 0, y: 0 }, false, details, {});
		store.touchStarted({ x: 0, y: 0 }, 1, () => {});
		cleanup();
		expect(scheduler.pending.timeouts).toBe(0);
	});

	describe("a long press", () => {
		it("fires once where a single finger rested long enough", () => {
			const { scheduler, menu, store } = setup();
			const fire = vi.fn();
			store.touchStarted({ x: 5, y: 6 }, 1, fire);
			expect(menu.pressGesture.reset).toHaveBeenCalledOnce();
			expect(store.longPress.pending).toBe(true);
			scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY - 1);
			expect(fire).not.toHaveBeenCalled();
			store.longPress.move({ x: 15, y: 16 }, 1);
			scheduler.advance(1);
			expect(fire).toHaveBeenCalledExactlyOnceWith({ x: 5, y: 6 });
			expect(store.longPress.pending).toBe(false);
		});

		it("is canceled by a move past 10 pixels on either axis", () => {
			const { scheduler, store } = setup();
			const fire = vi.fn();
			store.touchStarted({ x: 0, y: 0 }, 1, fire);
			store.longPress.move({ x: 0, y: 11 }, 1);
			scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
			store.touchStarted({ x: 0, y: 0 }, 1, fire);
			store.longPress.move({ x: -11, y: 0 }, 1);
			scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
			expect(fire).not.toHaveBeenCalled();
		});

		it("is canceled by a second finger, as it starts or as it moves", () => {
			const { scheduler, store } = setup();
			const fire = vi.fn();
			store.touchStarted({ x: 0, y: 0 }, 2, fire);
			expect(store.longPress.pending).toBe(false);
			store.touchStarted({ x: 0, y: 0 }, 1, fire);
			store.longPress.move({ x: 0, y: 0 }, 2);
			scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
			expect(fire).not.toHaveBeenCalled();
		});

		it("is canceled when the touch ends", () => {
			const { scheduler, store } = setup();
			const fire = vi.fn();
			store.touchStarted({ x: 0, y: 0 }, 1, fire);
			store.longPress.cancel();
			scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
			expect(fire).not.toHaveBeenCalled();
		});

		it("doesn't start, and cancels a pending one, while the menu is disabled", () => {
			const { scheduler, menu, store } = setup();
			const fire = vi.fn();
			store.touchStarted({ x: 0, y: 0 }, 1, fire);
			menu.disabled = true;
			store.touchStarted({ x: 0, y: 0 }, 1, fire);
			expect(store.longPress.pending).toBe(false);
			scheduler.advance(CONTEXT_MENU_LONG_PRESS_DELAY);
			expect(fire).not.toHaveBeenCalled();
			expect(menu.pressGesture.reset).toHaveBeenCalledOnce();
		});
	});
});
