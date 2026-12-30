import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, classesOf, drawDesktop, shown, value } from "../../kit/kit-slider.js";

describe("The keys of a slider's thumb on a desktop", () => {
	it.each([
		{ key: "ArrowRight", to: "51" },
		{ key: "ArrowUp", to: "51" },
		{ key: "ArrowLeft", to: "49" },
		{ key: "ArrowDown", to: "49" },
		{ key: "PageUp", to: "60" },
		{ key: "PageDown", to: "40" },
		{ key: "End", to: "100" },
		{ key: "Home", to: "0" },
		{ key: "a", to: "50" },
	])("go from 50 to $to with $key", async ({ key, to }) => {
		const { log, desktop } = await drawDesktop({ value: 50 });
		await desktop.press(key);
		expect(shown()).toBe(to);
		expect(log).toEqual(to === "50" ? [] : [`${to} keyboard 0`, `done ${to} keyboard`]);
	});

	it("step by the large step with Shift, and by the app's own steps", async () => {
		const { desktop } = await drawDesktop({ value: 50, step: 2, largeStep: 20 });
		await desktop.press("ArrowRight", { shiftKey: true });
		expect(shown()).toBe("70");
		await desktop.press("ArrowRight");
		expect(shown()).toBe("72");
	});

	it("go left and right the other way in right-to-left text, but not up and down", async () => {
		const { desktop } = await drawDesktop({ value: 50, direction: "rtl" });
		await desktop.press("ArrowLeft");
		expect(shown()).toBe("51");
		await desktop.press("ArrowUp");
		expect(shown()).toBe("52");
	});

	it("bring a value that is on no step onto one", async () => {
		const { desktop } = await drawDesktop({ value: 7, step: 5 });
		await desktop.press("ArrowRight");
		expect(shown()).toBe("10");
	});

	it("stop at the next thumb, and at the least distance to it", async () => {
		const { log, desktop } = await drawDesktop({ value: [20, 24], minStepsBetweenValues: 3 });
		await desktop.press("ArrowRight");
		await desktop.press("ArrowRight");
		expect(value()).toBe("[21,24]");
		await desktop.press("Home");
		await desktop.press("End");
		expect(value()).toBe("[21,24]");
		expect(log.at(-1)).toBe("done [21,24] keyboard");
	});

	it("commit nothing at the end, or for a change the app refuses", async () => {
		const { log, desktop, rerender } = await drawDesktop({ value: 100 });
		await desktop.press("ArrowRight");
		expect(log).toEqual([]);
		await rerender({ onValueChange: (_, details) => details.cancel() });
		await desktop.press("ArrowLeft");
		expect(log).toEqual(["99 keyboard 0"]);
		expect(shown()).toBe("100");
	});

	it("do nothing once the thumb is disabled, though it has the focus still", async () => {
		const { log, desktop, rerender } = await drawDesktop({ value: 50 });
		await rerender({ thumb: { disabled: true } });
		await desktop.press("ArrowRight");
		await rerender({ thumb: {}, disabled: true });
		await desktop.press("ArrowRight");
		expect(log).toEqual([]);
		expect(byId("thumb-0").attribute("focusable")).toBe(false);
	});

	it("are the app's where it says so", async () => {
		const { log } = await drawDesktop({
			thumb: { onkeydown: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
		});
		await fireEvent(byId("thumb-0"), "keydown", { key: "ArrowRight" });
		expect(log).toEqual([]);
	});

	it("make no drag of it", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowRight");
		expect(classesOf("root")).not.toContain("ui-dragging");
	});
});
