// ToastViewportInteraction on the fake platform: hover, keyboard focus, F6, the focus guards, the
// window's focus and touches, as the decisions Toast.Viewport's events lead to.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	ToastProviderStore,
	type ToastProviderStoreProps,
} from "../../../src/components/toast/toast-provider-store.svelte.js";
import { ToastViewportInteraction } from "../../../src/components/toast/toast-viewport-interaction.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

type MutableProps = {
	-readonly [K in keyof ToastProviderStoreProps]: ToastProviderStoreProps[K];
};

function setup(timeout = 1000) {
	const focus = vi.fn();
	const platform = createFakePlatform({ focus: { focus } });
	const props = $state<MutableProps>({ timeout, limit: 3 });
	const store = new ToastProviderStore(() => props, {
		platform,
		readFocus: () => ({ keyboardFocusInViewport: false }),
	});
	root(() => store.connect());
	flushSync();
	const intent = new ToastViewportInteraction({ provider: store });
	return { platform, store, intent, focus };
}

/** The toasts not closing. */
function toastsLeft(store: ToastProviderStore) {
	return store.toasts.filter((toast) => toast.transitionStatus !== "ending").length;
}

describe("ToastViewportInteraction", () => {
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
		intent.touchStarted();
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

	it("takes focus to the viewport on F6, remembering where it was", () => {
		const { store, intent, focus } = setup();
		const viewport = {};
		const button = {};
		store.setViewport(viewport);
		store.addToast({ id: "a" });

		intent.focusShortcut(button);

		expect(focus).toHaveBeenCalledWith(viewport, { preventScroll: true });
		expect(store.prevFocusElement).toBe(button);
		expect(store.focused).toBe(true);
	});

	it("leads focus from the viewport's guard to the first toast that can hold it", () => {
		const { store, intent, focus } = setup(0);
		const first = {};
		const limitedOut = {};
		store.addToast({ id: "old" });
		store.updateToastInternal("old", { ref: { current: limitedOut } });
		store.addToast({ id: "new" });
		store.updateToastInternal("new", { ref: { current: first } });
		store.closeToast("new");
		store.addToast({ id: "newest" });
		const newest = {};
		store.updateToastInternal("newest", { ref: { current: newest } });

		intent.focusGuardEntered(true);
		expect(focus).toHaveBeenLastCalledWith(newest);

		// The focus the guard moved isn't the user's: it doesn't expand the stack.
		intent.focusEntered(true);
		expect(store.focused).toBe(false);
	});

	it("sends focus from a guard back where it was when no toast can hold it", () => {
		const { store, intent, focus } = setup(0);
		const button = {};
		store.setPrevFocusElement(button);
		store.addToast({ id: "a" });

		intent.focusGuardEntered(false);

		expect(focus).toHaveBeenCalledWith(button, { preventScroll: true });
	});

	it("pauses while the window is blurred and resumes when it comes back without keyboard focus inside", () => {
		const { platform, store, intent } = setup();
		store.addToast({ id: "a" });

		intent.windowBlurred();
		expect(store.windowFocused).toBe(false);
		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);

		intent.windowFocused(true);
		platform.scheduler.advance(0);
		expect(store.windowFocused).toBe(true);
		platform.scheduler.advance(2000);
		expect(toastsLeft(store)).toBe(1);

		intent.windowBlurred();
		intent.windowFocused(false);
		platform.scheduler.advance(1000);
		expect(toastsLeft(store)).toBe(0);
	});

	it("drops a pending window focus update on disconnect", () => {
		const { platform, store, intent } = setup();
		intent.windowBlurred();
		intent.windowFocused(false);
		intent.disconnect();
		platform.scheduler.advance(10);
		expect(store.windowFocused).toBe(false);
	});
});
