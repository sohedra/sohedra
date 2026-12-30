import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawPhone,
	goBack,
	isShown,
	longPress,
	tap,
} from "../../kit/kit-context-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const AT = { x: 100, y: 200 };
const finger = (id: string, type: string, at: object = AT) => fireEvent(byId(id), type, at);

describe("ContextMenu.Trigger under a finger", () => {
	it("opens the menu once the finger has rested, and leaves it open as that lifts", async () => {
		const { log } = await drawPhone();
		await finger("photo", "touchstart");
		await later(499);
		expect(isShown("popup")).toBe(false);
		await later(1);
		expect(isShown("popup")).toBe(true);
		expect(classesOf("photo")).toEqual(expect.arrayContaining(["ui-popup-open", "ui-pressed"]));
		await finger("photo", "touchend");
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
	});

	it("hears Lynx's long press, which then sends no tap that would close the menu", async () => {
		const { log } = await drawPhone();
		await longPress();
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
	});

	it.each([
		{ what: "lifts", events: [["touchend", AT]] },
		{ what: "scrolls the page, which takes it over", events: [["touchcancel", AT]] },
		{ what: "moves off by more than 10", events: [["touchmove", { x: 100, y: 211 }]] },
		{
			what: "comes back to its place after that",
			events: [
				["touchmove", { x: 89, y: 200 }],
				["touchmove", AT],
			],
		},
	] as const)("stays closed for a finger that $what", async ({ events }) => {
		const { log } = await drawPhone();
		await finger("photo", "touchstart");
		for (const [type, at] of events) {
			await finger("photo", type, at);
		}
		await later(1000);
		expect([isShown("popup"), log]).toEqual([false, []]);
	});

	it("opens under a finger that trembles", async () => {
		await drawPhone();
		await finger("photo", "touchstart");
		await finger("photo", "touchmove", { x: 108, y: 192 });
		await later(500);
		expect(isShown("popup")).toBe(true);
	});

	it("leaves a tap to a button in it, and opens for a long press on that", async () => {
		const { log } = await drawPhone();
		await tap("like");
		await later(1000);
		expect([isShown("popup"), log]).toEqual([false, ["like"]]);
		await longPress("like");
		expect([isShown("popup"), log]).toEqual([true, ["like", "open trigger-press"]]);
	});

	it("leaves the finger to a trigger in it", async () => {
		const { log } = await drawPhone({ hasFace: true });
		await longPress("face");
		expect([isShown("face popup"), isShown("popup"), log]).toEqual([true, false, ["face true"]]);
	});

	it("takes the finger on a trigger in it that is disabled", async () => {
		const { log } = await drawPhone({ hasFace: true, isFaceOff: true });
		await longPress("face");
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press"]]);
	});

	it("stays closed while the menu is disabled, also when that comes with the finger down", async () => {
		const { log, rerender } = await drawPhone({ disabled: true });
		await longPress();
		await rerender({ disabled: false });
		await longPress();
		expect(log).toEqual(["open trigger-press"]);
	});

	it("opens nothing for a finger on a trigger that the app took away", async () => {
		const { log, rerender } = await drawPhone();
		await finger("photo", "touchstart");
		await rerender({ hasTrigger: false });
		await later(1000);
		expect([isShown("popup"), log]).toEqual([false, []]);
	});

	it("runs the app's own handlers, which can keep the menu closed", async () => {
		const heard: string[] = [];
		const { log } = await drawPhone({
			trigger: {
				ontouchstart: (event) => event.preventSohedraHandler(),
				onlongpress: () => void heard.push("longpress"),
			},
		});
		await longPress();
		expect([isShown("popup"), log, heard]).toEqual([false, [], ["longpress"]]);
	});

	it("opens again at the next long press, once Back closed the menu", async () => {
		const { log } = await drawPhone();
		await longPress();
		await goBack();
		await later();
		await longPress("photo", { x: 200, y: 300 });
		expect(log).toEqual(["open trigger-press", "close escape-key", "open trigger-press"]);
	});
});
