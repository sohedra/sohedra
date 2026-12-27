// Drawer.Viewport on Lynx: a finger on the popup drags it, and the release closes the drawer, takes it to a
// snap point or lets it go back.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import DrawerDemo from "./fixtures/drawer-demo.svelte";
import DrawerHeld from "./fixtures/drawer-held.svelte";
import DrawerNested from "./fixtures/drawer-nested.svelte";

type Touch = "touchstart" | "touchmove" | "touchend" | "touchcancel";

const byId = (id: string) => screen.getByTestId(id);
const classOf = (id: string) => String(byId(id).attribute("class"));

/** A finger's event on the part `id`, `x` and `y` from where it went down: the part goes with it. */
async function touch(type: Touch, x: number, y: number, id = "title") {
	await fireEvent.layout(byId(id), { left: 100 + x, top: 400 + y, width: 0, height: 0 });
	await fireEvent(byId(id), type);
}

/** Drags a finger through `points`, slowly enough not to fling, and lets it go. */
async function drag(points: readonly (readonly [number, number])[], end: Touch = "touchend") {
	await touch("touchstart", 0, 0);
	for (const [x, y] of points) await touch("touchmove", x, y);
	vi.setSystemTime(Date.now() + 2000);
	await touch(end, ...points.at(-1)!);
}

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(DrawerDemo, { props: { log, defaultOpen: true, ...props } });
	await fireEvent.layout(byId("viewport"), { left: 0, top: 0, width: 400, height: 800 });
	await fireEvent.layout(byId("popup"), { left: 0, top: 0, width: 400, height: 400 });
	return log;
}

/** Android's Back, which it asks the layer of the part `id` with. */
async function back(id: string) {
	let layer = byId(id);
	while (layer.tag !== "overlay") layer = layer.parent!;
	await fireEvent(layer, "requestclose");
}

const movedBy = (y: number) => ({ "--drawer-swipe-movement-y": `${y}px` });

