// ToastProviderStore's focus moves on a fake element tree: focus a press put in a closing toast goes
// back where it was before the press, and the F6 origin is forgotten once focus has left.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	ToastProviderStore,
	type ToastProviderStoreProps,
} from "../../../src/components/toast/toast-provider-store.svelte.js";
import type { ToastFocusSource } from "../../../src/components/toast/toast-types.js";
import { ToastViewportInteraction } from "../../../src/components/toast/toast-viewport-interaction.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

function setup() {
	// The fake tree: each element's parent, and the element focus is on.
	const parents = new Map<object, object | null>();
	let active: object | null = null;
	let visible = false;
	/** An element named `name` (the spies' matchers compare by value) under `parent`. */
	const element = (name: string, parent: object | null): object => {
		const created = { name };
		parents.set(created, parent);
		return created;
	};
	/** Moves focus to `target`; `keyboard`: it shows as keyboard focus. */
	const focusOn = (target: object, keyboard: boolean) => {
		active = target;
		visible = keyboard;
	};
	const readFocus = (container: object | null): ToastFocusSource => {
		let inside = false;
		for (let node = active; node && !inside; node = parents.get(node) ?? null) {
			inside = node === container;
		}
		return { element: active, inside, visible };
	};
	const focus = vi.fn((target: object) => focusOn(target, true));
	const returnFocus = vi.fn((target: object) => focusOn(target, visible));

	const props = $state<ToastProviderStoreProps>({ timeout: 0, limit: 3 });
	const platform = createFakePlatform({ focus: { focus } });
	const store = new ToastProviderStore(() => props, { platform, readFocus, returnFocus });
	root(() => store.connect());
	flushSync();
	const intent = new ToastViewportInteraction({ provider: store });

	const page = element("page", null);
	const viewport = element("viewport", page);
	const button = element("button", page);
	store.setViewport(viewport);
	/** Adds the toast `id` with its element. */
	const add = (id: string): object => {
		const toast = element(id, viewport);
		store.addToast({ id });
		store.updateToastInternal(id, { ref: { current: toast } });
		return toast;
	};
	return { store, intent, focus, returnFocus, focusOn, add, page, viewport, button };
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
			const { store, intent, returnFocus, focusOn, add, button, page } = setup();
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
			const { store, returnFocus, focusOn, viewport, button } = setup();
			store.setPrevFocusElement(button);
			focusOn(viewport, true);

			expect(store.restoreFocusToPrevElement()).toBe(true);

			expect(returnFocus).toHaveBeenCalledWith(button);
			expect(store.prevFocusElement).toBe(null);
		});

		it("keeps the origin while focus can't leave the viewport", () => {
			const { store, returnFocus, focusOn, viewport, button } = setup();
			store.setPrevFocusElement(button);
			focusOn(viewport, true);
			returnFocus.mockImplementation(() => {});

			expect(store.restoreFocusToPrevElement()).toBe(false);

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
