import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	edit,
	hold,
	letGo,
	shown,
	tap,
	value,
} from "../../kit/kit-number-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("A tap on a number field's stepper", () => {
	it("steps once, and commits", async () => {
		const { log } = await drawPhone({ value: 5 });
		await tap("more");
		await tap("less");
		await tap("less");
		expect(value()).toBe("4");
		expect(log).toEqual([
			"6 increment-press",
			"done 6 increment-press",
			"5 decrement-press",
			"done 5 decrement-press",
			"4 decrement-press",
			"done 4 decrement-press",
		]);
	});

	it("moves by exact steps, without the noise of binary numbers", async () => {
		await drawPhone({ value: 0.1, step: 0.2 });
		await tap("more");
		expect(value()).toBe("0.3");
		await tap("more");
		expect(value()).toBe("0.5");
	});

	it.each([
		{ props: { value: 7, step: 5 }, up: "12", down: "7" },
		{ props: { value: 7, step: 5, snapOnStep: true }, up: "10", down: "5" },
		{ props: { value: 7, step: 5, min: 1, snapOnStep: true }, up: "11", down: "6" },
		{ props: { value: 1.5, step: "any" as const }, up: "2.5", down: "1.5" },
	])("goes from $props.value to $up and back to $down", async ({ props, up, down }) => {
		await drawPhone(props);
		await tap("more");
		expect(value()).toBe(up);
		await tap("less");
		expect(value()).toBe(down);
	});

	it.each([
		{ props: {}, first: "0" },
		{ props: { min: 3 }, first: "3" },
		{ props: { max: -2 }, first: "-2" },
	])("starts an empty field at $first", async ({ props, first }) => {
		await drawPhone(props);
		await tap("more");
		expect(value()).toBe(first);
	});

	it("starts from the text that is typed", async () => {
		const { log } = await drawPhone({ value: 5 });
		await edit("41");
		log.length = 0;
		await tap("more");
		expect(shown()).toBe("42");
		expect(log.at(-1)).toBe("done 42 increment-press");
	});

	it("commits no older number where the app refuses a step", async () => {
		const { log, rerender } = await drawPhone({ value: 5 });
		await tap("more");
		await rerender({ value: 20, onValueChange: (_, details) => details.cancel() });
		log.length = 0;
		await fireEvent(byId("more"), "tap");
		expect(log).toEqual(["21 increment-press"]);
		await hold("more", 50);
		await letGo("more");
		expect(log.at(-1)).toBe("done 20 increment-press");
	});

	it("starts from the number and not from a text that the app refuses", async () => {
		const { log } = await drawPhone({ value: 5, onValueChange: (_, details) => details.cancel() });
		await edit("41");
		log.length = 0;
		await hold("more", 50);
		await letGo("more");
		expect(log).toEqual(["41 increment-press", "6 increment-press", "done 5 increment-press"]);
	});

	it("steps no more after it, however soon the next one comes", async () => {
		await drawPhone({ value: 5 });
		await tap("more");
		await later(1000);
		expect(value()).toBe("6");
		await tap("more");
		await hold("more", 50);
		await later(400);
		await later(60);
		expect(value()).toBe("9");
	});

	it("commits nothing that the app refused", async () => {
		const { log } = await drawPhone({ value: 5, onValueChange: (_, details) => details.cancel() });
		await tap("more");
		expect(value()).toBe("5");
		expect(log).toEqual(["6 increment-press"]);
	});

	it("does nothing at the end of the range, where the stepper is off", async () => {
		const { log } = await drawPhone({ value: 9, max: 10 });
		await tap("more");
		expect(classesOf("more")).toContain("ui-disabled");
		expect(classesOf("less")).not.toContain("ui-disabled");
		log.length = 0;
		await tap("more");
		expect(log).toEqual([]);
		await tap("less");
		expect(classesOf("more")).not.toContain("ui-disabled");
	});

	it.each([
		{ what: "the field", props: { disabled: true } },
		{ what: "a read-only field", props: { readOnly: true } },
		{ what: "the stepper alone", props: { more: { disabled: true } } },
	])("does nothing while $what is off", async ({ props }) => {
		const { log } = await drawPhone({ value: 5, ...props });
		await tap("more");
		await hold("more", 600);
		await letGo("more");
		expect(log).toEqual([]);
	});

	it("is the app's where it says so", async () => {
		await drawPhone({
			value: 5,
			more: { ontap: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
		});
		await tap("more");
		expect(value()).toBe("5");
	});

	it("opens no keyboard", async () => {
		const { phone } = await drawPhone({ value: 5 });
		await phone.tap(byId("more"));
		expect(phone.moves).toEqual([]);
		expect(phone.keyboard).toBeNull();
	});
});

