import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { DrawerRootChangeEventDetails } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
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
	layOutSheet,
	moved,
	putFinger,
	tap,
	variable,
} from "../../kit/kit-drawer.js";
import { later } from "../../kit/kit-time.js";

holdClock();

const AT_REST = ["0px", "0px"];
const progress = () => variable("--drawer-swipe-progress", "backdrop");
const isSwiping = () => classesOf("popup").includes("ui-swiping");

describe("A finger that drags a drawer", () => {
	it("takes the popup along without a transition, and the backdrop by how far it went", async () => {
		await drawSheet();
		expect([moved(), progress(), isSwiping()]).toEqual([AT_REST, "0", false]);
		const finger = await putFinger(byId("grip"));
		await finger.to(0, 0);
		await finger.to(3, 100);
		expect([moved(), progress(), isSwiping()]).toEqual([["0px", "100px"], "0.25", true]);
		expect(variable("--drawer-swipe-remaining", "backdrop")).toBe("0.75");
		expect([variable("transition"), variable("transition", "backdrop")]).toEqual(["none", "none"]);
		await finger.up(2000);
		expect([moved(), progress(), isSwiping()]).toEqual([AT_REST, "0", false]);
		expect(variable("transition")).toBeUndefined();
	});

	it("goes unnoticed in its first few pixels, as a tap's does", async () => {
		await drawSheet();
		const finger = await putFinger(byId("grip"));
		await finger.to(0, 1);
		await finger.to(0, 4);
		expect([moved(), isSwiping()]).toEqual([AT_REST, false]);
	});

	it.each([
		{ swipeDirection: "down", away: [0, 230], back: [0, 180], other: [0, -230] },
		{ swipeDirection: "up", away: [0, -230], back: [0, -180], other: [0, 230] },
		{ swipeDirection: "left", away: [-180, 0], back: [-140, 0], other: [180, 0] },
		{ swipeDirection: "right", away: [180, 0], back: [140, 0], other: [-180, 0] },
	] as const)(
		"closes one that goes $swipeDirection past half its size, and no other way",
		async ({ swipeDirection, away, back, other }) => {
			// It is 300 wide and 400 high.
			const { log } = await drawSheet({ swipeDirection }, { width: 300, height: 400 });
			expect(classesOf("popup")).toContain(`ui-swipe-direction-${swipeDirection}`);
			await drag(back);
			await drag(other);
			await drag([away[1], away[0]]);
			await fling(other[0], other[1]);
			expect([log.slice(1), moved()]).toEqual([[], AT_REST]);
			await drag(away);
			expect(log.slice(1)).toEqual(["close swipe", "closed"]);
		},
	);

	it("closes it with a fling, however short, which the exit is as fast as", async () => {
		const { log } = await drawSheet({
			onOpenChange: (_open, details) => details.preventUnmountOnClose(),
		});
		expect(variable("--drawer-swipe-strength")).toBe("1");
		await fling(0, 100);
		expect(log.slice(1)).toEqual(["close swipe"]);
		const strength = Number(variable("--drawer-swipe-strength"));
		expect(strength).toBeGreaterThan(0);
		expect(strength).toBeLessThan(1);
		expect(Number(variable("--drawer-swipe-strength", "backdrop"))).toBe(strength);
	});

	it("leaves the popup where it let go of it, for the exit to go on from", async () => {
		await drawSheet({ onOpenChange: (_open, details) => details.preventUnmountOnClose() });
		await fling(0, 230);
		expect([moved(), progress()]).toEqual([["0px", "230px"], "0"]);
		expect(classesOf("popup")).toEqual(
			expect.arrayContaining(["ui-closed", "ui-ending-style", "ui-swipe-dismiss"]),
		);
		expect(isSwiping()).toBe(false);
		await tap("trigger");
		expect(moved()).toEqual(AT_REST);
		expect(classesOf("popup")).not.toContain("ui-swipe-dismiss");
		expect(variable("--drawer-swipe-strength")).toBe("1");
	});

	it("changes its mind by going back before it lets go", async () => {
		const { log } = await drawSheet();
		await drag([0, 300], [0, 150]);
		expect(log.slice(1)).toEqual([]);
		expect(moved()).toEqual(AT_REST);
	});

	it("tells the app of the touch it closed with, and stays when that cancels", async () => {
		const told: string[] = [];
		await drawSheet({
			onOpenChange: (_open, details: DrawerRootChangeEventDetails) => {
				told.push(`${details.reason} ${(details.event as { type: string }).type}`);
				details.cancel();
			},
		});
		await fling(0, 300);
		expect(told).toEqual(["swipe touchend"]);
		expect([moved(), isShown("popup")]).toEqual([AT_REST, true]);
		expect(classesOf("popup")).not.toContain("ui-swipe-dismiss");
		expect(variable("--drawer-swipe-strength")).toBe("1");
	});

	it("gives the popup back when the app keeps `open` as it is", async () => {
		const { rerender } = await drawPhone({ open: true, appliesOpen: false });
		await layOutSheet();
		await drag([0, 300]);
		await expect.poll(() => moved()).toEqual(AT_REST);
		expect(classesOf("popup")).toContain("ui-open");
		await rerender({ open: false });
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("tells the app nothing more once that took the drawer away", async () => {
		const { log } = await drawPhone({
			open: true,
			appliesOpen: false,
			leavesOnClose: true,
			snapPoints: [0.25, 0.5],
		});
		await layOutSheet();
		await drag([0, 300]);
		expect(log.slice(1)).toEqual(["snap null swipe", "close swipe", "snap 0.25 swipe"]);
	});

	it("presses no button it began on, though Lynx takes a short drag for a tap too", async () => {
		const { log } = await drawSheet();
		const finger = await putFinger(byId("Ada"));
		await finger.to(0, 0);
		await finger.to(0, 40);
		await finger.up(2000);
		await fireEvent(byId("Ada"), "tap");
		expect(log.slice(1)).toEqual([]);
		await later();
		await tap("Ada");
		await tap("backdrop");
		expect(log.slice(1)).toEqual(["Ada", "close outside-press", "closed"]);
	});

	it("still closes one that a tap outside doesn't", async () => {
		const { log } = await drawSheet({ disablePointerDismissal: true });
		await drag([0, 300]);
		expect(log.slice(1)).toEqual(["close swipe", "closed"]);
	});

	it("gives the screen reader back to the trigger", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("trigger"));
		await layOutSheet();
		await later();
		phone.moves.length = 0;
		await drag([0, 300]);
		await later();
		expect(phone.moves).toEqual(["reader:trigger"]);
	});
});

