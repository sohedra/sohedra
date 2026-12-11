// ViewportActivity on the fake platform: hover, keyboard focus, F6, the focus guards, the
// window's focus and touches, as the decisions Toast.Viewport's events lead to.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ToastProviderStore } from "../../../src/components/toast/toast-provider-store.svelte.js";
import type { ToastProviderStoreProps } from "../../../src/components/toast/toast-types.js";
import { ViewportActivity } from "../../../src/components/toast/toast-viewport-activity.svelte.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, focusApp } from "../../kit/kit-fake-platform.js";

type MutableProps = {
	-readonly [K in keyof ToastProviderStoreProps]: ToastProviderStoreProps[K];
};

function setup(timeout = 1000) {
	const focus = vi.fn();
	const platform = createFakePlatform({ focus: { focus } });
	const props = $state<MutableProps>({ timeout, limit: 3 });
	const store = new ToastProviderStore(() => props, {
		platform,
		returnFocus: (element) => {
			platform.focus.focus(element, { preventScroll: true });
			return true;
		},
	});
	root(() => store.connect());
	flushSync();
	const intent = new ViewportActivity({ provider: store, platform });
	return { platform, store, intent, focus };
}

/** The toasts not closing. */
function toastsLeft(store: ToastProviderStore) {
	return store.toasts.filter((toast) => toast.transitionStatus !== "ending").length;
}

