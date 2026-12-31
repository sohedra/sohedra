// ToastProviderStore on the fake platform: the list newest first with each toast's place in the stack,
// updates, the limit, the auto-dismiss timers with their pausing, and where a close hands focus.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ToastProviderStore } from "../../../src/components/toast/toast-provider-store.svelte.js";
import type {
	ToastObject,
	ToastProviderStoreProps,
} from "../../../src/components/toast/toast-types.js";
import { root } from "../../kit/kit-effects.svelte.js";
import {
	createFakePlatform,
	fakeElement,
	moveFocus,
	type FakePlatform,
} from "../../kit/kit-fake-platform.js";

type MutableProps = {
	-readonly [K in keyof ToastProviderStoreProps]: ToastProviderStoreProps[K];
};
type SeedToast = { id: string; height?: number; [key: string]: unknown };

/** `keyboardFocusInside`: keyboard focus is in the viewport, and stays there. */
function setup(platform: FakePlatform = createFakePlatform(), keyboardFocusInside = false) {
	const props = $state<MutableProps>({ timeout: 0, limit: 3 });
	const store = new ToastProviderStore(() => props, {
		platform,
		returnFocus: (element) => {
			platform.focus.focus(element, { preventScroll: true });
			return true;
		},
	});
	root(() => store.connect());
	flushSync();
	if (keyboardFocusInside) {
		const viewport = fakeElement("viewport");
		store.setViewport(viewport);
		moveFocus(platform, fakeElement("focused", viewport));
		platform.scheduler.runMicrotasks();
	}
	return { platform, props, store };
}

/** A store holding `toasts`, newest first, each with its height measured. */
function createStore(toasts: SeedToast[]) {
	const result = setup();
	seed(result.store, toasts);
	return result;
}

function seed(store: ToastProviderStore, toasts: SeedToast[]) {
	for (const { height, ...toast } of [...toasts].reverse()) {
		store.addToast(toast);
		store.updateToastInternal(toast.id, { height, transitionStatus: undefined });
	}
}

function expectToastMetadataToMatchToasts(store: ToastProviderStore) {
	let visibleIndex = 0;
	let offsetY = 0;

	store.toasts.forEach((toast, index) => {
		const isEnding = toast.transitionStatus === "ending";

		expect(store.toast(toast.id)).toBe(toast);
		expect(store.toastIndex(toast.id)).toBe(index);
		expect(store.toastOffsetY(toast.id)).toBe(offsetY);
		expect(store.toastVisibleIndex(toast.id)).toBe(isEnding ? -1 : visibleIndex);

		offsetY += toast.height || 0;

		if (!isEnding) {
			visibleIndex += 1;
		}
	});
}

