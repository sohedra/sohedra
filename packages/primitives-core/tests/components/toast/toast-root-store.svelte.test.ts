// ToastRootStore on the fake platform: which swipe directions a toast takes, what a press and the
// start of a swipe do to the stack, and when a high-priority toast is hidden.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { ToastRootStore } from "../../../src/components/toast/toast-root-store.svelte.js";
import {
	ToastStore,
	type ToastStoreProps,
} from "../../../src/components/toast/toast-store.svelte.js";
import type { SwipeDirection } from "../../../src/foundation/gesture/index.js";
import { root as inEffectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

type MutableProps = { -readonly [K in keyof ToastStoreProps]: ToastStoreProps[K] };

function setup(timeout = 1000) {
	const platform = createFakePlatform();
	const props = $state<MutableProps>({ timeout, limit: 3 });
	const store = new ToastStore(() => props, { platform });
	inEffectRoot(() => store.connect());
	flushSync();
	return { platform, store };
}

describe("ToastRootStore", () => {
	function setupRoot(swipeDirection: SwipeDirection | SwipeDirection[], anchored = false) {
		const { platform, store } = setup();
		store.addToast({ id: "a", ...(anchored ? { positionerProps: { anchor: null } } : {}) });
		const root = new ToastRootStore(() => ({ toast: store.toast("a")!, swipeDirection }), {
			provider: store,
		});
		return { platform, store, root };
	}

	it("swipes in the given directions, and not at all when anchored", () => {
		expect(setupRoot("up").root.swipeDirections).toEqual(["up"]);
		expect(setupRoot(["down", "right"]).root.swipeDirections).toEqual(["down", "right"]);
		expect(setupRoot(["down", "right"], true).root.swipeDirections).toEqual([]);
	});

	it("pauses the timers on a touch press only", () => {
		const touched = setupRoot("down");
		touched.root.pressed("touch");
		touched.platform.scheduler.advance(2000);
		expect(touched.store.toast("a")?.transitionStatus).not.toBe("ending");

		const clicked = setupRoot("down");
		clicked.root.pressed("mouse");
		clicked.platform.scheduler.advance(1000);
		expect(clicked.store.toast("a")?.transitionStatus).toBe("ending");
	});

	it("expands the stack when a swipe starts", () => {
		const { store, root } = setupRoot("down");
		root.swipeStarted();
		expect(store.expanded).toBe(true);
	});

	it("hides a high-priority toast from assistive technology until focus reaches the stack", () => {
		const { store } = setup();
		store.addToast({ id: "low" });
		store.addToast({ id: "high", priority: "high" });
		const root = (id: string) =>
			new ToastRootStore(() => ({ toast: store.toast(id)!, swipeDirection: "down" }), {
				provider: store,
			});
		const high = root("high");
		expect(high.highPriority).toBe(true);
		expect(high.ariaHidden).toBe(true);
		expect(root("low").ariaHidden).toBe(false);

		store.setFocused(true);
		expect(high.ariaHidden).toBe(false);
	});

	it("starts a lifecycle for a new toast only, and resets when the root shows another", () => {
		const { store } = setup();
		store.addToast({ id: "a" });
		store.addToast({ id: "b" });
		let id = $state("a");
		const root = new ToastRootStore(() => ({ toast: store.toast(id)!, swipeDirection: "down" }), {
			provider: store,
		});
		expect(root.lifecycle()).toEqual({ measure: true, reset: false });

		root.measured(40, { current: null });
		expect(store.toast("a")).toMatchObject({ height: 40, transitionStatus: undefined });
		expect(root.lifecycle()).toEqual({ measure: false, reset: false });

		id = "b";
		expect(root.lifecycle()).toEqual({ measure: true, reset: true });
	});

	it("measures again through the platform's measure, with or without a flush", () => {
		const { root } = setupRoot("down");
		const calls: (boolean | undefined)[] = [];
		root.remeasure();
		root.setMeasure((flush) => calls.push(flush));
		root.remeasure();
		root.remeasure(true);
		expect(calls).toEqual([false, true]);
	});

	it("closes on Escape only with focus inside, and leaves the list once animated out", () => {
		const { store, root } = setupRoot("down");
		const source = { keyboardFocusInViewport: false };
		root.escape(false, source);
		expect(store.toast("a")?.transitionStatus).not.toBe("ending");

		root.animationsFinished();
		expect(store.toast("a")).not.toBe(undefined);

		root.escape(true, source);
		expect(store.toast("a")?.transitionStatus).toBe("ending");
		root.animationsFinished();
		expect(store.toast("a")).toBe(undefined);
	});

	it("closes the toast when a swipe is released past its threshold", () => {
		const { store, root } = setupRoot("down");
		root.swiped("down", { keyboardFocusInViewport: false });
		expect(store.toast("a")?.transitionStatus).toBe("ending");
	});
});
