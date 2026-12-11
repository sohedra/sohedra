// ToastProviderStore's focus moves on a fake element tree: focus a press put in a closing toast goes
// back where it was before the press, and the F6 origin is forgotten once focus has left.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ToastProviderStore } from "../../../src/components/toast/toast-provider-store.svelte.js";
import type { ToastProviderStoreProps } from "../../../src/components/toast/toast-types.js";
import { ViewportActivity } from "../../../src/components/toast/toast-viewport-activity.svelte.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createFakePlatform,
	fakeElement,
	leaveFocus,
	moveFocus,
} from "../../kit/kit-fake-platform.js";

/** `settleWait`: the platform can't say where focus went on a blur (`FocusMirrorDeps`). */
function setup(settleWait?: number) {
	/** The user moves focus to `target`; `keyboard`: it shows as keyboard focus. */
	const focusOn = (target: object, keyboard: boolean) => {
		moveFocus(platform, target, { visible: keyboard });
		platform.scheduler.runMicrotasks();
	};
	const focus = vi.fn((target: object) => moveFocus(platform, target));
	const returnFocus = vi.fn((target: object) => {
		moveFocus(platform, target, { visible: platform.focus.record.visible });
		return true;
	});

	const props = $state<ToastProviderStoreProps>({ timeout: 0, limit: 3 });
	const platform = createFakePlatform({ focus: { focus }, settleWait });
	const store = new ToastProviderStore(() => props, { platform, returnFocus });
	root(() => store.connect());
	flushSync();
	const intent = new ViewportActivity({ provider: store, platform });

	const page = fakeElement("page");
	const viewport = fakeElement("viewport", page);
	const button = fakeElement("button", page);
	store.setViewport(viewport);
	/** Adds the toast `id` with its element. */
	const add = (id: string): object => {
		const toast = fakeElement(id, viewport);
		store.addToast({ id });
		store.updateToastInternal(id, { ref: { current: toast } });
		return toast;
	};
	/** The platform has reported every focus move, and the effects ran. */
	const settle = () => {
		platform.scheduler.runMicrotasks();
		flushSync();
	};
	return {
		store,
		intent,
		focus,
		returnFocus,
		focusOn,
		settle,
		add,
		page,
		viewport,
		button,
		platform,
	};
}

describe("ToastProviderStore focus", () => {
	describe("closing a toast a press focused", () => {
		it("returns focus to the element focused before the press", () => {
			const { store, intent, returnFocus, focusOn, add, button } = setup();
			const toast = add("a");
			focusOn(button, true);

			intent.pointerPressed(false);
			focusOn(toast, false);
			store.closeToast("a");

			expect(returnFocus).toHaveBeenCalledTimes(1);
			expect(returnFocus).toHaveBeenCalledWith(button);
		});

		it("leaves focus in a pressed toast while another toast closes", () => {
			const { store, intent, focus, returnFocus, focusOn, add, button } = setup();
			const pressed = add("a");
			add("b");
			focusOn(button, true);
			intent.pointerPressed(false);
			focusOn(pressed, false);

			store.closeToast("b");
			expect(focus).not.toHaveBeenCalled();
			expect(returnFocus).not.toHaveBeenCalled();

			store.closeToast("a");
			expect(returnFocus).toHaveBeenCalledWith(button);
		});

		it("returns focus to the element focused before the press when every toast closes", () => {
			const { store, intent, returnFocus, focusOn, add, button } = setup();
			add("a");
			const pressed = add("b");
			focusOn(button, false);
			intent.pointerPressed(false);
			focusOn(pressed, false);

			store.closeToast();

			expect(returnFocus).toHaveBeenCalledWith(button);
		});

		it("returns focus to the F6 origin when the press came under keyboard focus inside", () => {
			const { store, intent, returnFocus, focusOn, settle, add, button, page } = setup();
			const toast = add("a");
			focusOn(page, false);
			intent.pointerPressed(false);
			store.setPrevFocusElement(button);
			focusOn(toast, true);

			// Keyboard focus inside: the earlier press's origin is stale.
			intent.pointerPressed(false);
			focusOn(toast, false);
			store.closeToast("a");

			expect(returnFocus).toHaveBeenCalledTimes(1);
			expect(returnFocus).toHaveBeenCalledWith(button);
			settle();
			expect(store.prevFocusElement).toBe(null);
		});

		it("leaves focus alone when it is outside the viewport", () => {
			const { store, focus, returnFocus, focusOn, add, button } = setup();
			add("a");
			store.setPrevFocusElement(button);
			focusOn(button, false);

			store.closeToast("a");

			expect(focus).not.toHaveBeenCalled();
			expect(returnFocus).not.toHaveBeenCalled();
		});
	});

	describe("returning focus to the F6 origin", () => {
		it("forgets the origin once focus has left the viewport", () => {
			const { store, returnFocus, focusOn, settle, viewport, button } = setup();
			store.setPrevFocusElement(button);
			focusOn(viewport, true);

			expect(store.restoreFocusToPrevElement()).toBe(true);

			expect(returnFocus).toHaveBeenCalledWith(button);
			settle();
			expect(store.prevFocusElement).toBe(null);
		});

		it("forgets the origin once a host that moves focus late reports it outside", () => {
			const { store, returnFocus, focusOn, settle, viewport, button, platform } = setup(50);
			store.setPrevFocusElement(button);
			focusOn(viewport, true);
			returnFocus.mockImplementation(() => {
				leaveFocus(platform);
				return true;
			});

			expect(store.restoreFocusToPrevElement()).toBe(true);
			settle();
			expect(store.prevFocusElement).toBe(button);

			moveFocus(platform, button);
			settle();
			expect(store.prevFocusElement).toBe(null);
		});

		it("keeps the origin while focus can't leave the viewport", () => {
			const { store, returnFocus, focusOn, settle, viewport, button } = setup();
			store.setPrevFocusElement(button);
			focusOn(viewport, true);
			returnFocus.mockImplementation(() => false);

			expect(store.restoreFocusToPrevElement()).toBe(false);
			settle();

			expect(store.prevFocusElement).toBe(button);
		});

		it("acts on F6 or Shift+Tab on the viewport only after F6 took focus there", () => {
			const { intent, returnFocus, focusOn, add, viewport, button } = setup();
			add("a");
			focusOn(viewport, true);

			expect(intent.returnKeyPressed()).toBe(false);
			expect(returnFocus).not.toHaveBeenCalled();

			intent.focusShortcut(button);
			expect(intent.returnKeyPressed()).toBe(true);
			expect(returnFocus).toHaveBeenCalledWith(button);
		});
	});
});
