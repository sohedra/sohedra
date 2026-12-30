import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	at,
	byId,
	classesOf,
	drawPhone,
	finger,
	shown,
	swipe,
	value,
} from "../../kit/kit-slider.js";

const commits = (log: readonly string[]) => log.filter((entry) => entry.startsWith("done"));

describe("A finger on a slider's control", () => {
	it("takes the thumb there, along with it and past the end, and commits as it goes", async () => {
		const { log } = await drawPhone();
		await finger("touchstart", 25);
		expect(shown()).toBe("25");
		expect(classesOf("root")).toContain("ui-dragging");
		await finger("touchmove", 50);
		await finger("touchmove", 400);
		expect(shown()).toBe("100");
		await finger("touchend", 400);
		expect(classesOf("root")).not.toContain("ui-dragging");
		expect(log).toEqual(["25 track-press 0", "50 drag 0", "100 drag 0", "done 100 drag"]);
	});

	it("commits a press that doesn't move", async () => {
		const { log } = await drawPhone();
		await swipe([30]);
		expect(log).toEqual(["30 track-press 0", "done 30 track-press"]);
	});

	it("holds the thumb where it was grabbed, which changes nothing by itself", async () => {
		const { log } = await drawPhone({ value: 50 });
		await finger("touchstart", 54, "knob-0");
		expect(log).toEqual([]);
		await finger("touchmove", 64, "knob-0");
		expect(shown()).toBe("60");
		await finger("touchend", 64, "knob-0");
		await swipe([62], "thumb-0");
		expect(log).toEqual(["60 drag 0", "done 60 drag"]);
	});

	it("commits also when a scroll-view takes the finger, which it keeps along its axis", async () => {
		const { log, rerender } = await drawPhone();
		await finger("touchstart", 25);
		await finger("touchcancel", 25);
		expect(commits(log)).toEqual(["done 25 track-press"]);
		await finger("touchmove", 80);
		expect(shown()).toBe("25");
		const [[from]] = byId("control").attribute("consume-slide-event") as [[number]];
		expect(from).toBe(-45);
		await rerender({ orientation: "vertical" });
		expect(byId("control").attribute("consume-slide-event")).toEqual([
			[45, 135],
			[-135, -45],
		]);
	});

	it.each([
		{ what: "vertical, from the bottom up", props: { orientation: "vertical" as const } },
		{ what: "right-to-left, from the right", props: { direction: "rtl" as const } },
	])("goes the other way: $what", async ({ props }) => {
		await drawPhone(props);
		await finger("touchstart", 25);
		expect(shown()).toBe("75");
		await finger("touchmove", 10);
		expect(shown()).toBe("90");
	});

	it.each([
		{ props: { min: 1, max: 11, step: 5 }, place: 40, stops: "6" },
		{ props: { max: 1, step: 0.1 }, place: 32, stops: "0.3" },
		{ props: { min: -100, max: 0 }, place: 25, stops: "-75" },
	])("stops on the steps of $props", async ({ props, place, stops }) => {
		await drawPhone(props);
		await finger("touchstart", place);
		expect(shown()).toBe(stops);
	});

	it("counts from the thumb's middle when the thumb stays inside", async () => {
		await drawPhone({ value: 0, thumbAlignment: "edge" });
		await finger("touchstart", 5);
		expect(shown()).toBe("0");
		await finger("touchmove", 50);
		expect(shown()).toBe("50");
		await finger("touchmove", 95);
		expect(shown()).toBe("100");
	});

	it("does what the finger did while the control was measured", async () => {
		const { log } = await drawPhone();
		// Lynx answers only once the test waits: all of this comes before it.
		await Promise.all([finger("touchstart", 25), finger("touchmove", 75), finger("touchend", 75)]);
		expect(shown()).toBe("75");
		expect(commits(log)).toEqual(["done 75 drag"]);
	});

	it("ends once, though two fingers went up while it was measured", async () => {
		const { log } = await drawPhone();
		await Promise.all([finger("touchstart", 25), finger("touchend", 25), finger("touchend", 80)]);
		expect(shown()).toBe("25");
		expect(commits(log)).toHaveLength(1);
	});

	it("does nothing when the slider went while it was measured", async () => {
		const { log, rerender } = await drawPhone();
		await Promise.all([finger("touchstart", 25), rerender({ isShown: false })]);
		expect(log).toEqual([]);
	});

	it("leaves the press to the first of two fingers", async () => {
		await drawPhone({ value: [20, 80] });
		await finger("touchstart", 25);
		await finger("touchstart", 90);
		await finger("touchmove", 40);
		expect(value()).toBe("[40,80]");
	});

	it("does nothing where Lynx can't measure, and works again with the next press", async () => {
		const { log } = await drawPhone();
		let isGone = true;
		hostApp.answer("boundingClientRect", (_params, element) => {
			if (isGone) throw new Error("not found");
			const { x, y } = at(0);
			const width = element.attribute("data-testid") === "control" ? 200 : 0;
			return { left: x, top: y, width, height: 200 };
		});
		await swipe([25]);
		expect(log).toEqual([]);
		isGone = false;
		await swipe([25]);
		expect(shown()).toBe("25");
	});

	it("does nothing without a thumb", async () => {
		const { log } = await drawPhone({ thumbs: 0 });
		await swipe([25, 50]);
		expect(log).toEqual([]);
	});

	it("is the app's where it says so", async () => {
		const { log } = await drawPhone({
			control: { ontouchstart: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
		});
		await swipe([25, 50]);
		expect(log).toEqual([]);
	});
});

describe("A finger on a slider with several thumbs", () => {
	it("takes the thumb closest to it", async () => {
		const { log } = await drawPhone({ value: [20, 50, 80] });
		await swipe([60, 62]);
		await swipe([10]);
		expect(value()).toBe("[10,62,80]");
		expect(log).toEqual([
			"[20,60,80] track-press 1",
			"[20,62,80] drag 1",
			"done [20,62,80] drag",
			"[10,62,80] track-press 0",
			"done [10,62,80] track-press",
		]);
	});

	it("pushes the other thumbs along, and leaves them there", async () => {
		await drawPhone({ value: [20, 50, 80] });
		await swipe([20, 90, 40], "thumb-0");
		expect(value()).toBe("[40,90,90]");
	});

	it("stops at the next thumb where they don't collide", async () => {
		await drawPhone({ value: [20, 50], thumbCollisionBehavior: "none" });
		await swipe([20, 90], "thumb-0");
		expect(value()).toBe("[50,50]");
	});

	it("goes on with the other thumb where they swap", async () => {
		const { log } = await drawPhone({ value: [20, 50], thumbCollisionBehavior: "swap" });
		await finger("touchstart", 20, "thumb-0");
		await finger("touchmove", 70, "thumb-0");
		expect(value()).toBe("[50,70]");
		await finger("touchmove", 90, "thumb-0");
		await finger("touchend", 90, "thumb-0");
		expect(value()).toBe("[50,90]");
		expect(log.at(-1)).toBe("done [50,90] drag");
	});

	it.each([
		{ collision: "push" as const, ends: "[90,100]" },
		{ collision: "none" as const, ends: "[40,50]" },
	])("keeps the least distance: $collision", async ({ collision, ends }) => {
		await drawPhone({
			value: [20, 50],
			step: 5,
			minStepsBetweenValues: 2,
			thumbCollisionBehavior: collision,
		});
		await swipe([20, 100], "thumb-0");
		expect(value()).toBe(ends);
	});

	it("takes the lowest of thumbs that lie on each other at the end, so that one can come back", async () => {
		await drawPhone({ value: [100, 100] });
		await swipe([100, 60], "thumb-1");
		expect(value()).toBe("[60,100]");
	});

	it("takes the thumb used last of two that lie on each other", async () => {
		await drawPhone({ value: [20, 60] });
		await swipe([20, 60], "thumb-0");
		// The other thumb is the one Lynx says was touched: it is drawn over the first.
		await swipe([60, 40], "thumb-1");
		expect(value()).toBe("[40,60]");
	});

	it("takes the other one of the two when that is disabled", async () => {
		const { rerender } = await drawPhone({ value: [20, 60] });
		await swipe([20, 60], "thumb-0");
		await rerender({ thumbsOwn: [{ disabled: true }] });
		await swipe([60, 80], "thumb-1");
		expect(value()).toBe("[60,80]");
	});

	it("keeps a list of one a list", async () => {
		const { log } = await drawPhone({ value: [20] });
		await swipe([30]);
		expect(log.at(-1)).toBe("done [30] track-press");
	});

	it.each([{ goesOn: true }, { goesOn: false }])(
		"commits no thumb that is gone: %o",
		async (props) => {
			const { log, rerender } = await drawPhone({ value: [20, 80] });
			await finger("touchstart", 85);
			await rerender({ value: [20] });
			if (props.goesOn) {
				await finger("touchmove", 95);
			}
			await finger("touchend", 95);
			expect(value()).toBe("[20]");
			expect(commits(log)).toEqual([]);
		},
	);
});

describe("A finger on a slider that doesn't take it", () => {
	it("does nothing while it is disabled", async () => {
		const { log } = await drawPhone({ disabled: true });
		await swipe([25, 50]);
		expect(log).toEqual([]);
		expect(classesOf("root")).not.toContain("ui-dragging");
	});

	it("does nothing on a disabled thumb, and takes the next one from the track", async () => {
		const { log } = await drawPhone({ value: [20, 80], thumbsOwn: [{ disabled: true }] });
		expect(classesOf("thumb-0")).toContain("ui-disabled");
		expect(classesOf("thumb-1")).not.toContain("ui-disabled");
		await swipe([20, 40], "thumb-0");
		expect(log).toEqual([]);
		await swipe([25]);
		expect(value()).toBe("[20,25]");
	});

	it("does nothing on the track while all thumbs are disabled", async () => {
		const { log, rerender } = await drawPhone({ value: 20, thumb: { disabled: true } });
		await finger("touchstart", 50);
		expect(log).toEqual([]);
		await rerender({ thumb: {} });
		await swipe([50]);
		expect(shown()).toBe("50");
	});

	it.each([{ disabled: true }, { isShown: false }])(
		"ends without a commit with %o, and takes the next press",
		async (props) => {
			const { log, rerender } = await drawPhone();
			await finger("touchstart", 25);
			await rerender(props);
			await rerender({ disabled: false, isShown: true });
			await finger("touchmove", 60);
			await finger("touchend", 60);
			expect(shown()).toBe("25");
			expect(classesOf("root")).not.toContain("ui-dragging");
			expect(commits(log)).toEqual([]);
			await swipe([50]);
			expect(shown()).toBe("50");
		},
	);

	it("commits nothing that the app refused, but what it took before", async () => {
		const { log } = await drawPhone({
			onValueChange: (next, details) => {
				if (Number(next) > 50) {
					details.cancel();
				}
			},
		});
		await swipe([80, 90]);
		expect(shown()).toBe("0");
		expect(commits(log)).toEqual([]);
		await swipe([30, 70]);
		expect(commits(log)).toEqual(["done 30 track-press"]);
	});

	it("goes on from the app's value where that doesn't follow", async () => {
		const { log } = await drawPhone({ value: 10, isRefused: true });
		await swipe([30, 40]);
		expect(shown()).toBe("10");
		expect(log.slice(0, 2)).toEqual(["30 track-press 0", "40 drag 0"]);
	});

	it("gives the app the event of the finger", async () => {
		const types: string[] = [];
		await drawPhone({
			onValueChange: (_, { event }) => void types.push((event as { type: string }).type),
			onValueCommitted: (_, { event }) => void types.push((event as { type: string }).type),
		});
		await swipe([30, 40]);
		expect(types).toEqual(["touchstart", "touchmove", "touchend"]);
	});

	it("isn't pressed by a tap on its name on a phone, which focuses no view", async () => {
		const { log, phone } = await drawPhone();
		await phone.tap(byId("title"));
		expect(phone.moves).toEqual([]);
		expect(log).toEqual([]);
		await fireEvent(byId("control"), "tap");
		expect(log).toEqual([]);
	});
});
