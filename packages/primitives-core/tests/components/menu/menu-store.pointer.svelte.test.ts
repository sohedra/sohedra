// MenuPressGesture: a press on a closed trigger held long enough lets its release activate an item,
// and a release outside the trigger and the menu tree cancels the opening.

import { describe, expect, it } from "vitest";

import { MENU_PRESS_RELEASE_DELAY, MenuPressGesture } from "../../../src/components/menu/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

const outside = { insideTriggerOrPopup: false, rootOwnerId: null, withinTriggerBounds: false };

function setup() {
	const { scheduler } = createFakePlatform();
	return { scheduler, press: new MenuPressGesture({ scheduler }) };
}

describe("MenuPressGesture", () => {
	it("lets a release activate an item only after the press was held", () => {
		const { scheduler, press } = setup();
		expect(press.press(false)).toBe(true);
		scheduler.advance(MENU_PRESS_RELEASE_DELAY - 1);
		expect(press.allowed).toBe(false);
		scheduler.advance(1);
		expect(press.allowed).toBe(true);
	});

	it("starts no gesture on an open menu", () => {
		const { scheduler, press } = setup();
		expect(press.press(true)).toBe(false);
		scheduler.advance(MENU_PRESS_RELEASE_DELAY);
		expect(press.allowed).toBe(false);
	});

	it("cancels the opening on a release outside the trigger and the menu tree", () => {
		const { scheduler, press } = setup();
		press.press(false);
		scheduler.advance(MENU_PRESS_RELEASE_DELAY);
		expect(press.release(outside, "root")).toBe(true);
		expect(press.allowed).toBe(false);
		expect(press.release({ ...outside, rootOwnerId: "root" }, "root")).toBe(false);
		expect(press.release({ ...outside, insideTriggerOrPopup: true }, "root")).toBe(false);
		expect(press.release({ ...outside, withinTriggerBounds: true }, "root")).toBe(false);
		expect(press.release({ ...outside, rootOwnerId: "other" }, "root")).toBe(true);
	});

	it("ends a pending gesture on reset", () => {
		const { scheduler, press } = setup();
		press.press(false);
		press.reset();
		scheduler.advance(MENU_PRESS_RELEASE_DELAY);
		expect(press.allowed).toBe(false);
	});
});