describe("Drawer.Viewport", () => {
	// A slow drag takes 2 seconds: how fast a finger was decides as much as how far.
	beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"] }));
	afterEach(() => void vi.useRealTimers());

	it("has the popup follow a finger, and the backdrop its progress", async () => {
		await draw();
		await touch("touchstart", 0, 0);
		await touch("touchmove", 0, 1);
		await touch("touchmove", 0, 4);
		expect(classOf("popup")).not.toContain("ui-swiping");
		await touch("touchmove", 3, 101);
		// It counts from the finger's first move.
		expect(byId("popup")).toHaveStyle({ ...movedBy(100), transition: "none" });
		expect(classOf("popup")).toContain("ui-swiping");
		expect(byId("backdrop")).toHaveStyle({
			"--drawer-swipe-progress": "0.25",
			"--drawer-swipe-remaining": "0.75",
			// It still covers the page.
			position: "absolute",
		});
	});

	it("closes past half of the popup, and goes back before", async () => {
		const log = await draw();
		await drag([
			[0, 1],
			[0, 180],
		]);
		expect(log).toEqual([]);
		expect(byId("popup")).toHaveStyle(movedBy(0));
		await drag([
			[0, 1],
			[0, 230],
		]);
		expect(log).toEqual(["false:swipe"]);
	});

	it("closes on a fling, however short", async () => {
		const log = await draw();
		await touch("touchstart", 0, 0);
		await touch("touchmove", 0, 1);
		vi.setSystemTime(Date.now() + 40);
		await touch("touchmove", 0, 60);
		await touch("touchend", 0, 60);
		expect(log).toEqual(["false:swipe"]);
	});

	it.each([
		{
			name: "along the other axis",
			points: [
				[1, 0],
				[80, 20],
				[90, 300],
			],
			end: "touchend",
		},
		{
			name: "that a scroller takes over",
			points: [
				[0, 1],
				[0, 300],
			],
			end: "touchcancel",
		},
	] as const)("leaves the drawer alone for a finger $name", async ({ points, end }) => {
		const log = await draw();
		await drag(points, end);
		expect(log).toEqual([]);
		expect(byId("popup")).toHaveStyle(movedBy(0));
	});

	it("goes to the nearest snap point, and closes below the last", async () => {
		const log = await draw({ snapPoints: [0.25, 0.5], defaultSnapPoint: 0.25 });
		expect(byId("popup")).toHaveStyle({ "--drawer-snap-point-offset": "200px" });
		await drag([
			[0, -1],
			[0, -140],
		]);
		expect(log).toEqual(["snap:0.5:swipe"]);
		expect(byId("popup")).toHaveStyle({ "--drawer-snap-point-offset": "0px", ...movedBy(0) });
		await drag([
			[0, 1],
			[0, 350],
		]);
		expect(log).toContain("false:swipe");
	});

	it("stays when its close is canceled", async () => {
		const close = [
			[0, 1],
			[0, 300],
		] as const;
		await draw({ onOpenChange: (_: boolean, details: { cancel(): void }) => details.cancel() });
		await drag(close);
		expect(byId("popup")).toHaveStyle(movedBy(0));
		expect(classOf("popup")).toContain("ui-open");
	});

	it("starts afresh with a new finger, after one whose end Lynx never told", async () => {
		const log = await draw();
		await touch("touchstart", 0, 0);
		await touch("touchmove", 0, 1);
		await touch("touchmove", 0, 30);
		await touch("touchstart", 0, 280);
		expect(byId("popup")).toHaveStyle(movedBy(0));
		await touch("touchmove", 0, 281);
		await touch("touchend", 0, 281);
		expect(log).toEqual([]);
	});

	it("keeps its snap point when it closes under the finger", async () => {
		const log = await draw({
			snapPoints: [0.25, 0.5],
			defaultSnapPoint: 0.25,
			// It still animates out as the finger lifts.
			onOpenChange: (_: boolean, details: { preventUnmountOnClose(): void }) =>
				details.preventUnmountOnClose(),
		});
		await touch("touchstart", 0, 0);
		await touch("touchmove", 0, -1);
		await touch("touchmove", 0, -140);
		await back("popup");
		expect(classOf("popup")).toContain("ui-closed");
		expect(classOf("popup")).not.toContain("ui-swiping");
		await touch("touchend", 0, -140);
		expect(log.filter((entry) => entry.includes("swipe"))).toEqual([]);
	});

	it("stays when `open` is held", async () => {
		await render(DrawerHeld);
		await fireEvent.layout(byId("popup"), { left: 0, top: 0, width: 400, height: 400 });
		await drag([
			[0, 1],
			[0, 300],
		]);
		await expect.poll(() => byId("popup").style("--drawer-swipe-movement-y")).toBe("0px");
		expect(classOf("popup")).toContain("ui-open");
	});

	it("tells a drawer around it that it is swiped", async () => {
		await render(DrawerNested);
		await userEvent.tap(byId("trigger"));
		await userEvent.tap(byId("inner-trigger"));
		await fireEvent.layout(byId("inner-popup"), { left: 0, top: 0, width: 400, height: 400 });
		await touch("touchstart", 0, 0, "inner-close");
		await touch("touchmove", 0, 1, "inner-close");
		await touch("touchmove", 0, 60, "inner-close");
		expect(classOf("popup")).toContain("ui-nested-drawer-swiping");
		await touch("touchcancel", 0, 60, "inner-close");
		expect(classOf("popup")).not.toContain("ui-nested-drawer-swiping");
	});

	it("tells a drawer around it no more once it closed under the finger", async () => {
		await render(DrawerNested);
		await userEvent.tap(byId("trigger"));
		await userEvent.tap(byId("inner-trigger"));
		await fireEvent.layout(byId("inner-popup"), { left: 0, top: 0, width: 400, height: 400 });
		await touch("touchstart", 0, 0, "inner-close");
		await touch("touchmove", 0, 1, "inner-close");
		await touch("touchmove", 0, 60, "inner-close");
		expect(classOf("popup")).toContain("ui-nested-drawer-swiping");
		await back("inner-popup");
		expect(classOf("popup")).not.toContain("ui-nested-drawer-swiping");
	});
});
