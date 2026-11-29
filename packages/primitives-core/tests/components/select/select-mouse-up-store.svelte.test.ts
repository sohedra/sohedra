// SelectMouseUpStore: whether a mouse release over an item selects it after the opening press, by
// the delay after opening or a drag over the items, and what a close and a new press forget.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { SELECTED_DELAY, SelectMouseUpStore } from "../../../src/components/select/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** The gate as the select's store builds it, connected, following `select.open`. */
function setup() {
	const { scheduler } = createFakePlatform();
	const select = $state({ open: false });
	const store = new SelectMouseUpStore(() => ({ open: select.open }), { scheduler });
	const disconnect = root(() => store.connect());
	flushSync();
	const setOpen = (open: boolean) => {
		select.open = open;
		flushSync();
	};
	return { store, scheduler, setOpen, disconnect };
}

describe("SelectMouseUpStore", () => {
	it("lets releases select only after the delay, or an unselected item after a drag", () => {
		const { store, scheduler, setOpen, disconnect } = setup();
		setOpen(true);
		expect(store.allows(true)).toBe(false);
		expect(store.allows(false)).toBe(false);

		store.dragged(5);
		expect(store.allows(false)).toBe(false);
		store.dragged(3);
		expect(store.allows(false)).toBe(true);
		expect(store.allows(true)).toBe(false);

		scheduler.advance(SELECTED_DELAY);
		expect(store.allows(true)).toBe(true);

		setOpen(false);
		expect(store.allows(true)).toBe(false);
		expect(store.allows(false)).toBe(false);
		disconnect();
		expect(scheduler.pending.timeouts).toBe(0);
	});

	it("waits the whole delay after opening", () => {
		const { store, scheduler, setOpen } = setup();
		setOpen(true);
		scheduler.advance(SELECTED_DELAY - 1);
		expect(store.allows(true)).toBe(false);
		scheduler.advance(1);
		expect(store.allows(true)).toBe(true);
		expect(store.allows(false)).toBe(true);
	});

	it("counts a drag upward as one downward", () => {
		const { store, setOpen } = setup();
		setOpen(true);
		store.dragged(-8);
		expect(store.allows(false)).toBe(true);
	});

	it("measures the drag again from a new press or release", () => {
		const { store, setOpen } = setup();
		setOpen(true);
		store.dragged(5);
		store.resetDrag();
		store.dragged(3);
		expect(store.allows(false)).toBe(false);
	});

	it("forgets the drag and the delay when the popup closes", () => {
		const { store, scheduler, setOpen } = setup();
		setOpen(true);
		store.dragged(5);
		setOpen(false);
		expect(scheduler.pending.timeouts).toBe(0);
		setOpen(true);
		store.dragged(3);
		expect(store.allows(false)).toBe(false);
	});
});
