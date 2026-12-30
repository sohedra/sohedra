import { describe, expect, it } from "vitest";

import type { DrawerSnapPoint } from "../../../src/index.js";
import { type DrawerAppProps, drawDrawer } from "../../kit/kit-drawer.js";

/** A sheet of 16 rows on a screen of 24, open: its top row is 8 when it shows whole. */
async function draw({ root, popup, ...props }: DrawerAppProps = {}) {
	const drawer = await drawDrawer({
		...props,
		root: { defaultOpen: true, ...root },
		popup: { height: 16, ...popup },
	});
	return { ...drawer, top: () => drawer.boxOf("popup")[1] };
}

describe("Drawer.Root", () => {
	it.each([
		["a share of the screen", 0.5, 12],
		["rows", 6, 18],
		["a text of rows", "4rem", 20],
		["a text of pixels, a row each", "5px", 19],
		["more than its height", 30, 8],
	] as const)("moves down to a snap point in %s", async (_, snapPoint, top) => {
		const drawer = await draw({ snapPoint, root: { snapPoints: [snapPoint, 1] } });
		expect(drawer.top()).toBe(top);
	});

	it("starts at `defaultSnapPoint`, else at the first one, and follows `snapPoint`", async () => {
		const first = await draw({ root: { snapPoints: [4, 10] } });
		expect(first.top()).toBe(20);
		const chosen = await draw({ root: { snapPoints: [4, 10], defaultSnapPoint: 10 } });
		expect(chosen.top()).toBe(14);
		const { props, act, top, log } = await draw({ snapPoint: 4, root: { snapPoints: [4, 10] } });
		props.snapPoint = 10;
		await act();
		expect(top()).toBe(14);
		expect(log).toEqual([]);
	});

	it("keeps its share of a screen that changes its size", async () => {
		const { setup, act, top } = await draw({
			root: { snapPoints: [0.25, 0.5], defaultSnapPoint: 0.5 },
		});
		expect(top()).toBe(12);
		await act(() => setup.resize(60, 20));
		expect(top()).toBe(10);
	});

	it("goes back to its default snap point as it closes, however it does", async () => {
		const { log, app, click, press, top } = await draw({
			snapPoint: 1,
			root: { snapPoints: [0.5, 1] },
		});
		await click("close");
		await click("trigger");
		expect(top()).toBe(12);
		expect(app.snappedTo()).toBe(0.5);
		expect(log).toEqual(["false:close-press", "snap 0.5:close-press", "true:trigger-press"]);
		await press("Escape");
		expect(log.at(-1)).toBe("snap 0.5:escape-key");
	});

	it("stays at its snap point when the app cancels the close", async () => {
		const { log, press, top } = await draw({
			snapPoint: 1,
			root: { snapPoints: [0.5, 1], onOpenChange: (_, details) => details.cancel() },
		});
		await press("Escape");
		expect(top()).toBe(8);
		expect(log).toEqual(["false:escape-key"]);
	});

	it.each([true, false])(
		"is drawn nowhere before it is placed, kept mounted: %s",
		async (keepMounted) => {
			const { setup, click, act, press } = await draw({
				keepMounted,
				root: { defaultOpen: false, snapPoints: [6, 1] },
			});
			const drawnAt = new Set<number>();
			setup.renderer.on("frame", () => {
				const row = setup
					.captureCharFrame()
					.split("\n")
					.findIndex((line) => line.startsWith("╭"));
				if (row !== -1) {
					drawnAt.add(row);
				}
			});
			await click("trigger");
			await press("Escape");
			await act(() => setup.resize(60, 20));
			await click("trigger");
			expect([...drawnAt]).toEqual([18, 14]);
		},
	);

	it("keeps the opacity it was given", async () => {
		const { find } = await draw({ popup: { opacity: 0.5 }, root: { snapPoints: [6] } });
		expect(find("popup")!.opacity).toBe(0.5);
	});

	it.each([
		{ by: "none", popup: { height: 16 }, top: 12 },
		{ by: "its own position", popup: { position: "absolute", top: 8, height: 16 }, top: 20 },
	] as const)(
		"measures the screen without a Viewport, placed by $by, and leaves the page the mouse",
		async ({ popup, top }) => {
			const drawer = await draw({
				viewport: false,
				backdrop: false,
				popup,
				root: { modal: false, disablePointerDismissal: true, snapPoints: [4] },
			});
			expect(drawer.top()).toBe(top);
			await drawer.click("page");
			expect(drawer.log).toEqual(["page"]);
		},
	);

	describe("dragged", () => {
		const POINTS: DrawerSnapPoint[] = [4, 10, 16];

		it("settles at the nearest snap point, up and down", async () => {
			const { log, app, drag, top } = await draw({ snapPoint: 4, root: { snapPoints: POINTS } });
			await drag("title", 0, -5);
			expect(top()).toBe(14);
			expect(app.snappedTo()).toBe(10);
			await drag("title", 0, -2);
			expect(top()).toBe(14);
			await drag("title", 0, 4);
			expect(top()).toBe(20);
			expect(log).toEqual(["snap 10:swipe", "snap 10:swipe", "snap 4:swipe"]);
		});

		it("follows the mouse, and hardly past where it shows whole", async () => {
			const { grab, pull, top, rest, letGo } = await draw({
				snapPoint: 10,
				root: { snapPoints: POINTS },
			});
			await grab("title");
			await pull(0, -4);
			expect(top()).toBe(10);
			await pull(0, -4);
			expect(top()).toBe(8);
			await rest();
			await letGo();
			expect(top()).toBe(8);
		});

		it("closes when it is let go nearer to closed than to its lowest", async () => {
			const { log, app, drag, click, isOpen, top } = await draw({
				snapPoint: 10,
				root: { snapPoints: POINTS },
			});
			await drag("title", 0, 9);
			expect(isOpen()).toBe(false);
			expect(log).toEqual(["snap null:swipe", "false:swipe", "snap 4:swipe"]);
			expect(app.snappedTo()).toBe(4);
			await click("trigger");
			expect(top()).toBe(20);
		});

		it("goes past a snap point by a fling, but with `snapToSequentialPoints`", async () => {
			const fling = async (snapToSequentialPoints: boolean) => {
				const drawer = await draw({
					snapPoint: 4,
					root: { snapPoints: POINTS, snapToSequentialPoints },
				});
				await drawer.grab("title");
				await drawer.pull(0, -3);
				await drawer.letGo();
				return drawer.app.snappedTo();
			};
			expect(await fling(false)).toBe(16);
			expect(await fling(true)).toBe(10);
		});

		it("goes back to its snap point when the app cancels the close or the change", async () => {
			const canceled = await draw({
				snapPoint: 10,
				root: { snapPoints: POINTS, onOpenChange: (_, details) => details.cancel() },
			});
			await canceled.drag("title", 0, 9);
			expect(canceled.top()).toBe(14);
			expect(canceled.app.snappedTo()).toBe(10);
			const kept = await draw({
				snapPoint: 10,
				root: { snapPoints: POINTS, onSnapPointChange: (_, details) => details.cancel() },
			});
			await kept.drag("title", 0, 9);
			expect(kept.top()).toBe(14);
			expect(kept.isOpen()).toBe(true);
			await kept.drag("title", 0, -6);
			expect(kept.top()).toBe(14);
		});
	});
});
