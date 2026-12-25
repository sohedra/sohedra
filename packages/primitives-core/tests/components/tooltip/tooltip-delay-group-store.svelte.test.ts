// TooltipDelayGroup: the delays it gives a trigger, the instant opening of the next tooltip
// and the close of the previous one, its timeout, a member unmounting, and a group without a
// Provider.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	DEFAULT_DELAY_GROUP,
	TOOLTIP_OPEN_DELAY as OPEN_DELAY,
	TooltipDelayGroup,
} from "../../../src/components/tooltip/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** A connected Provider's group: its delays and `timeout`, on a scheduler the test steps. */
function group(timeout = 400) {
	const scheduler = createFakePlatform().scheduler;
	const props = $state({ delay: 700, closeDelay: 50, timeout });
	const store = new TooltipDelayGroup(() => props, { scheduler });
	root(() => store.connect());
	flushSync();
	return { scheduler, store, props };
}

/** A tooltip's popup, which the trigger `openedBy` names opened. */
function popup(id: string) {
	const state = $state({ openedBy: null as string | null, instant: false });
	const close = vi.fn(() => (state.openedBy = null));
	return { id, state, close };
}

/** `name`, a trigger of `tooltip` in the group, connected as its store connects it. */
function trigger(group: TooltipDelayGroup, tooltip: ReturnType<typeof popup>, name: string) {
	const { state, close } = tooltip;
	const setInstantPhase = (next: boolean) => (state.instant = next);
	const disconnect = root(() => {
		const release = group.register({
			id: tooltip.id,
			get open() {
				return state.openedBy === name;
			},
			capture: () => ({
				get open() {
					return state.openedBy !== null;
				},
				setInstantPhase,
				closeForSibling: close,
			}),
		});
		$effect(() => release);
	});
	flushSync();
	return disconnect;
}

/** A tooltip with one trigger in the group; `open` opens or closes it. */
function member(group: TooltipDelayGroup, id: string) {
	const tooltip = popup(id);
	const disconnect = trigger(group, tooltip, id);
	return {
		...tooltip,
		disconnect,
		open(open: boolean) {
			tooltip.state.openedBy = open ? id : null;
			flushSync();
		},
	};
}

describe("TooltipDelayGroup", () => {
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
		a.open(true);
		expect(store.activeId).toBe("a");
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(0);
		b.open(true);
		expect(a.close).toHaveBeenCalledTimes(1);
		expect(a.state.instant).toBe(true);
		expect(b.state.instant).toBe(true);
		expect(store.activeId).toBe("b");
	});

	it("stays active for `timeout` after the last tooltip closed", () => {
		const { store, scheduler } = group(400);
		const a = member(store, "a");
		a.open(true);
		a.open(false);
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
		a.open(true);
		a.open(false);
		a.open(true);
		scheduler.advance(400);
		expect(store.activeId).toBe("a");
		expect(a.state.instant).toBe(false);
	});

	it("is inactive at once after a close when `timeout` is 0", () => {
		const { store } = group(0);
		const a = member(store, "a");
		a.open(true);
		a.open(false);
		expect(store.activeId).toBe(null);
	});

	it("is released by an open member that unmounts", () => {
		const { store } = group();
		const a = member(store, "a");
		a.open(true);
		a.disconnect();
		expect(store.activeId).toBe(null);
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(700);
	});

	it("times out after a close even when an earlier tooltip unmounts meanwhile", () => {
		const { store, scheduler } = group(400);
		const a = member(store, "a");
		const b = member(store, "b");
		a.open(true);
		b.open(true);
		b.open(false);
		a.disconnect();
		scheduler.advance(400);
		expect(store.activeId).toBe(null);
	});

	it.each([
		{ name: "longer", timeout: 1000 },
		{ name: "shorter", timeout: 100 },
	])("takes a $name `timeout` set after the last tooltip closed", ({ timeout }) => {
		const { store, scheduler, props } = group(400);
		const a = member(store, "a");
		a.open(true);
		a.open(false);
		props.timeout = timeout;
		flushSync();
		scheduler.advance(timeout - 1);
		expect(store.activeId).toBe("a");
		scheduler.advance(1);
		expect(store.activeId).toBe(null);
	});

	it("is inactive at once when `timeout` becomes 0 after the last tooltip closed", () => {
		const { store, props } = group(400);
		const a = member(store, "a");
		a.open(true);
		a.open(false);
		props.timeout = 0;
		flushSync();
		expect(store.activeId).toBe(null);
	});

	describe("a tooltip with several triggers", () => {
		it.each([
			{ from: "first", to: "second" },
			{ from: "second", to: "first" },
		])("stays the active one when it moves from the $from trigger to the $to", ({ from, to }) => {
			const { store, scheduler } = group(400);
			const shared = popup("shared");
			trigger(store, shared, "first");
			trigger(store, shared, "second");
			shared.state.openedBy = from;
			flushSync();
			shared.state.openedBy = to;
			flushSync();
			scheduler.advance(400);
			expect(store.activeId).toBe("shared");
			expect(shared.state.instant).toBe(false);
			member(store, "other").open(true);
			expect(shared.close).toHaveBeenCalledTimes(1);
		});

		it("isn't closed by the group it left while open", () => {
			const left = group(400).store;
			const joined = group(400).store;
			const shared = popup("shared");
			trigger(left, shared, "first");
			trigger(joined, shared, "second");
			shared.state.openedBy = "first";
			flushSync();
			shared.state.openedBy = "second";
			flushSync();
			expect(left.activeId).toBe(null);
			member(left, "other").open(true);
			expect(shared.close).not.toHaveBeenCalled();
		});

		it("isn't closed by its previous group when it reopens in another within `timeout`", () => {
			const left = group(400).store;
			const joined = group(400).store;
			const shared = popup("shared");
			trigger(left, shared, "first");
			trigger(joined, shared, "second");
			shared.state.openedBy = "first";
			flushSync();
			shared.state.openedBy = null;
			flushSync();
			shared.state.openedBy = "second";
			flushSync();
			const other = member(left, "other");
			other.open(true);
			expect(shared.close).not.toHaveBeenCalled();
			expect(shared.state.instant).toBe(false);
			expect(other.state.instant).toBe(true);
		});
	});

	it("without a Provider, still closes the previous tooltip but keeps the delays", () => {
		const store = new TooltipDelayGroup(
			() => ({ delay: undefined, closeDelay: undefined, timeout: 0 }),
			{ scheduler: createFakePlatform().scheduler, hasProvider: false },
		);
		const a = member(store, "a");
		const b = member(store, "b");
		a.open(true);
		expect(store.openDelay(undefined, OPEN_DELAY)).toBe(OPEN_DELAY);
		b.open(true);
		expect(a.close).toHaveBeenCalledTimes(1);
	});

	it("is the page's group without a Provider: no Provider delays", () => {
		expect(DEFAULT_DELAY_GROUP.hasProvider).toBe(false);
		expect(DEFAULT_DELAY_GROUP.closeDelay(undefined)).toBe(0);
	});
});
