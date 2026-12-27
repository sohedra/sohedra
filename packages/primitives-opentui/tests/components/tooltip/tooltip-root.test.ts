// Tooltip in the terminal: the mouse and Tab open it, a press, Escape and leaving close it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(TooltipDemo, { log, ...props });
	const moveTo = async (x: number, y: number) => {
		await setup.mockMouse.moveTo(x, y);
		await frame();
	};
	return { log, setup, frame, moveTo, keys: setup.mockInput, mouse: setup.mockMouse };
}

describe("Tooltip.Root", () => {
	it("opens above its trigger as the mouse enters, and closes as it leaves", async () => {
		const { log, moveTo, frame } = await draw();
		await moveTo(12, 4);
		expect((await frame()).split("\n")[3]).toBe("            Ctrl+B");
		await moveTo(40, 10);
		await wait(60);
		expect(log).toEqual(["bold:true:trigger-hover", "bold:false:trigger-hover"]);
	});

	it("waits for the mouse to rest for `delay`", async () => {
		const { log, moveTo } = await draw({ trigger: { delay: 80 } });
		await moveTo(12, 4);
		await wait(50);
		await moveTo(13, 4);
		await wait(50);
		expect(log).toEqual([]);
		await wait(60);
		expect(log).toEqual(["bold:true:trigger-hover"]);
	});

	it("stays while the mouse is on it, unless it can't be hovered", async () => {
		const stays = await draw();
		await stays.moveTo(14, 4);
		await stays.moveTo(14, 3);
		await wait(80);
		expect(stays.log).toEqual(["bold:true:trigger-hover"]);
		await stays.moveTo(40, 10);
		await wait(60);
		expect(stays.log).toHaveLength(2);
		const goes = await draw({ disableHoverablePopup: true });
		await goes.moveTo(14, 4);
		await goes.moveTo(14, 3);
		expect(goes.log).toEqual(["bold:true:trigger-hover", "bold:false:trigger-hover"]);
	});

	it("closes on a press on its trigger, and doesn't open for the focus that gives it", async () => {
		const { log, moveTo, mouse, setup } = await draw();
		await moveTo(12, 4);
		await mouse.click(12, 4);
		await wait(20);
		expect(log).toEqual(["bold:true:trigger-hover", "bold:false:trigger-press"]);
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("bold");
	});

	it("stays open on a press with `closeOnClick={false}`", async () => {
		const { log, moveTo, mouse } = await draw({ trigger: { delay: 0, closeOnClick: false } });
		await moveTo(12, 4);
		await mouse.click(12, 4);
		expect(log).toEqual(["bold:true:trigger-hover"]);
	});

	it("opens when Tab reaches its trigger, and closes as focus goes on", async () => {
		const { log, keys, frame } = await draw();
		keys.pressTab();
		await frame();
		await wait(5);
		expect(log).toEqual(["bold:true:trigger-focus"]);
		keys.pressTab();
		await frame();
		await wait(20);
		// Its group closes it, as the next one opens.
		expect(log.slice(1).toSorted()).toEqual(["bold:false:none", "italic:true:trigger-focus"]);
	});

	it("closes on Escape, and stays closed though its trigger has focus", async () => {
		const { log, keys, frame } = await draw();
		keys.pressTab();
		await frame();
		await wait(5);
		keys.pressEscape();
		await wait(80);
		expect(log).toEqual(["bold:true:trigger-focus", "bold:false:escape-key"]);
	});

	it("opens at once beside one that just closed, in a Provider", async () => {
		const { log, moveTo } = await draw({ groupDelay: 200, timeout: 300 });
		await moveTo(12, 4);
		await moveTo(26, 4);
		await wait(80);
		expect(log).toContain("italic:true:trigger-hover");
	});

	it("gives way to a tooltip nested in its trigger", async () => {
		const { log, moveTo } = await draw({ nested: true });
		await moveTo(12, 4);
		await moveTo(18, 4);
		expect(log.toSorted()).toEqual([
			"bold:false:none",
			"bold:true:trigger-hover",
			"inner:true:trigger-hover",
		]);
	});

	it("doesn't open once the mouse left through a tooltip trigger nested in it", async () => {
		const { log, moveTo } = await draw({ nested: true, trigger: { delay: 200 } });
		await moveTo(18, 4);
		await moveTo(12, 4);
		await moveTo(40, 10);
		await wait(300);
		expect(log.filter((entry) => entry.startsWith("bold"))).toEqual([]);
	});

	it("leaves a nested trigger its tooltip when the mouse comes straight to it", async () => {
		const { log, moveTo } = await draw({ nested: true });
		await moveTo(18, 4);
		expect(log).toEqual(["inner:true:trigger-hover"]);
	});

	it("closes on Enter on its trigger", async () => {
		const { log, keys, frame } = await draw();
		keys.pressTab();
		await frame();
		await wait(5);
		keys.pressEnter();
		expect(log).toEqual(["bold:true:trigger-focus", "bold:false:trigger-press"]);
	});

	it("opens again after the mouse left over the tooltip, which covers its trigger", async () => {
		const { log, moveTo } = await draw({ trigger: { height: 4 }, sideOffset: -2 });
		await moveTo(14, 7);
		// The tooltip lies on the trigger's second row, and closes as the mouse leaves it.
		await moveTo(14, 5);
		await moveTo(40, 10);
		await wait(80);
		await moveTo(14, 7);
		expect(log).toEqual([
			"bold:true:trigger-hover",
			"bold:false:trigger-hover",
			"bold:true:trigger-hover",
		]);
	});

	it("lies at its trigger when Tab opens it, wherever the mouse was", async () => {
		const { moveTo, setup, frame, keys } = await draw({ trackCursorAxis: "x" });
		const left = () => setup.renderer.root.findDescendantById("positioner")!.x;
		keys.pressTab();
		await frame();
		await wait(5);
		await frame();
		const atTrigger = left();
		keys.pressEscape();
		await wait(80);
		setup.renderer.currentFocusedRenderable!.blur();
		await moveTo(11, 4);
		await moveTo(40, 10);
		await wait(80);
		keys.pressTab();
		await frame();
		await wait(5);
		await frame();
		expect(left()).toBe(atTrigger);
	});

	it("opens for focus given back only to one who uses the keys", async () => {
		const { log, setup, mouse, keys, frame } = await draw({ trigger: { delay: 500 } });
		const trigger = setup.renderer.root.findDescendantById("bold")!;
		await mouse.click(50, 15);
		// As a popup does that a press closed.
		trigger.focus();
		await frame();
		await wait(5);
		expect(log).toEqual([]);
		trigger.blur();
		keys.pressKey("a");
		trigger.focus();
		await frame();
		await wait(5);
		expect(log).toEqual(["bold:true:trigger-focus"]);
	});

	it("doesn't open for a press that the app keeps to the trigger", async () => {
		const onMouseDown = (event: { stopPropagation(): void }) => event.stopPropagation();
		const { log, mouse, frame } = await draw({ trigger: { delay: 500, onMouseDown } });
		await mouse.click(12, 4);
		await frame();
		await wait(5);
		expect(log).toEqual([]);
	});

	it("follows the mouse on the axis it is told", async () => {
		const { moveTo, setup, frame } = await draw({ trackCursorAxis: "x" });
		const placeOf = () => {
			const { x, y } = setup.renderer.root.findDescendantById("positioner")!;
			return [x, y];
		};
		await moveTo(11, 4);
		await frame();
		const [from, row] = placeOf();
		await moveTo(17, 4);
		await frame();
		expect(placeOf()).toEqual([from! + 6, row]);
	});

	it("opens for nothing while it is disabled", async () => {
		const { log, moveTo, keys, frame } = await draw({ disabled: true });
		await moveTo(12, 4);
		keys.pressTab();
		await frame();
		expect(log).toEqual([]);
	});
});
