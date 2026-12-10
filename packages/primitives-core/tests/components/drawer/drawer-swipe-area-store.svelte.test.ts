// DrawerSwipeAreaStore: its directions, whether it takes swipes, and its state.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	DrawerSwipeAreaStore,
	type DrawerSwipeAreaStoreProps,
} from "../../../src/components/drawer/index.js";
import { createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { createDrawer } from "../../kit/kit-dialog.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

/** A swipe area over a closed drawer that dismisses downwards. */
function setup(initial: Partial<DrawerSwipeAreaStoreProps> = {}) {
	const { drawer, dialog } = createDrawer({}, { open: false });
	const props: { -readonly [K in keyof DrawerSwipeAreaStoreProps]: DrawerSwipeAreaStoreProps[K] } =
		$state({ disabled: false, swipeDirection: undefined, ...initial });
	const area = new DrawerSwipeAreaStore(() => props, { drawer });
	return { area, dialog, props };
}

describe("DrawerSwipeAreaStore", () => {
	it("opens against the drawer's dismiss direction, unless told otherwise", () => {
		const { area, props } = setup();
		expect(area.openDirection).toBe("up");
		expect(area.dismissDirection).toBe("down");
		props.swipeDirection = "left";
		flushSync();
		expect(area.openDirection).toBe("left");
		expect(area.state).toEqual({
			open: false,
			swiping: false,
			swipeDirection: "left",
			disabled: false,
		});
	});

	it("takes swipes while the drawer is closed, or open by its own swipe", () => {
		const { area, dialog } = setup();
		expect(area.enabled).toBe(true);
		area.swipeStarted();
		dialog.popup.setOpen(true, createChangeEventDetails(REASONS.swipe, event()));
		flushSync();
		expect(area.enabled).toBe(true);
		area.swipeEnded();
		flushSync();
		expect(area.enabled).toBe(false);
	});

	it("takes no swipes while disabled", () => {
		const { area } = setup({ disabled: true });
		expect(area.enabled).toBe(false);
		expect(area.state.disabled).toBe(true);
	});
});
