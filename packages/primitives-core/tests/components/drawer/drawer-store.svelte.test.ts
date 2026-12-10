// DrawerStore: its swipe directions, the release's swipe strength, and its snap points: the active
// one, its reset on close, a canceled change, and where it sits once the viewport and the popup are
// measured.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { createDrawer, type DrawerOptions, type DrawerProps } from "../../kit/kit-dialog.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const close = (reason: "close-press" | "escape-key" = "close-press") =>
	createChangeEventDetails(reason, event());
const none = () => createChangeEventDetails(REASONS.none, event());

/** The drawer as Drawer.Root builds it, with its dialog, connected; open unless `open` is false. */
function setup(initial: Partial<DrawerProps> = {}, options: DrawerOptions = {}) {
	return createDrawer(initial, options);
}

describe("DrawerStore", () => {
	it("swipes down by default, and both ways along the axis with snap points", () => {
		const plain = setup();
		expect(plain.drawer.swipeDirection).toBe("down");
		expect(plain.drawer.swipeDirections).toEqual(["down"]);
		const snapping = setup({ swipeDirection: "up", snapPoints: ["100px", 1] });
		expect(snapping.drawer.swipeDirections).toEqual(["up", "down"]);
		const horizontal = setup({ swipeDirection: "right", snapPoints: ["100px", 1] });
		expect(horizontal.drawer.swipeDirections).toEqual(["right"]);
	});

	it.each([
		{ name: "takes a dismissing release's strength in a Viewport", strength: 0.4, expected: 0.4 },
		{ name: "keeps the full duration for an invalid strength", strength: 0, expected: 1 },
		{ name: "keeps the full duration once the strength is cleared", strength: null, expected: 1 },
	])("$name", ({ strength, expected }) => {
		const { drawer } = setup();
		drawer.setSwipeStrength(0.4);
		expect(drawer.popupSwipeStrength).toBe(1);
		drawer.setViewportElement(element("viewport"));
		drawer.setSwipeStrength(strength);
		expect(drawer.popupSwipeStrength).toBe(expected);
	});

	describe("snap points", () => {
		it("resets the active snap point when closing", () => {
			const { drawer, dialog, props } = setup({ snapPoints: ["100px", "300px", 1], snapPoint: 1 });
			dialog.popup.setOpen(false, close());
			flushSync();
			expect(props.snapPoint).toBe("100px");
			expect(drawer.activeSnapPoint).toBe("100px");
		});

		it("resets to the default snap point when provided", () => {
			const { drawer, dialog } = setup({
				snapPoints: ["100px", "300px", 1],
				defaultSnapPoint: "300px",
			});
			expect(drawer.activeSnapPoint).toBe("300px");
			drawer.setActiveSnapPoint(1, none());
			dialog.popup.setOpen(false, close());
			flushSync();
			expect(drawer.activeSnapPoint).toBe("300px");
		});

		it("provides event details when snap point changes", () => {
			const onSnapPointChange = vi.fn();
			const { dialog } = setup({
				snapPoints: ["100px", "300px", 1],
				snapPoint: 1,
				onSnapPointChange,
			});
			dialog.popup.setOpen(false, close());
			expect(onSnapPointChange).toHaveBeenCalledWith(
				"100px",
				expect.objectContaining({ reason: REASONS.closePress }),
			);
		});

		it("does not reset snap point when a close is canceled", () => {
			const { drawer, dialog } = setup({
				snapPoints: ["100px", "300px", 1],
				snapPoint: 1,
				onOpenChange: (open, details) => {
					if (!open) {
						details.cancel();
					}
				},
			});
			dialog.popup.setOpen(false, close());
			flushSync();
			expect(dialog.popup.open).toBe(true);
			expect(drawer.activeSnapPoint).toBe(1);
		});

		it("honors canceled snap point changes and falls back from invalid uncontrolled values", () => {
			const onSnapPointChange = vi.fn((next: unknown, details: { cancel(): void }) => {
				if (next === "100px") {
					details.cancel();
				}
			});
			const { drawer } = setup({
				defaultSnapPoint: "300px",
				snapPoints: ["100px", "300px"],
				onSnapPointChange,
			});
			expect(drawer.activeSnapPoint).toBe("300px");
			drawer.setActiveSnapPoint("100px", none());
			expect(drawer.activeSnapPoint).toBe("300px");
			drawer.setActiveSnapPoint(999, none());
			expect(drawer.activeSnapPoint).toBe("300px");
			expect(onSnapPointChange).toHaveBeenLastCalledWith(
				999,
				expect.objectContaining({ reason: REASONS.none }),
			);
		});

		it("places the active snap point once the viewport and popup are measured", () => {
			const { drawer } = setup({ snapPoints: [0.5, 200, "2rem"], snapPoint: 200 });
			expect(drawer.activeSnapPointOffset).toBe(null);
			drawer.measureViewport(400, 16);
			drawer.stack.measurePopup(300);
			expect(drawer.activeSnapPointOffset).toBe(100);
			expect(drawer.snapPointOffset).toBe(100);
			expect(drawer.expanded).toBe(false);
		});

		it("applies a negative snap point offset to upward drawers", () => {
			const { drawer } = setup({
				swipeDirection: "up",
				snapPoints: ["100px", 1],
				snapPoint: "100px",
			});
			drawer.measureViewport(400, 16);
			drawer.stack.measurePopup(300);
			expect(drawer.snapPointOffset).toBe(-200);
		});

		it("is expanded at the full-height snap point", () => {
			const { drawer } = setup({ snapPoints: ["100px", 1], defaultSnapPoint: 1 });
			expect(drawer.expanded).toBe(true);
		});
	});
});
