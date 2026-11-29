// Drawer.Root: its borrowed parts, the swipe threshold, handles and remounts, the active snap point
// and its changes, and what a swipe's release does with snap points and dismissal.

import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import {
	Drawer,
	DrawerCloseDataAttributes,
	DrawerTriggerDataAttributes,
} from "#lib/components/drawer/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import {
	setupSwipeTestEnv,
	simulateTimedDownSwipe,
	simulateTimedRightSwipe,
	simulateTimedSwipe,
	type TimedSwipeStep,
} from "../../kit/kit-swipe.js";
import DrawerBorrowedParts from "./fixtures/drawer-borrowed-parts.svelte";
import DrawerDemoTree from "./fixtures/drawer-demo-tree.svelte";
import DrawerHandleCase from "./fixtures/drawer-handle-case.svelte";
import DrawerSnapPointControlsRoot from "./fixtures/drawer-snap-point-controls-root.svelte";

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const SNAP_POINTS = ["100px", "300px", 1];
/** `SnapPointGestureCase`: a 600px popup in a 600px viewport with three snap points. */
const gestureCase = (snapPoint: string | number | null, rootProps = {}, props = {}) => ({
	snapPoint,
	includeBackdrop: true,
	rootProps: { snapPoints: SNAP_POINTS, swipeDirection: "down" as const, ...rootProps },
	viewportStyle: "height: 600px",
	popupStyle: "height: 600px",
	...props,
});

