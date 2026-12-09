// SelectScrollArrowStore: whether an arrow shows for its direction, never for a touch opening, its
// presence while it animates out, its state, and its registration with its select.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { SelectScrollArrowStore } from "../../../src/components/select/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createSelect } from "../../kit/kit-select.svelte.js";

/** An open select's scroll arrow for `direction`, as its part builds it, connected. */
function setup(direction: "up" | "down") {
	const select = createSelect();
	select.store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { eventType: "click" });
	const positioner = new PositionerStore(() => ({ keepMounted: false }), {
		initial: initialPosition({ side: "bottom", align: "start", rtl: false }),
		popup: select.store.popup,
	});
	const arrow = new SelectScrollArrowStore({
		select: select.store,
		positioner,
		direction,
		scheduler: select.scheduler,
	});
	const destroy = root(() => arrow.connect());
	flushSync();
	return { ...select, arrow, destroy };
}

describe("SelectScrollArrowStore", () => {
	it("shows while the list can scroll its way", () => {
		const up = setup("up");
		const down = setup("down");
		up.store.scrollArrows.measure(300, 100, 0);
		down.store.scrollArrows.measure(300, 100, 0);
		expect(up.arrow.visible).toBe(false);
		expect(down.arrow.visible).toBe(true);
		up.store.scrollArrows.measure(300, 100, 200);
		expect(up.arrow.visible).toBe(true);
	});

	it("never shows for a select opened by touch", () => {
		const { arrow, store } = setup("down");
		store.scrollArrows.measure(300, 100, 0);
		store.popup.setOpenMethod("touch");
		expect(arrow.visible).toBe(false);
	});

	it("renders its direction, visibility, side and transition", () => {
		const { arrow, store, scheduler } = setup("down");
		expect(arrow.state).toEqual({
			direction: "down",
			visible: false,
			side: "bottom",
			transitionStatus: undefined,
		});
		store.scrollArrows.measure(300, 100, 0);
		flushSync();
		expect(arrow.presence.mounted).toBe(true);
		expect(arrow.state).toMatchObject({ visible: true, transitionStatus: "starting" });
		scheduler.runFrames();
		flushSync();
		expect(arrow.state.transitionStatus).toBeUndefined();
	});

	it("tells its select that scroll arrows are rendered while it is", () => {
		const { store, destroy } = setup("up");
		expect(store.scrollArrows.rendered).toBe(true);
		destroy();
		expect(store.scrollArrows.rendered).toBe(false);
	});
});
