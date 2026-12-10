// DrawerStackStore: what a drawer tells the drawer it is nested in (presence, frontmost height,
// swipe progress and swiping), and the fixed height a parent keeps while a nested drawer is present.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { createDrawer, type DrawerOptions, type DrawerProps } from "../../kit/kit-dialog.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

const close = (reason: "close-press" | "escape-key" = "close-press") =>
	createChangeEventDetails(reason, event());

/** The drawer as Drawer.Root builds it, with its dialog, connected; open unless `open` is false. */
function setup(initial: Partial<DrawerProps> = {}, options: DrawerOptions = {}) {
	return createDrawer(initial, options);
}

describe("DrawerStackStore", () => {
	it("normalizes invalid nested swipe progress without notifying for duplicate values", () => {
		const parent = setup();
		const onChange = vi.fn();
		parent.drawer.stack.nestedSwipeProgress.subscribe(onChange);
		parent.drawer.stack.moveNestedSwipe(0.5);
		expect(parent.drawer.stack.nestedSwipeProgress.value).toBe(0.5);
		expect(onChange).toHaveBeenCalledTimes(1);
		onChange.mockClear();
		parent.drawer.stack.moveNestedSwipe(0.5);
		expect(onChange).not.toHaveBeenCalled();
		parent.drawer.stack.moveNestedSwipe(Number.NaN);
		expect(parent.drawer.stack.nestedSwipeProgress.value).toBe(0);
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it("reports a nested drawer's presence and frontmost height while it is open", () => {
		const parent = setup();
		parent.drawer.stack.measurePopup(300);
		expect(parent.drawer.stack.frontmostHeight).toBe(300);
		const child = setup({}, { parent: parent.drawer, open: false });
		expect(parent.drawer.stack.hasNestedDrawer).toBe(false);

		child.dialog.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event()));
		flushSync();
		child.drawer.stack.measurePopup(200);
		flushSync();
		expect(parent.drawer.stack.hasNestedDrawer).toBe(true);
		expect(parent.drawer.stack.frontmostHeight).toBe(200);
		expect(parent.dialog.nestedOpenDrawerCount).toBe(1);

		child.dialog.popup.setOpen(false, close());
		flushSync();
		// Closing: still present until it unmounts, but no longer the frontmost.
		expect(parent.drawer.stack.hasNestedDrawer).toBe(true);
		expect(parent.drawer.stack.frontmostHeight).toBe(300);
		child.dialog.popup.unmount();
		flushSync();
		expect(parent.drawer.stack.hasNestedDrawer).toBe(false);
	});

	it("reads the most recently opened of two sibling nested drawers, then the next still open", () => {
		const parent = setup();
		parent.drawer.stack.measurePopup(300);
		const first = setup({}, { parent: parent.drawer, open: false });
		const second = setup({}, { parent: parent.drawer, open: false });
		const open = (child: ReturnType<typeof setup>, height: number) => {
			child.dialog.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event()));
			flushSync();
			child.drawer.stack.measurePopup(height);
			flushSync();
		};

		open(first, 200);
		open(second, 150);
		expect(parent.drawer.stack.frontmostHeight).toBe(150);

		second.dialog.popup.setOpen(false, close());
		flushSync();
		expect(parent.drawer.stack.frontmostHeight).toBe(200);

		// Opened again, the second is on top once more, over the first still open below it.
		second.dialog.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event()));
		flushSync();
		expect(parent.drawer.stack.frontmostHeight).toBe(150);
	});

	it("keeps the last measured popup height while nested content stretches it", () => {
		const { drawer } = setup();
		const nested = $state({ present: false, height: 0 });
		drawer.stack.registerNested({
			present: () => nested.present,
			frontmostHeight: () => nested.height,
			swiping: () => false,
		});
		drawer.stack.measurePopup(200);
		nested.present = true;
		drawer.stack.measurePopup(260);
		expect(drawer.stack.popupHeight).toBe(200);
		nested.present = false;
		nested.height = 400;
		// Stretched to the taller nested drawer: still the last height.
		drawer.stack.measurePopup(400);
		expect(drawer.stack.popupHeight).toBe(200);
		nested.height = 0;
		drawer.stack.measurePopup(220);
		expect(drawer.stack.popupHeight).toBe(220);
		expect(drawer.stack.frontmostHeight).toBe(220);
	});

	// The cases "keeps a fixed height applied while a nested drawer closes" and
	// "restores a fixed height before nested state when reopening a nested drawer" read this
	// decision through the DOM (drawer-popup.test.ts).
	it("applies a fixed height while a nested drawer is present or the popup closes", () => {
		const parent = setup();
		parent.drawer.stack.measurePopup(300);
		flushSync();
		// Alone and open: the popup sizes itself.
		expect(parent.drawer.popupHeightVar).toBe(null);
		const child = setup({}, { parent: parent.drawer, open: false });

		child.dialog.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event()));
		flushSync();
		expect(parent.drawer.popupHeightVar).toBe(300);

		child.dialog.popup.setOpen(false, close());
		flushSync();
		// The nested drawer is still present while it closes.
		expect(parent.drawer.popupHeightVar).toBe(300);
		child.dialog.popup.unmount();
		flushSync();
		expect(parent.drawer.popupHeightVar).toBe(null);

		// Reopening applies the height again as soon as the nested drawer is present.
		child.dialog.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event()));
		flushSync();
		expect(parent.drawer.popupHeightVar).toBe(300);
		child.dialog.popup.setOpen(false, close());
		flushSync();
		child.dialog.popup.unmount();
		flushSync();

		// The popup itself closing keeps its height for the exit.
		parent.dialog.popup.setOpen(false, close());
		flushSync();
		expect(parent.dialog.popup.transitionStatus).toBe("ending");
		expect(parent.drawer.popupHeightVar).toBe(300);
	});

	it("applies no fixed height before the popup is measured", () => {
		const parent = setup();
		setup({}, { parent: parent.drawer });
		flushSync();
		expect(parent.drawer.stack.hasNestedDrawer).toBe(true);
		expect(parent.drawer.popupHeightVar).toBe(null);
	});

	it("passes a nested swipe up the stack", () => {
		const root = setup();
		const middle = setup({}, { parent: root.drawer });
		const leaf = setup({}, { parent: middle.drawer });
		leaf.drawer.stack.reportSwiping(true);
		expect(middle.drawer.stack.nestedSwiping).toBe(true);
		expect(root.drawer.stack.nestedSwiping).toBe(true);
		leaf.drawer.stack.reportSwipeProgress(0.4);
		expect(root.drawer.stack.nestedSwipeProgress.value).toBe(0.4);
	});
});
