import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, drawDesktop, edit, shown, value } from "../../kit/kit-number-field.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

const turn = (deltaY: number, deltaX = 0) => fireEvent(byId("input"), "wheel", { deltaX, deltaY });

describe("The keys of a number field on a desktop", () => {
	it("step it, and commit each step", async () => {
		const { log, desktop } = await drawDesktop({ value: 5, max: 20 });
		await desktop.press("ArrowUp");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowUp", { shiftKey: true });
		expect(value()).toBe("15");
		expect(log).toEqual([
			"6 keyboard",
			"done 6 keyboard",
			"5 keyboard",
			"done 5 keyboard",
			"15 keyboard",
			"done 15 keyboard",
		]);
	});

	it("step by the small step with Alt, and by the app's own steps", async () => {
		const { desktop } = await drawDesktop({ value: 1, smallStep: 0.25, largeStep: 4, step: 2 });
		await fireEvent(byId("input"), "keydown", { key: "ArrowUp", altKey: true });
		expect(value()).toBe("1.25");
		await desktop.press("ArrowUp", { shiftKey: true });
		expect(value()).toBe("5.25");
		await desktop.press("ArrowUp");
		expect(value()).toBe("7.25");
	});

	it("go to the ends of its range with Home and End, where it has them", async () => {
		const { log, desktop, rerender } = await drawDesktop({ value: 5, min: 0, max: 20 });
		await desktop.press("End");
		expect(value()).toBe("20");
		await desktop.press("End");
		await desktop.press("Home");
		expect(value()).toBe("0");
		expect(log.filter((entry) => entry.startsWith("done"))).toHaveLength(2);
		await rerender({ min: undefined, value: 6 });
		await desktop.press("Home");
		expect(value()).toBe("6");
	});

	it("step from the text that is typed", async () => {
		const { desktop } = await drawDesktop({ value: 5 });
		await edit("41");
		await desktop.press("ArrowUp");
		expect(value()).toBe("42");
		expect(shown()).toBe("42");
	});

	it("step from the typed text also where the app doesn't store it", async () => {
		const { log, desktop } = await drawDesktop({ value: 5, isRefused: true });
		await edit("41");
		await desktop.press("ArrowUp");
		expect(log).toEqual(["41 input-change", "42 keyboard", "done 42 keyboard"]);
	});

	it("step from the number and not from its rounded text", async () => {
		const { desktop } = await drawDesktop({ value: 1.23456 });
		await desktop.press("ArrowUp");
		expect(value()).toBe("2.23456");
	});

	it("commit nothing at the end of the range, or for a step that the app refuses", async () => {
		const { log, desktop, rerender } = await drawDesktop({ value: 5, max: 5 });
		await desktop.press("ArrowUp");
		expect(log).toEqual([]);
		await rerender({ onValueChange: (_, details) => details.cancel() });
		await desktop.press("ArrowDown");
		expect(log).toEqual(["4 keyboard"]);
	});

	it("do nothing while it is read-only", async () => {
		const { log, desktop } = await drawDesktop({ value: 5, max: 9, readOnly: true });
		await desktop.press("ArrowUp");
		await desktop.press("End");
		expect(log).toEqual([]);
	});

	it("are the app's where it says so", async () => {
		const { desktop } = await drawDesktop({
			value: 5,
			input: { onkeydown: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
		});
		await desktop.press("ArrowUp");
		expect(value()).toBe("5");
	});
});

describe("The mouse's wheel over a number field", () => {
	it("steps it where the app allows that, and commits each step", async () => {
		const { log } = await drawDesktop({ value: 5, allowWheelScrub: true });
		await turn(-3);
		expect(value()).toBe("6");
		await turn(12);
		await turn(12);
		expect(value()).toBe("4");
		expect(log.slice(0, 2)).toEqual(["6 wheel", "done 6 wheel"]);
	});

	it.each([
		{ what: "the app doesn't allow it", props: {} },
		{ what: "it is read-only", props: { allowWheelScrub: true, readOnly: true } },
		{ what: "it is disabled", props: { allowWheelScrub: true, disabled: true } },
	])("does nothing while $what", async ({ props }) => {
		await drawDesktop({ value: 5, ...props });
		await turn(-3);
		expect(value()).toBe("5");
	});

	it("does nothing sideways, or while the user is elsewhere", async () => {
		const { desktop } = await drawDesktop({ value: 5, allowWheelScrub: true });
		await turn(1, 9);
		await desktop.focus(null);
		await turn(-3);
		expect(value()).toBe("5");
	});
});
