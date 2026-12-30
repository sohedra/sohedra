import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drag,
	drawPhone,
	drawSheet,
	fling,
	goBack,
	holdClock,
	isShown,
	layOut,
	layOutSheet,
	moved,
	putFinger,
	tap,
	variable,
	type DrawerPageProps,
} from "../../kit/kit-drawer.js";
import { later } from "../../kit/kit-time.js";

holdClock();

/** Where the popup's snap point puts it. */
const offset = () => variable("--drawer-snap-point-offset");
const snaps = (log: readonly string[]) => log.filter((entry) => entry.startsWith("snap "));
/** A sheet as high as three quarters of the screen of 800. */
const TALL = { width: 400, height: 600 };
const THREE: DrawerPageProps = { snapPoints: [0.25, 0.5, 0.75] };

describe("Drawer's snap points", () => {
	it("put the popup where they say, once Lynx has told both sizes", async () => {
		const { log } = await drawPhone({ snapPoints: [0.5, 1] });
		await tap("trigger");
		expect(classesOf("popup")).toContain("ui-starting-style");
		await layOut("popup", 400, 600);
		await later();
		expect(classesOf("popup")).toContain("ui-starting-style");
		expect(log).toEqual(["open trigger-press"]);
		await layOut("viewport", 400, 800);
		await later();
		expect(classesOf("popup")).not.toContain("ui-starting-style");
		expect(offset()).toBe("200px");
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("wait for the sizes on each opening", async () => {
		await drawPhone({ snapPoints: [0.5, 1], keepMounted: true });
		await tap("trigger");
		await layOutSheet(TALL);
		const popup = byId("popup");
		await tap("close");
		await later();
		// What Lynx still tells of the hidden popup is none of them.
		await fireEvent.layout(popup, { left: 0, top: 0, ...TALL });
		await tap("trigger");
		expect(classesOf("popup")).toContain("ui-starting-style");
		await layOutSheet({ width: 400, height: 500 });
		expect([offset(), classesOf("popup").includes("ui-starting-style")]).toEqual(["100px", false]);
	});

	it.each([
		{ point: 0.25, from: "400px" },
		{ point: 1, from: "0px" },
		{ point: 250, from: "350px" },
		{ point: "250px", from: "350px" },
		{ point: "10rem", from: "440px" },
		{ point: "all", from: "0px" },
	])("may be a part of the screen, pixels or rem: $point", async ({ point, from }) => {
		await drawSheet({ snapPoints: [point] }, TALL);
		expect(offset()).toBe(from);
	});

	it("follow the screen as the phone turns", async () => {
		await drawSheet({ snapPoints: [0.5] }, TALL);
		await layOut("viewport", 800, 400);
		expect(offset()).toBe("400px");
	});

	it("move a drawer at the top the other way", async () => {
		await drawSheet({ snapPoints: [0.5], swipeDirection: "up" }, TALL);
		expect(offset()).toBe("-200px");
	});

	it("say when the drawer is at its full height", async () => {
		const { rerender } = await drawSheet({ snapPoints: [0.5, 1], snapPoint: 0.5 }, TALL);
		expect(classesOf("popup")).not.toContain("ui-expanded");
		await rerender({ snapPoint: 1 });
		expect(classesOf("popup")).toContain("ui-expanded");
	});

	it("leave a drawer without them alone", async () => {
		await drawPhone({ defaultOpen: true });
		expect(classesOf("popup")).not.toContain("ui-starting-style");
		expect(offset()).toBe("0px");
	});

	it("start at `defaultSnapPoint`, and go back to it as the drawer closes", async () => {
		const { log } = await drawSheet({ ...THREE, defaultSnapPoint: 0.5 }, TALL);
		expect(offset()).toBe("200px");
		await drag([0, -190]);
		expect(offset()).toBe("0px");
		await goBack();
		await later();
		expect(snaps(log)).toEqual(["snap 0.75 swipe", "snap 0.5 escape-key"]);
		await tap("trigger");
		await layOutSheet(TALL);
		expect(offset()).toBe("200px");
	});
});

describe("A finger on a drawer with snap points", () => {
	it.each([
		{ y: -60, point: null, from: "400px" },
		{ y: -140, point: 0.5, from: "200px" },
		{ y: -350, point: 0.75, from: "0px" },
	])("takes it to the nearest one: $y", async ({ y, point, from }) => {
		const { log } = await drawSheet(THREE, TALL);
		expect(offset()).toBe("400px");
		await drag([0, y]);
		expect(offset()).toBe(from);
		expect(moved()).toEqual(["0px", "0px"]);
		expect(snaps(log).at(-1)).toBe(point === null ? "snap 0.25 swipe" : `snap ${point} swipe`);
	});

	it("closes it below the lowest one", async () => {
		const { log } = await drawSheet(THREE, TALL);
		await drag([0, 150]);
		expect(log.slice(1)).toEqual(["snap null swipe", "close swipe", "snap 0.25 swipe", "closed"]);
	});

	it("feels the edge once it is all the way up", async () => {
		await drawSheet({ ...THREE, defaultSnapPoint: 0.75 }, TALL);
		const finger = await putFinger(byId("grip"));
		await finger.to(0, 0);
		await finger.to(0, -100);
		expect(moved()).toEqual(["0px", "-10px"]);
	});

	it("skips one with a fling, unless they come one at a time", async () => {
		const first = await drawSheet(THREE, TALL);
		await fling(0, -100);
		expect(snaps(first.log)).toEqual(["snap 0.75 swipe"]);
		first.unmount();
		const second = await drawSheet({ ...THREE, snapToSequentialPoints: true }, TALL);
		await fling(0, -100);
		expect(snaps(second.log)).toEqual(["snap 0.5 swipe"]);
	});

	it("leaves it where it is when the app cancels the change", async () => {
		await drawSheet({ ...THREE, onSnapPointChange: (_, details) => details.cancel() }, TALL);
		await drag([0, -190]);
		expect([offset(), moved()]).toEqual(["400px", ["0px", "0px"]]);
		await drag([0, 190]);
		expect([offset(), isShown("popup")]).toEqual(["400px", true]);
	});

	it("leaves it at the app's `snapPoint` until that changes", async () => {
		const { log, rerender } = await drawSheet(
			{ ...THREE, snapPoint: 0.25, appliesSnapPoint: false },
			TALL,
		);
		await drag([0, -190]);
		expect([offset(), snaps(log)]).toEqual(["400px", ["snap 0.5 swipe"]]);
		await rerender({ snapPoint: 0.5 });
		expect(offset()).toBe("200px");
	});

	it("goes back to its snap point when the app cancels the close", async () => {
		const { log } = await drawSheet(
			{ ...THREE, defaultSnapPoint: 0.5, onOpenChange: (_, details) => details.cancel() },
			TALL,
		);
		await fling(0, 200);
		expect([offset(), moved(), isShown("popup")]).toEqual(["200px", ["0px", "0px"], true]);
		expect(log.slice(1)).toEqual(["snap null swipe", "close swipe", "snap 0.5 swipe"]);
	});

	it("fades the backdrop between the two highest ones", async () => {
		await drawSheet({ ...THREE, defaultSnapPoint: 0.75 }, TALL);
		const progress = () => variable("--drawer-swipe-progress", "backdrop");
		expect(progress()).toBe("0");
		const finger = await putFinger(byId("grip"));
		await finger.to(0, 0);
		await finger.to(0, 150, 2000);
		expect(progress()).toBe("0.75");
		await finger.up(2000);
		expect([offset(), progress()]).toEqual(["200px", "1"]);
	});

	it("leaves the backdrop to its own exit as the drawer closes", async () => {
		await drawSheet(
			{ ...THREE, onOpenChange: (_open, details) => details.preventUnmountOnClose() },
			TALL,
		);
		expect(variable("--drawer-swipe-progress", "backdrop")).toBe("1");
		await goBack();
		expect(variable("--drawer-swipe-progress", "backdrop")).toBe("0");
	});

	it("closes as fast as the little of it that still shows needs", async () => {
		await drawSheet(
			{ ...THREE, onOpenChange: (_open, details) => details.preventUnmountOnClose() },
			TALL,
		);
		// 100 of its 600 are left, which the finger would do in 40 ms.
		await fling(0, 100);
		expect(variable("--drawer-swipe-strength")).toBe("0.1");
	});
});