describe("A finger that a drawer leaves alone", () => {
	it("began beside the popup", async () => {
		await drawSheet();
		const finger = await putFinger(byId("viewport"));
		await finger.to(0, 0);
		await finger.to(0, 300);
		expect(moved()).toEqual(AT_REST);
	});

	it("set out along the other axis, and goes on along the drawer's", async () => {
		const { log } = await drawSheet();
		const finger = await putFinger(byId("text"));
		await finger.to(0, 0);
		await finger.to(80, 20);
		await finger.to(90, 300);
		expect([moved(), isSwiping()]).toEqual([AT_REST, false]);
		await finger.up();
		expect(log.slice(1)).toEqual([]);
	});

	it("scrolls the list in it, which gives the popup back", async () => {
		const { log } = await drawSheet();
		const finger = await putFinger(byId("Ada"));
		await finger.to(0, 0);
		await finger.to(0, 40);
		expect(moved()).toEqual(["0px", "40px"]);
		await finger.lost();
		expect([moved(), progress(), isSwiping()]).toEqual([AT_REST, "0", false]);
		// Lynx may still tell where it goes.
		await finger.to(0, 300);
		await finger.up();
		expect([moved(), log.slice(1)]).toEqual([AT_REST, []]);
	});

	it.each([
		{ at: "its middle", scrollY: 60, y: 80, isLists: true },
		{ at: "its middle", scrollY: 60, y: -80, isLists: true },
		{ at: "its top", scrollY: 0, y: 80, isLists: false },
		{ at: "its end", scrollY: 200, y: -80, isLists: false },
	])("scrolls the list at $at by $y, or drags the drawer where it ends", async (drawn) => {
		const { log } = await drawSheet({ snapPoints: [200, 400], defaultSnapPoint: 200 });
		const { scrollY } = drawn;
		hostApp.answer("getScrollInfo", () => ({ scrollX: 0, scrollY, scrollRange: 200 }));
		const finger = await putFinger(byId("Ada"));
		await finger.to(0, 0);
		await finger.to(0, drawn.y);
		expect(isSwiping()).toBe(!drawn.isLists);
		await finger.to(0, drawn.y * 4);
		await finger.up();
		expect(log.join().includes("swipe")).toBe(!drawn.isLists);
	});

	it.each([
		{ at: "at its top", scrollY: 0, told: ["close swipe", "closed"] },
		{ at: "further down", scrollY: 60, told: [] },
	])("is flung over a list $at before Lynx has told of the list", async ({ scrollY, told }) => {
		const { log } = await drawSheet();
		hostApp.answer("getScrollInfo", () => ({ scrollX: 0, scrollY, scrollRange: 200 }));
		const send = (name: string, y: number) => {
			vi.advanceTimersByTime(20);
			return fireEvent(byId("Ada"), name, { x: 200, y });
		};
		await Promise.all([
			send("touchstart", 400),
			send("touchmove", 401),
			send("touchmove", 600),
			send("touchend", 600),
		]);
		await later();
		expect(log.slice(1)).toEqual(told);
	});

	it("taps a button in it", async () => {
		const { log } = await drawSheet();
		await tap("Ada");
		expect(log.slice(1)).toEqual(["Ada"]);
		expect(moved()).toEqual(AT_REST);
	});

	it.each([
		{ what: "a slider", id: "control", swipeDirection: "right", x: 80, y: 0 },
		{ what: "a slider", id: "control", swipeDirection: "down", x: 2, y: 80 },
		{ what: "a number", id: "area", swipeDirection: "right", x: 80, y: 0 },
	] as const)("drags $what in one that goes $swipeDirection", async (drawn) => {
		const { log } = await drawSheet({ swipeDirection: drawn.swipeDirection });
		const finger = await putFinger(byId(drawn.id));
		await finger.to(0, 0);
		await finger.to(drawn.x, drawn.y);
		expect([moved(), isSwiping()]).toEqual([AT_REST, false]);
		await finger.up();
		expect(log.join()).not.toContain("swipe");
		expect(log.join()).toContain("done");
	});
});