describe("Drawer.Root", () => {
	let env: ReturnType<typeof setupSwipeTestEnv>;

	beforeEach(() => {
		env = setupSwipeTestEnv();
	});

	afterEach(() => {
		env.cleanup();
	});

	async function swipe(steps: TimedSwipeStep[]) {
		env.pointAt(page.getByTestId("popup").element());
		await simulateTimedSwipe(page.getByTestId("viewport").element(), steps);
	}

	it("exposes the attributes rendered by borrowed trigger and close parts", async () => {
		await render(DrawerBorrowedParts);
		expect(page.getByRole("button", { name: "Disabled", exact: true }).element()).toHaveAttribute(
			DrawerTriggerDataAttributes.disabled,
		);
		expect(page.getByRole("button", { name: "Close", exact: true }).element()).toHaveAttribute(
			DrawerCloseDataAttributes.disabled,
		);
		const trigger = page.getByRole("button", { name: "Open", exact: true }).element();
		await userEvent.click(trigger);
		expect(trigger).toHaveAttribute(DrawerTriggerDataAttributes.popupOpen);
	});

	it("uses a size-based swipe threshold", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerDemoTree, { onOpenChange, rootProps: { swipeDirection: "right" } });
		const popup = page.getByTestId("popup").element();
		popup.style.width = "200px";
		env.pointAt(popup);
		const viewport = page.getByTestId("viewport").element();

		await simulateTimedRightSwipe(viewport, 100, 190, 1000, 1100, 1600);
		expect(onOpenChange).not.toHaveBeenCalled();

		await simulateTimedRightSwipe(viewport, 100, 220, 2000, 2100, 2600);
		expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
	});

	it("supports detached triggers with handles", async () => {
		const handle = Drawer.createHandle<number>();
		await render(DrawerHandleCase, { handle });
		expect(page.getByTestId("popup-payload").query()).toBe(null);

		dispatch(page.getByRole("button", { name: "Trigger 1", exact: true }).element(), "click");
		await vi.waitFor(() =>
			expect(page.getByTestId("popup-payload").element().textContent).toBe("1"),
		);

		dispatch(page.getByText("Close", { exact: true }).element(), "click");
		await vi.waitFor(() => expect(page.getByTestId("popup-payload").query()).toBe(null));

		dispatch(page.getByRole("button", { name: "Trigger 2", exact: true }).element(), "click");
		await vi.waitFor(() =>
			expect(page.getByTestId("popup-payload").element().textContent).toBe("2"),
		);
	});

	it("supports imperative actions with handles", async () => {
		const handle = Drawer.createHandle<number>();
		await render(DrawerHandleCase, { handle });
		const trigger1 = page.getByRole("button", { name: "Trigger 1", exact: true }).element();
		const trigger2 = page.getByRole("button", { name: "Trigger 2", exact: true }).element();

		handle.open("trigger-2");
		await settle();
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).not.toBe(null));
		expect(page.getByTestId("popup-payload").element().textContent).toBe("2");
		expect(trigger2).toHaveAttribute("aria-expanded", "true");
		expect(trigger2.getAttribute("aria-controls")).toBe(page.getByRole("dialog").element().id);
		expect(trigger1).toHaveAttribute("aria-expanded", "false");

		handle.close();
		await settle();
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
		expect(trigger2).toHaveAttribute("aria-expanded", "false");

		handle.openWithPayload(8);
		await settle();
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).not.toBe(null));
		expect(page.getByTestId("popup-payload").element().textContent).toBe("8");
		expect(trigger1).toHaveAttribute("aria-expanded", "false");
		expect(trigger2).toHaveAttribute("aria-expanded", "false");
	});

	it("attaches fresh root state when a handle-backed root remounts", async () => {
		// A page's styles put the popup above its modal backdrop.
		liftPopups();
		const handle = Drawer.createHandle<number>();
		await render(DrawerHandleCase, { handle, remountable: true });
		const trigger = page.getByRole("button", { name: "Trigger 1", exact: true }).element();
		expect(page.getByTestId("payload").element().textContent).toBe("No payload");

		await userEvent.click(trigger);
		await vi.waitFor(() => expect(page.getByRole("dialog").element()).toBeVisible());
		expect(page.getByTestId("payload").element().textContent).toBe("1");

		await userEvent.click(
			page.getByRole("button", { name: "Unmount root", exact: true }).element(),
		);
		expect(handle.isOpen).toBe(false);
		expect(page.getByRole("dialog").query()).toBe(null);

		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		handle.openWithPayload(8);
		handle.open("trigger-1");
		handle.close();
		const detached = warn.mock.calls.filter(
			([message]) =>
				typeof message === "string" && message.includes("no root using this handle is mounted"),
		);
		warn.mockRestore();
		expect(handle.isOpen).toBe(false);
		expect(detached).toHaveLength(3);

		await userEvent.click(
			page.getByRole("button", { name: "Remount root", exact: true }).element(),
		);
		expect(page.getByTestId("payload").element().textContent).toBe("No payload");
		await vi.waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
		expect(trigger).not.toHaveAttribute("aria-controls");

		await userEvent.click(trigger);
		await vi.waitFor(() => expect(page.getByRole("dialog").element()).toBeVisible());
		expect(page.getByTestId("payload").element().textContent).toBe("1");
		expect(trigger.getAttribute("aria-controls")).toBe(page.getByRole("dialog").element().id);
	});

	it("synchronizes trigger aria-controls with the popup id", async () => {
		await render(DrawerDemoTree, { open: false, includeTrigger: true });
		const trigger = page.getByTestId("trigger").element();
		await userEvent.click(trigger);
		await vi.waitFor(() => expect(page.getByRole("dialog").element()).not.toBe(null));
		expect(trigger.getAttribute("aria-controls")).toBe(page.getByTestId("popup").element().id);
	});

	it("resets the active snap point when closing", async () => {
		await render(DrawerDemoTree, { snapPoint: 1, rootProps: { snapPoints: SNAP_POINTS } });
		dispatch(page.getByTestId("close").element(), "click");
		await vi.waitFor(() =>
			expect(page.getByTestId("active-snap").element().textContent).toBe("100px"),
		);
	});

	it("provides event details when snap point changes", async () => {
		const onSnapPointChange = vi.fn();
		await render(DrawerDemoTree, {
			snapPoint: 1,
			rootProps: { snapPoints: SNAP_POINTS, onSnapPointChange },
		});
		dispatch(page.getByTestId("close").element(), "click");
		expect(onSnapPointChange).toHaveBeenCalled();
		expect(onSnapPointChange.mock.calls[0][1].reason).toBe("close-press");
	});

	it("does not reset snap point when a close is canceled", async () => {
		await render(DrawerDemoTree, {
			snapPoint: 1,
			cancelClose: true,
			rootProps: { snapPoints: SNAP_POINTS },
		});
		dispatch(page.getByTestId("close").element(), "click");
		expect(page.getByTestId("active-snap").element().textContent).toBe("1");
	});

	it("honors canceled snap point changes and falls back from invalid uncontrolled values", async () => {
		const onSnapPointChange = vi.fn((next: unknown, details: { cancel(): void }) => {
			if (next === "100px") {
				details.cancel();
			}
		});
		await render(DrawerSnapPointControlsRoot, {
			rootProps: {
				defaultSnapPoint: "300px",
				onSnapPointChange,
				snapPoints: ["100px", "300px"],
			},
		});
		const output = page.getByTestId("context-active-snap-point").element();
		expect(output.textContent).toBe("300px");
		await userEvent.click(
			page.getByRole("button", { name: "Set canceled snap point", exact: true }).element(),
		);
		expect(output.textContent).toBe("300px");
		await userEvent.click(
			page.getByRole("button", { name: "Set invalid snap point", exact: true }).element(),
		);
		expect(output.textContent).toBe("300px");
		expect(onSnapPointChange).toHaveBeenLastCalledWith(
			999,
			expect.objectContaining({ reason: "none" }),
		);
	});

	it("throws a descriptive error when the root context is missing", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		try {
			await expect(render(Drawer.Backdrop as never)).rejects.toThrow(
				"Sohedra: <Drawer.Backdrop> must be placed within <Drawer.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("clears swipe-dismiss styles when swipe close is canceled", async () => {
		await render(DrawerDemoTree, {
			cancelSwipeClose: true,
			includeBackdrop: true,
			viewportStyle: "height: 300px",
			popupStyle: "height: 200px",
		});
		const popup = page.getByTestId("popup").element();
		const backdrop = page.getByTestId("backdrop").element();
		env.pointAt(popup);
		await simulateTimedDownSwipe(
			page.getByTestId("viewport").element(),
			100,
			250,
			1000,
			1010,
			1040,
		);

		expect(popup).not.toHaveAttribute("data-swipe-dismiss");
		expect(backdrop).not.toHaveAttribute("data-swipe-dismiss");
		expect(popup).not.toHaveAttribute("data-ending-style");
		expect(backdrop).not.toHaveAttribute("data-swiping");
		expect(popup).toHaveAttribute("data-open", "");
		expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
	});

	it("does not dismiss a controlled drawer via swipe when open is always true", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerDemoTree, {
			onOpenChange,
			rejectClose: true,
			includeBackdrop: true,
			viewportStyle: "height: 300px",
			popupStyle: "height: 200px",
		});
		const popup = page.getByTestId("popup").element();
		const backdrop = page.getByTestId("backdrop").element();
		env.pointAt(popup);
		await simulateTimedDownSwipe(
			page.getByTestId("viewport").element(),
			100,
			250,
			1000,
			1010,
			1040,
		);
		expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());

		await frame();
		await frame();
		expect(popup).not.toHaveAttribute("data-swipe-dismiss");
		expect(backdrop).not.toHaveAttribute("data-swipe-dismiss");
		expect(popup).not.toHaveAttribute("data-ending-style");
		expect(popup).toHaveAttribute("data-open", "");
	});

	it("does not restore snap point when a controlled swipe close is accepted by the parent", async () => {
		await render(DrawerDemoTree, gestureCase("300px"));
		env.pointAt(page.getByTestId("popup").element());
		await simulateTimedDownSwipe(
			page.getByTestId("viewport").element(),
			100,
			260,
			1000,
			1010,
			1040,
		);
		expect(page.getByTestId("active-snap").element().textContent).toBe("100px");
	});

	it("restores snap point and swipe offsets when swipe close is canceled", async () => {
		await render(DrawerDemoTree, gestureCase("100px", {}, { cancelSwipeClose: true }));
		const popup = page.getByTestId("popup").element();
		env.pointAt(popup);
		await simulateTimedDownSwipe(
			page.getByTestId("viewport").element(),
			100,
			260,
			1000,
			1010,
			1040,
		);

		expect(page.getByTestId("active-snap").element().textContent).toBe("100px");
		expect(popup).toHaveAttribute("data-open", "");
		expect(popup).not.toHaveAttribute("data-swipe-dismiss");
		expect(popup).not.toHaveAttribute("data-ending-style");
		expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
	});

	it("damps active snap point overshoot after the swipe direction is established", async () => {
		await render(DrawerDemoTree, {
			rootProps: { defaultSnapPoint: 1, snapPoints: ["100px", 1], swipeDirection: "down" },
			viewportStyle: "height: 400px",
			popupStyle: "height: 400px",
		});
		const viewport = page.getByTestId("viewport").element();
		const popup = page.getByTestId("popup").element();
		env.pointAt(popup);
		const init = { button: 0, buttons: 1, pointerId: 1, clientX: 100, pointerType: "mouse" };
		dispatch(viewport, "pointerdown", { ...init, clientY: 200 });
		dispatch(viewport, "pointermove", { ...init, clientY: 200 });
		dispatch(viewport, "pointermove", { ...init, clientY: 100 });
		dispatch(viewport, "pointermove", { ...init, clientY: 50 });

		expect(popup.style.transform).toBe("");
		expect(
			Number.parseFloat(popup.style.getPropertyValue("--drawer-swipe-movement-y")),
		).toBeCloseTo(-Math.sqrt(150));
	});

	it("allows dragging past a snap point when snapToSequentialPoints is enabled", async () => {
		await render(DrawerDemoTree, gestureCase("100px", { snapToSequentialPoints: true }));
		env.pointAt(page.getByTestId("popup").element());
		await simulateTimedDownSwipe(page.getByTestId("viewport").element(), 500, 50, 1000, 1010, 1040);
		expect(page.getByTestId("active-snap").element().textContent).toBe("1");
	});

	it.each([false, true])(
		"advances on a short flick with a trailing stationary sample: %s",
		async (phantom) => {
			await render(DrawerDemoTree, gestureCase("100px", { snapToSequentialPoints: true }));
			await swipe([
				{ type: "down", x: 100, y: 500, time: 992 },
				{ type: "move", x: 100, y: 500, time: 1000 },
				{ type: "move", x: 100, y: 488, time: 1016 },
				{ type: "move", x: 100, y: 476, time: 1032 },
				{ type: "move", x: 100, y: 464, time: 1048 },
				...(phantom ? [{ type: "move" as const, x: 100, y: 463.5, time: 1064 }] : []),
				{ type: "up", x: 100, y: phantom ? 463.5 : 464, time: phantom ? 1072 : 1056 },
			]);
			expect(page.getByTestId("active-snap").element().textContent).toBe("300px");
		},
	);

	it("stays on the current snap point after repeated stationary samples", async () => {
		await render(DrawerDemoTree, gestureCase("100px", { snapToSequentialPoints: true }));
		await swipe([
			{ type: "down", x: 100, y: 500, time: 992 },
			{ type: "move", x: 100, y: 500, time: 1000 },
			{ type: "move", x: 100, y: 460, time: 1016 },
			{ type: "move", x: 100, y: 460, time: 1032 },
			{ type: "move", x: 100, y: 460, time: 1048 },
			{ type: "move", x: 100, y: 460, time: 1064 },
			{ type: "up", x: 100, y: 460, time: 1072 },
		]);
		expect(page.getByTestId("active-snap").element().textContent).toBe("100px");
	});

	it("advances to the next snap point on fast flicks when snapToSequentialPoints is enabled", async () => {
		await render(DrawerDemoTree, gestureCase("100px", { snapToSequentialPoints: true }));
		env.pointAt(page.getByTestId("popup").element());
		await simulateTimedDownSwipe(
			page.getByTestId("viewport").element(),
			500,
			460,
			2000,
			2010,
			2050,
		);
		expect(page.getByTestId("active-snap").element().textContent).toBe("300px");
	});

	it("keeps the drawer open on low-velocity swipes near a snap point", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerDemoTree, gestureCase("100px", {}, { onOpenChange }));
		env.pointAt(page.getByTestId("popup").element());
		await simulateTimedDownSwipe(
			page.getByTestId("viewport").element(),
			100,
			120,
			1000,
			1005,
			1035,
			1015,
		);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(page.getByTestId("active-snap").element().textContent).toBe("100px");
	});

	it("keeps the drawer open when the release velocity reverses during an upward swipe", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerDemoTree, gestureCase("100px", {}, { onOpenChange }));
		await swipe([
			{ type: "down", x: 100, y: 300, time: 1000 },
			{ type: "move", x: 100, y: 299, time: 1003 },
			{ type: "move", x: 100, y: 120, time: 1010 },
			{ type: "move", x: 100, y: 140, time: 1015 },
			{ type: "up", x: 100, y: 140, time: 1025 },
		]);
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("chooses the nearest sequential snap point on a slow drag", async () => {
		await render(DrawerDemoTree, gestureCase("100px", { snapToSequentialPoints: true }));
		await swipe([
			{ type: "down", x: 100, y: 500, time: 1000 },
			{ type: "move", x: 100, y: 499, time: 1010 },
			{ type: "move", x: 100, y: 350, time: 2010 },
			{ type: "up", x: 100, y: 350, time: 2011 },
		]);
		expect(page.getByTestId("active-snap").element().textContent).toBe("300px");
	});

	it("advances a sequential snap point toward dismissal", async () => {
		await render(DrawerDemoTree, gestureCase(1, { snapToSequentialPoints: true }));
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 101, time: 1010 },
			{ type: "move", x: 100, y: 140, time: 1020 },
			{ type: "up", x: 100, y: 140, time: 1021 },
		]);
		expect(page.getByTestId("active-snap").element().textContent).toBe("300px");
	});

	it.each([
		["dismisses past the final sequential snap point", 160, 1020, true],
		["dismisses when a slow snap-point drag ends closer to closed", 180, 2010, true],
		["dismisses a non-sequential snap point when closed is nearest", 180, 2010, false],
	] as const)("%s", async (_name, endY, moveTime, sequential) => {
		await render(DrawerDemoTree, gestureCase("100px", { snapToSequentialPoints: sequential }));
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 101, time: 1010 },
			{ type: "move", x: 100, y: endY, time: moveTime },
			{ type: "up", x: 100, y: endY, time: moveTime + 1 },
		]);
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("dismisses from upward snap points using upward velocity", async () => {
		await render(DrawerDemoTree, gestureCase("100px", { swipeDirection: "up" }));
		await swipe([
			{ type: "down", x: 100, y: 500, time: 1000 },
			{ type: "move", x: 100, y: 499, time: 1010 },
			{ type: "move", x: 100, y: 420, time: 1020 },
			{ type: "up", x: 100, y: 420, time: 1021 },
		]);
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("opens from a controlled null snap point", async () => {
		await render(DrawerDemoTree, gestureCase(null));
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 99, time: 1010 },
			{ type: "move", x: 100, y: 60, time: 1020 },
			{ type: "up", x: 100, y: 60, time: 1021 },
		]);
		expect(page.getByTestId("active-snap").element().textContent).toBe("1");
	});

	it("dismisses from a controlled null snap point", async () => {
		await render(DrawerDemoTree, gestureCase(null));
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 101, time: 1010 },
			{ type: "move", x: 100, y: 160, time: 1020 },
			{ type: "up", x: 100, y: 160, time: 1021 },
		]);
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("keeps the first sequential snap point on a fast opening flick", async () => {
		await render(DrawerDemoTree, gestureCase(1, { snapToSequentialPoints: true }));
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 99, time: 1010 },
			{ type: "move", x: 100, y: 40, time: 1020 },
			{ type: "up", x: 100, y: 40, time: 1021 },
		]);
		expect(page.getByTestId("active-snap").element().textContent).toBe("1");
	});

	it("keeps the current snap point after a sub-threshold drag", async () => {
		await render(DrawerDemoTree, gestureCase("300px"));
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 101, time: 1010 },
			{ type: "move", x: 100, y: 105, time: 2010 },
			{ type: "up", x: 100, y: 105, time: 2011 },
		]);
		expect(page.getByTestId("active-snap").element().textContent).toBe("300px");
	});

	it("finishes a controlled accepted dismissal while kept mounted", async () => {
		await render(
			DrawerDemoTree,
			gestureCase("100px", { snapToSequentialPoints: true }, { keepMounted: true }),
		);
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 101, time: 1010 },
			{ type: "move", x: 100, y: 160, time: 1020 },
			{ type: "up", x: 100, y: 160, time: 1021 },
		]);
		await frame();
		await vi.waitFor(() =>
			expect(page.getByTestId("popup").element()).toHaveAttribute("data-closed", ""),
		);
	});

	it("restores a snap point when a controlled parent rejects dismissal", async () => {
		await render(DrawerDemoTree, gestureCase("300px", {}, { rejectClose: true }));
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 101, time: 1010 },
			{ type: "move", x: 100, y: 160, time: 1020 },
			{ type: "up", x: 100, y: 160, time: 1021 },
		]);
		await frame();
		await frame();
		expect(page.getByTestId("active-snap").element().textContent).toBe("300px");
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");
	});

	it("closes an uncontrolled drawer after a slow long drag", async () => {
		await render(DrawerDemoTree, { popupStyle: "height: 200px" });
		await swipe([
			{ type: "down", x: 100, y: 100, time: 1000 },
			{ type: "move", x: 100, y: 101, time: 1010 },
			{ type: "move", x: 100, y: 250, time: 2010 },
			{ type: "up", x: 100, y: 250, time: 2011 },
		]);
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});
});
