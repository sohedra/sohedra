import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	edit,
	shown,
	value,
	type NumberPageProps,
} from "../../kit/kit-number-field.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

/** A finger on the area, `x` and `y` px from where it began. */
const finger = (event: "touchstart" | "touchmove" | "touchend" | "touchcancel", x = 0, y = 0) =>
	fireEvent(byId("area"), event, { x: 100 + x, y: 100 + y });

/** The number after the finger went from place to place. */
async function scrubbed(props: NumberPageProps, ...places: [x: number, y?: number][]) {
	const page = await drawPhone({ value: 0, ...props });
	await finger("touchstart");
	for (const place of places) {
		await finger("touchmove", ...place);
	}
	return page;
}

describe("A finger that goes along a number field's scrub area", () => {
	it("steps by each pixel, up and down, and commits as it goes", async () => {
		const { log } = await scrubbed({}, [5], [-3]);
		expect(value()).toBe("-3");
		expect(classesOf("root")).toContain("ui-scrubbing");
		await finger("touchend", -3);
		expect(classesOf("root")).not.toContain("ui-scrubbing");
		expect(log).toEqual(["5 scrub", "-3 scrub", "done -3 scrub"]);
	});

	it("steps by whole steps, though a phone tells of parts of a pixel", async () => {
		await scrubbed({ step: 0.5 }, [7.36]);
		expect(value()).toBe("3.5");
	});

	it("steps once it has gone as far as the app says", async () => {
		await scrubbed({ area: { pixelSensitivity: 10 } }, [4], [9]);
		expect(value()).toBe("0");
		await finger("touchmove", 10);
		expect(value()).toBe("1");
	});

	it("steps up as it goes up on a vertical one, and not sideways", async () => {
		await scrubbed({ area: { direction: "vertical" } }, [20, 0], [20, -6]);
		expect(value()).toBe("6");
	});

	it("stays in the range", async () => {
		const { log } = await scrubbed({ max: 10 }, [50], [60]);
		expect(value()).toBe("10");
		await finger("touchend", 60);
		expect(log).toEqual(["10 scrub", "done 10 scrub"]);
	});

	it("keeps its slide from a scroll-view", async () => {
		const { rerender } = await drawPhone();
		const [[from]] = byId("area").attribute("consume-slide-event") as [[number]];
		expect(from).toBe(-45);
		await rerender({ area: { direction: "vertical" } });
		expect(byId("area").attribute("consume-slide-event")).toEqual([
			[45, 135],
			[-135, -45],
		]);
	});

	it("commits also when a scroll-view takes the finger", async () => {
		const { log } = await scrubbed({}, [5]);
		await finger("touchcancel", 5);
		expect(log.at(-1)).toBe("done 5 scrub");
		await finger("touchmove", 9);
		expect(value()).toBe("5");
	});

	it("shows the scrubbed number in place of the text that was typed", async () => {
		await drawPhone({ value: 5 });
		await edit("5x");
		await finger("touchstart");
		await finger("touchmove", 4);
		expect(shown()).toBe("9");
	});

	it.each([{ disabled: true }, { readOnly: true }])("does nothing with %o", async (props) => {
		const { log } = await scrubbed({ ...props }, [20]);
		await finger("touchend", 20);
		expect(log).toEqual([]);
		expect(classesOf("root")).not.toContain("ui-scrubbing");
	});

	it("ends with its area, which the field no longer has", async () => {
		const { log, rerender } = await scrubbed({}, [5]);
		await rerender({ hasArea: false });
		expect(classesOf("root")).not.toContain("ui-scrubbing");
		expect(log).toEqual(["5 scrub"]);
	});

	it.each([
		{ what: "is turned off", props: { disabled: true } },
		{ what: "is made read-only", props: { readOnly: true } },
		{ what: "goes", props: { isShown: false } },
	])("stops without a commit as the field $what", async ({ props }) => {
		const { log, rerender } = await scrubbed({}, [5]);
		await rerender(props);
		await rerender({ disabled: false, readOnly: false, isShown: true });
		expect(classesOf("root")).not.toContain("ui-scrubbing");
		await finger("touchmove", 9);
		await finger("touchend", 9);
		expect(log).toEqual(["5 scrub"]);
	});
});

describe("The mouse on a number field's scrub area", () => {
	it("steps while the button is down, also off the area, and puts the user in the input", async () => {
		const { log, desktop } = await drawDesktop({ value: 0 });
		await desktop.focus(null);
		await desktop.hold(byId("area"), { x: 100, y: 100 });
		expect(desktop.focused).toBe("input");
		await desktop.drag(byId("page"), { x: 104, y: 300 });
		expect(value()).toBe("4");
		await desktop.release(byId("page"), { x: 104, y: 300 });
		await desktop.drag(byId("page"), { x: 120, y: 300 });
		expect(log).toEqual(["4 scrub", "done 4 scrub"]);
		expect(desktop.focused).toBe("input");
	});

	it("goes on from a release outside the window only until the mouse is back", async () => {
		const { log, desktop } = await drawDesktop({ value: 0 });
		await desktop.hold(byId("area"), { x: 100, y: 100 });
		await fireEvent(byId("page"), "mousemove", { buttons: 0, pageX: 150 });
		expect(log).toEqual(["done 0 scrub"]);
		expect(classesOf("root")).not.toContain("ui-scrubbing");
	});

	it("takes the typed text along, which it doesn't commit first", async () => {
		const { log, desktop } = await drawDesktop({ value: 5 });
		await edit("41");
		await desktop.hold(byId("area"), { x: 100, y: 100 });
		await desktop.drag(byId("area"), { x: 104, y: 100 });
		await desktop.release(byId("area"), { x: 104, y: 100 });
		expect(log).toEqual(["41 input-change", "45 scrub", "done 45 scrub"]);
	});

	it("starts nothing with another button", async () => {
		const { desktop } = await drawDesktop({ value: 0 });
		await desktop.rightClick(byId("area"));
		await desktop.drag(byId("page"), { x: 104, y: 0 });
		expect(value()).toBe("0");
	});

	it("goes on when another button goes down and up meanwhile", async () => {
		const { desktop } = await drawDesktop({ value: 0 });
		await desktop.hold(byId("area"), { x: 100, y: 100 });
		await fireEvent(byId("area"), "mousedown", { button: 2, buttons: 3, pageX: 100, pageY: 100 });
		await fireEvent(byId("area"), "mouseup", { button: 2, buttons: 1, pageX: 100, pageY: 100 });
		await desktop.drag(byId("area"), { x: 104, y: 100 });
		expect(value()).toBe("4");
	});
});
