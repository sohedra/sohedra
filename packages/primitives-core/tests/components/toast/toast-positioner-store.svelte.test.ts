// ToastPositionerStore on the fake platform: an anchored toast is always open and mounted with no
// trigger, and the Positioner's and Arrow's states follow the measured position.
import { describe, expect, it } from "vitest";

import { ToastPositionerStore } from "../../../src/components/toast/toast-positioner-store.svelte.js";
import { initialPosition } from "../../../src/foundation/position/index.js";

function setup() {
	return new ToastPositionerStore({
		initial: initialPosition({ side: "bottom", align: "start", rtl: false }),
	});
}

describe("ToastPositionerStore", () => {
	it("is open and mounted, with no trigger and no transition of its own", () => {
		const store = setup();
		expect(store).toMatchObject({
			open: true,
			mounted: true,
			transitionStatus: undefined,
			anchorElement: null,
			activeTriggerElement: null,
		});
		expect(() => store.activeTrigger.forgetLastTrigger()).not.toThrow();
	});

	it("starts with the requested placement in both states", () => {
		const store = setup();
		expect(store.state).toEqual({ side: "bottom", align: "start", anchorHidden: false });
		expect(store.arrowState).toEqual({
			side: "bottom",
			align: "start",
			uncentered: store.positioner.arrowUncentered,
		});
	});

	it("keeps the Positioner's element", () => {
		const store = setup();
		const element = {};
		store.setPositionerElement(element);
		expect(store.positionerElement).toBe(element);
		store.setPositionerElement(null);
		expect(store.positionerElement).toBe(null);
	});
});
