// TooltipDelayGroupStore: the delays it gives a trigger, the instant opening of the next tooltip
// and the close of the previous one, its timeout, a member unmounting, and a group without a
// Provider.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	DEFAULT_DELAY_GROUP,
	TOOLTIP_OPEN_DELAY as OPEN_DELAY,
	TooltipDelayGroupStore,
} from "../../../src/components/tooltip/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** A Provider's group: its delays and `timeout`, on a scheduler the test steps. */
function group(timeout = 400) {
	const scheduler = createFakePlatform().scheduler;
	return {
		scheduler,
		store: new TooltipDelayGroupStore(() => ({ delay: 700, closeDelay: 50, timeout }), {
			scheduler,
		}),
	};
}

/** A tooltip in the group, as its trigger connects it; `state` opens it, `close` is its sibling close. */
function member(groupStore: TooltipDelayGroupStore, id: string) {
	const state = $state({ open: false, instant: false });
	const close = vi.fn(() => (state.open = false));
	const value = {
		state,
		close,
		id,
		get open() {
			return state.open;
		},
		get popupOpen() {
			return state.open;
		},
		setInstantPhase: (next: boolean) => (state.instant = next),
		capture: () => ({
			setInstantPhase: (next: boolean) => (state.instant = next),
			closeForSibling: close,
		}),
	};
	const disconnect = root(() => {
		const release = groupStore.register(value);
		$effect(() => release);
	});
	flushSync();
	return { ...value, disconnect };
}

describe("TooltipDelayGroupStore", () => {
	it("uses the trigger's delay, then the Provider's, then the default", () => {
		const { store } = group();
		expect(store.openDelay(100, OPEN_DELAY)).toBe(100);
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(700);
		expect(store.closeDelay(undefined)).toBe(50);
		expect(store.closeDelay(10)).toBe(10);
	});

	it("opens the next tooltip instantly and closes the previous one", () => {
		const { store } = group();
		const a = member(store, "a");
		const b = member(store, "b");
		a.state.open = true;
		flushSync();
		expect(store.activeId).toBe("a");
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(0);
		b.state.open = true;
		flushSync();
		expect(a.close).toHaveBeenCalledTimes(1);
		expect(a.state.instant).toBe(true);
		expect(b.state.instant).toBe(true);
		expect(store.activeId).toBe("b");
	});

	it("stays active for `timeout` after the last tooltip closed", () => {
		const { store, scheduler } = group(400);
		const a = member(store, "a");
		a.state.open = true;
		flushSync();
		a.state.open = false;
		flushSync();
		expect(store.activeId).toBe("a");
		scheduler.advance(399);
		expect(store.activeId).toBe("a");
		scheduler.advance(1);
		expect(store.activeId).toBe(null);
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(700);
	});

	it("keeps the group active when the closed tooltip opens again within `timeout`", () => {
		const { store, scheduler } = group(400);
		const a = member(store, "a");
		a.state.open = true;
		flushSync();
		a.state.open = false;
		flushSync();
		a.state.open = true;
		flushSync();
		scheduler.advance(400);
		expect(store.activeId).toBe("a");
		expect(a.state.instant).toBe(false);
	});

	it("is inactive at once after a close when `timeout` is 0", () => {
		const { store } = group(0);
		const a = member(store, "a");
		a.state.open = true;
		flushSync();
		a.state.open = false;
		flushSync();
		expect(store.activeId).toBe(null);
	});

	it("is released by an open member that unmounts", () => {
		const { store } = group();
		const a = member(store, "a");
		a.state.open = true;
		flushSync();
		a.disconnect();
		expect(store.activeId).toBe(null);
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(700);
	});

	it("without a Provider, still closes the previous tooltip but keeps the delays", () => {
		const store = new TooltipDelayGroupStore(
			() => ({ delay: undefined, closeDelay: undefined, timeout: 0 }),
			{ scheduler: createFakePlatform().scheduler, hasProvider: false },
		);
		const a = member(store, "a");
		const b = member(store, "b");
		a.state.open = true;
		flushSync();
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(OPEN_DELAY);
		b.state.open = true;
		flushSync();
		expect(a.close).toHaveBeenCalledTimes(1);
	});

	it("is the page's group without a Provider: no Provider delays", () => {
		expect(DEFAULT_DELAY_GROUP.hasProvider).toBe(false);
		expect(DEFAULT_DELAY_GROUP.closeDelay(undefined)).toBe(0);
	});
});