describe("ToastProviderStore", () => {
	it("keeps toast metadata synchronized after mutations", () => {
		const { store } = createStore([
			{ id: "newest", height: 30 },
			{ id: "middle", height: 40 },
			{ id: "oldest", height: 50 },
		]);

		expectToastMetadataToMatchToasts(store);

		store.updateToastInternal("middle", { height: 45 });

		expectToastMetadataToMatchToasts(store);

		store.closeToast("middle");

		expectToastMetadataToMatchToasts(store);
		expect(store.toast("middle")?.transitionStatus).toBe("ending");

		store.removeToast("middle", { skipOnRemove: true });

		expectToastMetadataToMatchToasts(store);

		store.addToast({ id: "front", title: "Front", timeout: 0 });

		expectToastMetadataToMatchToasts(store);
	});

	it("ignores height recalculations while a toast is transitioning out", () => {
		const { store } = createStore([{ id: "a", height: 40 }]);

		store.closeToast("a");
		expect(store.toast("a")?.transitionStatus).toBe("ending");

		// The write a content observer's height recalculation makes always clears the transition
		// status; the ending toast must stay ending so it is still removed.
		store.updateToastInternal("a", { height: 80, transitionStatus: undefined });

		const toast = store.toast("a");
		expect(toast?.transitionStatus).toBe("ending");
		expect(toast?.height).toBe(0);

		store.removeToast("a", { skipOnRemove: true });
		expect(store.toast("a")).toBe(undefined);
	});

	it("ignores mutations that target an unknown toast", () => {
		const { store } = createStore([{ id: "a" }]);
		const toastsBefore = store.toasts;

		store.removeToast("missing");
		store.closeToast("missing");
		store.updateToast("missing", { title: "nope" });

		expect(store.toasts).toBe(toastsBefore);
		expect(store.toast("a")?.transitionStatus).toBe(undefined);
	});

	it("replaces custom data wholesale when updating a toast", () => {
		const { store } = createStore([{ id: "a", data: { name: "Draft", count: 1 } }]);

		const nextData = { count: 2 };
		store.updateToast("a", { data: nextData });
		expect(store.toast("a")?.data).toBe(nextData);

		store.updateToast("a", { title: "Saved" });
		expect(store.toast("a")?.data).toBe(nextData);

		store.updateToast("a", { data: undefined });
		expect(store.toast("a")?.data).toBe(undefined);
	});

	it("derives the update from the current toast when given a function", () => {
		const { store } = createStore([{ id: "a", title: "Draft", data: { name: "Draft", count: 1 } }]);

		store.updateToast<{ name?: string; count?: number }>("a", (prevToast) => ({
			title: `${String(prevToast.title)} (saved)`,
			data: { ...prevToast.data, count: 2 },
		}));
		const toast = store.toast("a");
		expect(toast?.title).toBe("Draft (saved)");
		expect(toast?.data).toEqual({ name: "Draft", count: 2 });
		expect(toast?.updateKey).toBe(1);
	});

	it("passes a toast without custom data to the updater", () => {
		const { store } = createStore([{ id: "a" }]);
		const updater = vi.fn((_prevToast: ToastObject<object>) => ({ data: { name: "Draft" } }));

		store.updateToast("a", updater);
		expect(updater).toHaveBeenCalledTimes(1);
		const prevToast = updater.mock.calls[0]?.[0];
		expect(prevToast?.id).toBe("a");
		expect(prevToast?.data).toBe(undefined);
		expect(store.toast("a")?.data).toEqual({ name: "Draft" });
	});

	it("stores a function passed as custom data instead of calling it", () => {
		const { store } = createStore([{ id: "a", data: () => "first" }]);
		const nextValue = () => "second";

		store.updateToast("a", { data: nextValue });
		expect(store.toast("a")?.data).toBe(nextValue);
	});

	it("does not call the updater for a missing or ending toast", () => {
		const { store } = createStore([{ id: "a", data: { name: "Draft" } }]);
		store.closeToast("a");
		expect(store.toast("a")?.transitionStatus).toBe("ending");

		const updater = vi.fn(() => ({}));
		store.updateToast("a", updater);
		store.updateToast("missing", updater);
		expect(updater).not.toHaveBeenCalled();
		expect(store.toast("a")?.data).toEqual({ name: "Draft" });
	});

	it("keeps a toast added from inside an updater", () => {
		const { store } = createStore([{ id: "a", data: { count: 1 } }]);

		store.updateToast("a", () => {
			store.addToast({ id: "b" });
			return { data: { count: 2 } };
		});
		expect(store.toasts.map((toast) => toast.id)).toEqual(["b", "a"]);
		expect(store.toast("a")?.data).toEqual({ count: 2 });
		expectToastMetadataToMatchToasts(store);
	});

	it("keeps a toast closed from inside its updater closed", () => {
		const { store } = createStore([{ id: "a", data: { count: 1 } }]);

		store.updateToast("a", () => {
			store.closeToast("a");
			return { data: { count: 2 } };
		});
		expect(store.toast("a")?.transitionStatus).toBe("ending");
		expect(store.toast("a")?.data).toEqual({ count: 1 });
	});

	it("stores a function as the value when re-adding a toast under an existing id", () => {
		const { store } = createStore([]);
		const value = () => "first";
		const nextValue = () => "second";

		store.addToast({ id: "a", data: value });
		store.addToast({ id: "a", data: nextValue });
		expect(store.toast("a")?.data).toBe(nextValue);
	});

	it("replaces custom data when re-adding a toast under an existing id", () => {
		const { store } = createStore([]);

		store.addToast({ id: "a", data: { status: "error", errorCode: 42 } });
		store.addToast({ id: "a", data: { status: "ok" } });
		expect(store.toast("a")?.data).toEqual({ status: "ok" });

		store.addToast({ id: "a", title: "Still uploading" });
		expect(store.toast("a")?.data).toEqual({ status: "ok" });
	});

	it("updates the toast with the loading id while the promise is pending", async () => {
		const { store } = createStore([{ id: "custom-id", title: "Previous" }]);
		let resolve: (value: string) => void = () => {};
		const promise = new Promise<string>((done) => {
			resolve = done;
		});

		const pending = store.promiseToast(promise, {
			loading: { id: "custom-id", title: "Saving" },
			success: { title: "Saved" },
			error: "Failed",
		});

		expect(store.toasts).toHaveLength(1);
		expect(store.toast("custom-id")).toMatchObject({ title: "Saving", type: "loading" });

		store.updateToast("custom-id", { title: "Still saving" });
		expect(store.toast("custom-id")?.title).toBe("Still saving");

		resolve("done");
		await pending;
		expect(store.toast("custom-id")).toMatchObject({ title: "Saved", type: "success" });
	});

	it("stores a function passed as custom data on a promise toast", async () => {
		const { store } = createStore([]);
		const loadingValue = () => "loading";
		const successValue = () => "done";

		const pending = store.promiseToast(Promise.resolve("done"), {
			loading: { title: "Saving", data: loadingValue },
			success: { title: "Saved", data: successValue },
			error: "Failed",
		});
		expect(store.toasts[0]?.data).toBe(loadingValue);

		await pending;
		expect(store.toasts[0]?.data).toBe(successValue);
	});

	it("shows a rejected promise's error and rejects in turn", async () => {
		const { store } = createStore([]);
		const failure = new Error("offline");

		const pending = store.promiseToast(Promise.reject(failure), {
			loading: "Saving",
			success: "Saved",
			error: (error) => `Failed: ${(error as Error).message}`,
		});
		expect(store.toasts[0]).toMatchObject({ type: "loading", description: "Saving" });

		await expect(pending).rejects.toBe(failure);
		expect(store.toasts[0]).toMatchObject({ type: "error", description: "Failed: offline" });
	});

	it("does not invoke onRemove for a toast that is no longer in the store", () => {
		const onRemove = vi.fn();
		const { store } = createStore([{ id: "a", onRemove }]);

		store.removeToast("a");
		expect(onRemove).toHaveBeenCalledTimes(1);

		// Removing again must be a no-op rather than firing the callback a second time.
		store.removeToast("a");
		expect(onRemove).toHaveBeenCalledTimes(1);
	});

	describe("limit", () => {
		it("recomputes limited flags when the limit changes", () => {
			// Newest first, as `addToast` prepends.
			const { store, props } = createStore([{ id: "c" }, { id: "b" }, { id: "a" }]);

			props.limit = 1;
			flushSync();
			expect(store.toast("c")?.limited).toBe(false);
			expect(store.toast("b")?.limited).toBe(true);
			expect(store.toast("a")?.limited).toBe(true);

			props.limit = 3;
			flushSync();
			expect(store.toast("c")?.limited).toBe(false);
			expect(store.toast("b")?.limited).toBe(false);
			expect(store.toast("a")?.limited).toBe(false);
		});
	});

	describe("timer pausing", () => {
		it("re-pauses timers after the last toast is closed and a new one is added", () => {
			const { store, platform } = createStore([]);

			// Add a toast with a running timer, then pause it (as a hover would).
			store.addToast({ title: "a", timeout: 100 });
			store.pauseTimers();

			// Closing the last toast must clear the internal "paused" flag, otherwise
			// the next toast's timer can never be paused again.
			store.closeToast(store.toasts[0]!.id);

			store.addToast({ title: "b", timeout: 100 });
			const newToastId = store.toasts[0]!.id;

			// Hovering again should pause the new toast's timer.
			store.pauseTimers();
			platform.scheduler.advance(200);

			expect(store.toast(newToastId)?.transitionStatus).not.toBe("ending");
		});

		it("re-pauses timers after all toasts are closed and a new one is added", () => {
			const { store, platform } = createStore([]);

			store.addToast({ id: "a", title: "a", timeout: 100 });
			store.addToast({ id: "b", title: "b", timeout: 100 });
			store.pauseTimers();

			store.closeToast();

			store.addToast({ id: "c", title: "c", timeout: 100 });
			store.pauseTimers();
			platform.scheduler.advance(200);

			expect(store.toast("c")?.transitionStatus).not.toBe("ending");
		});

		it("re-pauses timers after the last active toast closes while ending toasts remain", () => {
			const { store, platform } = createStore([]);

			store.addToast({ id: "a", title: "a", timeout: 100 });
			store.addToast({ id: "b", title: "b", timeout: 100 });
			store.pauseTimers();

			store.closeToast("b");
			store.closeToast("a");

			store.addToast({ id: "c", title: "c", timeout: 100 });
			store.pauseTimers();
			platform.scheduler.advance(200);

			expect(store.toast("c")?.transitionStatus).not.toBe("ending");
		});

		it("re-pauses timers after the last timed toast closes while untimed toasts remain", () => {
			const { store, platform } = createStore([]);

			store.addToast({ id: "loading", title: "loading", type: "loading" });
			store.addToast({ id: "timed", title: "timed", timeout: 100 });
			store.pauseTimers();

			store.closeToast("timed");

			store.addToast({ id: "c", title: "c", timeout: 100 });
			store.pauseTimers();
			platform.scheduler.advance(200);

			expect(store.toast("c")?.transitionStatus).not.toBe("ending");
		});

		it("keeps a rescheduled timer paused while expanded, and runs it once collapsed", () => {
			const { store, platform } = createStore([]);

			store.addToast({ id: "a", title: "a", timeout: 100 });

			// Hovering the viewport pauses the running timer.
			store.setHovering(true);
			store.pauseTimers();

			// Passing `timeout` reschedules the timer. The replacement must not start
			// running while the viewport is still expanded.
			store.updateToast("a", { timeout: 100 });

			platform.scheduler.advance(200);
			expect(store.toast("a")?.transitionStatus).not.toBe("ending");

			// Collapsing must still be able to start the rescheduled timer.
			store.setHovering(false);
			store.resumeTimers();

			platform.scheduler.advance(100);
			expect(store.toast("a")?.transitionStatus).toBe("ending");
		});

		it("does not extend the remaining time across repeated pause/resume cycles", () => {
			const { store, platform } = createStore([]);

			store.addToast({ id: "a", title: "a", timeout: 5000 });

			// Two hover cycles, each leaving the timer running for 1000ms.
			for (let cycle = 0; cycle < 2; cycle += 1) {
				platform.scheduler.advance(1000);
				store.pauseTimers();
				platform.scheduler.advance(1000);
				store.resumeTimers();
			}

			// 2000ms of the 5000ms timeout has been consumed, so 3000ms must remain.
			platform.scheduler.advance(2999);
			expect(store.toast("a")?.transitionStatus).not.toBe("ending");

			platform.scheduler.advance(2);
			expect(store.toast("a")?.transitionStatus).toBe("ending");
		});

		it("restarts the full delay when the clock jumped past the timeout before pausing", () => {
			const fake = createFakePlatform();
			let jumped = 0;
			const scheduler = fake.scheduler;
			const platform: FakePlatform = {
				...fake,
				scheduler: { ...scheduler, now: () => scheduler.now() + jumped },
			};
			const { store } = setup(platform);

			store.addToast({ id: "a", title: "a", timeout: 5000 });

			// A throttled background tab: the clock passes without the timeout ever running.
			jumped += 60_000;
			store.pauseTimers();
			store.resumeTimers();

			scheduler.advance(4999);
			expect(store.toast("a")?.transitionStatus).not.toBe("ending");

			scheduler.advance(1);
			expect(store.toast("a")?.transitionStatus).toBe("ending");
		});

		it("re-pauses timers after the last timed toast becomes untimed", () => {
			const { store, platform } = createStore([]);

			store.addToast({ id: "a", title: "a", timeout: 100 });
			store.pauseTimers();

			store.updateToastInternal("a", { timeout: 0 });

			store.addToast({ id: "b", title: "b", timeout: 100 });
			store.pauseTimers();
			platform.scheduler.advance(200);

			expect(store.toast("b")?.transitionStatus).not.toBe("ending");
		});

		it("accumulates active time across hover cycles so the toast still dismisses", () => {
			const { store, platform } = createStore([]);

			store.addToast({ id: "a", title: "a", timeout: 100 });

			platform.scheduler.advance(40);
			store.pauseTimers();
			expect(store.toast("a")?.transitionStatus).not.toBe("ending");

			store.resumeTimers();
			platform.scheduler.advance(40);
			store.pauseTimers();
			expect(store.toast("a")?.transitionStatus).not.toBe("ending");

			store.resumeTimers();
			platform.scheduler.advance(40);

			expect(store.toast("a")?.transitionStatus).toBe("ending");
		});
	});

	describe("closing under keyboard focus", () => {
		function setupFocused() {
			const focus = vi.fn();
			const result = setup(createFakePlatform({ focus: { focus } }), true);
			const origin = { name: "origin" };
			result.store.setPrevFocusElement(origin);
			return { ...result, focus, origin };
		}

		it("returns focus to where it was when the next toast has no element yet", () => {
			const { store, focus, origin } = setupFocused();
			store.addToast({ id: "first", onClose: () => store.addToast({ id: "replacement" }) });
			store.updateToastInternal("first", { ref: { current: { name: "first" } } });

			store.closeToast("first");

			expect(focus).toHaveBeenCalledTimes(1);
			expect(focus).toHaveBeenCalledWith(origin, { preventScroll: true });
		});

		it("hands focus to a toast that was shown, not to one the close stops limiting", () => {
			const { store, focus, props } = setupFocused();
			props.limit = 2;
			flushSync();
			// Named, as the spy compares its arguments by value.
			const elements = {
				oldest: { name: "oldest" },
				middle: { name: "middle" },
				newest: { name: "newest" },
			};
			for (const id of ["oldest", "middle", "newest"] as const) {
				store.addToast({ id });
				store.updateToastInternal(id, { ref: { current: elements[id] } });
			}
			expect(store.toast("oldest")?.limited).toBe(true);

			store.closeToast("middle");

			expect(focus).toHaveBeenCalledTimes(1);
			expect(focus).toHaveBeenCalledWith(elements.newest);
		});
	});

	describe("timeout close", () => {
		it("hands keyboard focus on as the platform reads it", () => {
			const focus = vi.fn();
			const { platform, store } = setup(createFakePlatform({ focus: { focus } }), true);
			const button = { name: "button" };
			store.setPrevFocusElement(button);
			store.addToast({ id: "a", timeout: 1000 });

			platform.scheduler.advance(1000);

			expect(store.toast("a")?.transitionStatus).toBe("ending");
			expect(focus).toHaveBeenCalledWith(button, { preventScroll: true });
		});
	});
});
