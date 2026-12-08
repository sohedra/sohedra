// SelectStore's transitions: the ones a key press, an arrow key or Escape skips (`data-instant`),
// dropped when the app's `open` changes, in the Positioner's and the Popup's state.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { initialPosition, PositionerStore } from "../../../src/foundation/position/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { keyInput } from "../../kit/kit-list.js";
import { createSelect, type SelectProps } from "../../kit/kit-select.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** The store as Select.Root builds it, connected, with the items `a`, `b` and `c`. */
function setup(initial: Partial<SelectProps> = {}) {
	const select = createSelect(initial);
	select.addItems(["a", "b", "c"]);
	return select;
}

type Select = ReturnType<typeof setup>["store"];

/** Opens the select by a mouse press on its trigger. */
function open(store: Select) {
	store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { eventType: "mousedown" });
	flushSync();
}

const itemClick = () => event("click") as PlatformTypes["events"]["item-press"];

/** A Positioner placed below the trigger, as Select.Positioner measures it. */
function positioner(store: Select) {
	return new PositionerStore(() => ({ keepMounted: false }), {
		initial: initialPosition({ side: "bottom", align: "start", rtl: false }),
		popup: store.popup,
	});
}

describe("SelectStore", () => {
	describe("the transitions it skips", () => {
		it("is click for a key press on the trigger or an item, and none for a mouse press", () => {
			const { store } = setup();
			store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { keyboardClick: true });
			flushSync();
			expect(store.instant).toBe("click");
			store.pressItem("b", itemClick(), { keyboardClick: true });
			flushSync();
			expect(store.instant).toBe("click");
			store.popup.unmount();
			open(store);
			expect(store.instant).toBeUndefined();
			store.pressItem("a", itemClick(), { keyboardClick: false });
			flushSync();
			expect(store.instant).toBeUndefined();
		});

		it("is click for an arrow key that opens, and dismiss for Escape", () => {
			const { store } = setup();
			store.listNavigation.triggerKeyDown(
				keyInput("ArrowDown"),
				{ trigger: element("trigger"), focusInside: true },
				event("keydown"),
			);
			flushSync();
			expect(store.instant).toBe("click");
			store.popup.setOpen(false, changeDetails(REASONS.escapeKey));
			flushSync();
			expect(store.instant).toBe("dismiss");
		});

		it("is dropped when the app's open changes", () => {
			const { store, props } = setup();
			store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { keyboardClick: true });
			flushSync();
			expect(store.instant).toBe("click");
			props.open = false;
			flushSync();
			expect(store.instant).toBeUndefined();
		});

		it("is in the Positioner's and the Popup's state", () => {
			const { store } = setup();
			store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { keyboardClick: true });
			flushSync();
			const measured = positioner(store);
			expect(store.positionerState(measured).instant).toBe("click");
			expect(store.popupState(measured).instant).toBe("click");
		});
	});
});