describe("A finger on a drawer that changes under it", () => {
	it("starts afresh after one whose end Lynx never told", async () => {
		const { log } = await drawSheet();
		const lost = await putFinger(byId("grip"));
		await lost.to(0, 0);
		await lost.to(0, 300);
		const finger = await putFinger(byId("grip"));
		expect([moved(), isSwiping()]).toEqual([AT_REST, false]);
		await finger.to(0, 0);
		await finger.up();
		expect(log.slice(1)).toEqual([]);
	});

	it("decides nothing more once Back closed the drawer", async () => {
		const { log } = await drawSheet({
			snapPoints: [0.25, 0.5],
			// It still animates out as the finger lifts.
			onOpenChange: (_open, details) => details.preventUnmountOnClose(),
		});
		const finger = await putFinger(byId("grip"));
		await finger.to(0, 0);
		await finger.to(0, -140);
		await goBack();
		expect(classesOf("popup")).toContain("ui-closed");
		expect(isSwiping()).toBe(false);
		expect(classesOf("popup")).not.toContain("ui-swipe-dismiss");
		await finger.to(0, -200);
		expect(isSwiping()).toBe(false);
		await finger.up();
		expect(log.join()).not.toContain("swipe");
	});

	it("drags no drawer that is on its way out", async () => {
		await drawSheet();
		startTransitions();
		await tap("close");
		const finger = await putFinger(byId("grip"));
		await finger.to(0, 0);
		await finger.to(0, 100);
		expect([moved(), isSwiping()]).toEqual([AT_REST, false]);
	});

	it("drags it again after it was closed and opened", async () => {
		const { log } = await drawSheet({ keepMounted: true });
		await drag([0, 300]);
		await later();
		await tap("trigger");
		await layOutSheet();
		const finger = await putFinger(byId("grip"));
		await finger.to(0, 0);
		await finger.to(0, 100);
		expect([moved(), progress()]).toEqual([["0px", "100px"], "0.25"]);
		await finger.up(2000);
		expect(log.filter((entry) => entry.startsWith("close "))).toEqual(["close swipe"]);
	});
});

describe("The app's own handlers on Drawer.Viewport", () => {
	it("hear the finger beside the drawer", async () => {
		const ontouchmove = vi.fn();
		await drawSheet({ viewport: { ontouchmove } });
		await fireEvent(byId("grip"), "touchstart", { x: 0, y: 0 });
		await fireEvent(byId("grip"), "touchmove", { x: 0, y: 0 });
		await fireEvent(byId("grip"), "touchmove", { x: 0, y: 50 });
		expect(ontouchmove).toHaveBeenCalledTimes(2);
		expect(moved()).toEqual(["0px", "50px"]);
	});
});