describe("A finger that holds a number field's stepper", () => {
	it("steps at once, and on after a moment, until it goes", async () => {
		const { log } = await drawPhone({ value: 0 });
		await hold("more", 50);
		expect(value()).toBe("1");
		await later(399);
		expect(value()).toBe("1");
		await later(61);
		expect(value()).toBe("2");
		await later(60);
		await later(60);
		expect(value()).toBe("4");
		expect(log.some((entry) => entry.startsWith("done"))).toBe(false);
		await letGo("more");
		await later(1000);
		expect(value()).toBe("4");
		expect(log.filter((entry) => entry.startsWith("done"))).toEqual(["done 4 increment-press"]);
	});

	it("steps nothing when it goes on to scroll", async () => {
		const { log } = await drawPhone({ value: 5 });
		await fireEvent(byId("more"), "touchstart", { x: 10, y: 10 });
		await fireEvent(byId("more"), "touchmove", { x: 10, y: 30 });
		await later(600);
		await fireEvent(byId("more"), "touchcancel", { x: 10, y: 30 });
		expect(log).toEqual([]);
	});

	it("stops where it goes on to scroll later, and commits as the scroll-view takes it", async () => {
		const { log } = await drawPhone({ value: 5 });
		await fireEvent(byId("more"), "touchstart", { x: 10, y: 10 });
		await later(50);
		await fireEvent(byId("more"), "touchmove", { x: 10, y: 40 });
		await later(1000);
		expect(value()).toBe("6");
		await fireEvent(byId("more"), "touchcancel", { x: 10, y: 40 });
		expect(log).toEqual(["6 increment-press", "done 6 increment-press"]);
	});

	it("stops at the end of the range, and commits as it goes", async () => {
		const { log } = await drawPhone({ value: 8, max: 10 });
		await hold("more", 50);
		await later(1000);
		await later(60);
		expect(value()).toBe("10");
		await later(1000);
		await letGo("more");
		expect(log).toEqual(["9 increment-press", "10 increment-press", "done 10 increment-press"]);
	});

	it("stops as the field is turned off, or goes", async () => {
		const { log, rerender } = await drawPhone({ value: 0 });
		await hold("more", 50);
		await rerender({ disabled: true });
		await later(1000);
		expect(value()).toBe("1");
		await letGo("more");
		await rerender({ disabled: false });
		await hold("more", 50);
		await rerender({ isShown: false });
		log.length = 0;
		await later(1000);
		expect(log).toEqual([]);
	});

	it("leaves the stepper to a screen reader, whose tap has no touch", async () => {
		await drawPhone({ value: 0 });
		await hold("more", 80);
		await letGo("more");
		expect(value()).toBe("1");
		await later(300);
		await fireEvent(byId("more"), "tap");
		expect(value()).toBe("2");
	});
});

describe("The mouse on a number field's stepper", () => {
	it("steps once with a click, and leaves the user in the input", async () => {
		const { log, desktop } = await drawDesktop({ value: 5 });
		await desktop.click(byId("more"));
		expect(log).toEqual(["6 increment-press", "done 6 increment-press"]);
		expect(desktop.focused).toBe("input");
		await desktop.press("ArrowUp");
		expect(value()).toBe("7");
	});

	it("brings the user into the input", async () => {
		const { desktop } = await drawDesktop({ value: 5 });
		await desktop.focus(null);
		await desktop.click(byId("less"));
		expect(desktop.focused).toBe("input");
	});

	it("steps on while the button is down, and commits once as it goes up anywhere", async () => {
		const { log, desktop } = await drawDesktop({ value: 0 });
		await desktop.hold(byId("more"));
		expect(value()).toBe("1");
		await later(400);
		await later(60);
		expect(value()).toBe("2");
		await desktop.release(byId("page"));
		await later(1000);
		expect(log).toEqual(["1 increment-press", "2 increment-press", "done 2 increment-press"]);
	});

	it("waits while the mouse is off the stepper, and goes on as it comes back", async () => {
		const { desktop } = await drawDesktop({ value: 0 });
		await desktop.hold(byId("more"));
		await desktop.drag(byId("page"), { x: 0, y: 300 });
		await later(1000);
		expect(value()).toBe("1");
		await desktop.drag(byId("more"), { x: 0, y: 0 });
		expect(value()).toBe("2");
		await desktop.release(byId("more"));
		await desktop.hover(byId("page"));
		await desktop.hover(byId("more"));
		expect(value()).toBe("2");
	});

	it("starts from the text that is typed, which it doesn't commit first", async () => {
		const { log, desktop } = await drawDesktop({ value: 5 });
		await edit("41");
		log.length = 0;
		await desktop.click(byId("more"));
		expect(shown()).toBe("42");
		expect(log.filter((entry) => entry.startsWith("done"))).toEqual(["done 42 increment-press"]);
	});

	it("steps with the main button alone, and with each of two clicks", async () => {
		const { desktop } = await drawDesktop({ value: 5 });
		await desktop.rightClick(byId("more"));
		expect(value()).toBe("5");
		await desktop.click(byId("more"));
		await desktop.click(byId("more"));
		expect(value()).toBe("7");
	});

	it("leaves the stepper to a screen reader after that", async () => {
		const { desktop } = await drawDesktop({ value: 5 });
		await desktop.click(byId("more"));
		await later(300);
		await fireEvent(byId("more"), "tap");
		expect(value()).toBe("7");
		expect(byId("more").attribute("focusable")).toBe(false);
	});

	it("ends a press whose release was outside the window with the next one", async () => {
		const { desktop } = await drawDesktop({ value: 0 });
		await desktop.hold(byId("more"));
		await desktop.hold(byId("page"));
		await later(1000);
		expect(value()).toBe("1");
	});
});