describe("ViewportActivity", () => {
	it("expands on pointer enter and pauses the timers until the pointer leaves", () => {
		const { platform, store, intent } = setup();
		store.addToast({ id: "a" });

		intent.pointerEntered();
		expect(store.expanded).toBe(true);
		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);

		intent.pointerLeft();
		expect(store.expanded).toBe(false);
		platform.scheduler.advance(1000);
		expect(toastsLeft(store)).toBe(0);
	});

	it("holds a pointer leave while a toast animates out or a touch is down", () => {
		const { store, intent } = setup(0);
		store.addToast({ id: "a" });
		store.addToast({ id: "b" });

		intent.pointerEntered();
		store.closeToast("b");
		intent.pointerLeft();
		expect(store.expanded).toBe(true);
		store.removeToast("b");
		intent.endingToastsChanged();
		expect(store.expanded).toBe(false);

		intent.pointerEntered();
		intent.pointerPressed(true);
		intent.pointerLeft();
		expect(store.expanded).toBe(true);
		intent.touchEnded();
		expect(store.expanded).toBe(false);
	});

	it("expands for keyboard focus only, and collapses when focus leaves the viewport", () => {
		const { store, intent } = setup();
		store.addToast({ id: "a" });

		intent.focusEntered(false);
		expect(store.focused).toBe(false);

		intent.focusEntered(true);
		expect(store.focused).toBe(true);

		intent.focusLeft(true);
		expect(store.focused).toBe(true);
		intent.focusLeft(false);
		expect(store.focused).toBe(false);
	});

	it("takes keyboard focus to the viewport on F6, remembering where it was", () => {
		const { store, intent, focus } = setup();
		const viewport = { name: "viewport" };
		const button = { name: "button" };
		store.setViewport(viewport);
		store.addToast({ id: "a" });

		intent.focusShortcut(button);

		expect(focus).toHaveBeenCalledWith(viewport, { preventScroll: true, focusVisible: true });
		expect(store.prevFocusElement).toBe(button);
		// The stack expands with the keyboard focus that arrives, not with the key itself.
		expect(store.focused).toBe(false);
		intent.focusEntered(true);
		expect(store.focused).toBe(true);
	});

	it("leaves the stack collapsed and running when F6's focus doesn't arrive", () => {
		const { platform, store, intent } = setup();
		store.setViewport({});
		store.addToast({ id: "a" });

		intent.focusShortcut({});

		expect(store.expanded).toBe(false);
		platform.scheduler.advance(1000);
		expect(toastsLeft(store)).toBe(0);
	});

	it("leads focus from the viewport's guard to the first toast that can hold it", () => {
		const { store, intent, focus } = setup(0);
		const first = { name: "first" };
		const limitedOut = { name: "limitedOut" };
		store.addToast({ id: "old" });
		store.updateToastInternal("old", { ref: { current: limitedOut } });
		store.addToast({ id: "new" });
		store.updateToastInternal("new", { ref: { current: first } });
		store.closeToast("new");
		store.addToast({ id: "newest" });
		const newest = { name: "newest" };
		store.updateToastInternal("newest", { ref: { current: newest } });

		intent.focusGuardEntered(true);
		expect(focus).toHaveBeenLastCalledWith(newest);

		// Tab reached the guard, so the toast's focus is keyboard focus: it expands the stack.
		intent.focusEntered(true);
		expect(store.focused).toBe(true);
	});

	it("sends focus from a guard back where it was when no toast can hold it", () => {
		const { store, intent, focus } = setup(0);
		const button = { name: "button" };
		store.setPrevFocusElement(button);
		store.addToast({ id: "a" });

		intent.focusGuardEntered(false);

		expect(focus).toHaveBeenCalledWith(button, { preventScroll: true });
	});

	it("follows the window's focus as the platform reports it, once connected", () => {
		const { platform, store, intent } = setup();
		root(() => intent.connect());
		flushSync();
		store.addToast({ id: "a" });

		focusApp(platform, false);
		platform.scheduler.runMicrotasks();
		flushSync();
		expect(store.windowFocused).toBe(false);
		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);

		focusApp(platform, true);
		platform.scheduler.runMicrotasks();
		flushSync();
		platform.scheduler.advance(0);
		expect(store.windowFocused).toBe(true);
	});

	it("holds the timers of a viewport that connects while the window is in the background", () => {
		const { platform, store, intent } = setup();
		focusApp(platform, false);
		platform.scheduler.runMicrotasks();
		root(() => intent.connect());
		flushSync();
		store.addToast({ id: "a" });

		platform.scheduler.advance(10000);

		expect(store.windowFocused).toBe(false);
		expect(toastsLeft(store)).toBe(1);
	});

	it("pauses while the window is blurred and resumes a task after it comes back", () => {
		const { platform, store, intent } = setup();
		store.addToast({ id: "a" });

		intent.windowBlurred();
		expect(store.windowFocused).toBe(false);
		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);

		intent.windowFocused();
		expect(store.windowFocused).toBe(false);
		platform.scheduler.advance(0);
		expect(store.windowFocused).toBe(true);
		platform.scheduler.advance(1000);
		expect(toastsLeft(store)).toBe(0);
	});

	it("keeps the timers paused when the window comes back while keyboard focus is inside", () => {
		const { platform, store, intent } = setup();
		store.addToast({ id: "a" });
		intent.focusEntered(true);

		intent.windowBlurred();
		intent.windowFocused();
		platform.scheduler.advance(0);

		expect(store.windowFocused).toBe(true);
		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);
	});

	it("keeps the timers paused when the window comes back while the pointer is over the stack", () => {
		const { platform, store, intent } = setup();
		store.addToast({ id: "a" });
		intent.pointerEntered();

		intent.windowBlurred();
		intent.windowFocused();
		platform.scheduler.advance(0);

		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);
	});

	it("runs the timer of a toast added between the window's return and its settling", () => {
		const { platform, store, intent } = setup();

		intent.windowBlurred();
		intent.windowFocused();
		store.addToast({ id: "a" });
		platform.scheduler.advance(0);

		platform.scheduler.advance(1000);
		expect(toastsLeft(store)).toBe(0);
	});

	it("stays blurred when the window blurs again before its return settles", () => {
		const { platform, store, intent } = setup();
		store.addToast({ id: "a" });

		intent.windowBlurred();
		intent.windowFocused();
		intent.windowBlurred();
		platform.scheduler.advance(0);

		expect(store.windowFocused).toBe(false);
		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);
	});

	it("drops a pending window focus update when the viewport goes", () => {
		const { platform, store, intent } = setup();
		const destroy = root(() => intent.connect());
		flushSync();
		intent.windowBlurred();
		intent.windowFocused();
		destroy();
		platform.scheduler.advance(10);
		expect(store.windowFocused).toBe(false);
	});
});
