// NumberField.ScrubArea on Lynx: a finger that moves along its axis steps the value, and commits it as
// it goes.
import { fireEvent, render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

const area = () => screen.getByTestId("area");
const value = () => Number(screen.getByTestId("value").text);

/** Lays the area out so that the finger, which is in its middle, is at `x`. */
const moveTo = (x: number) => fireEvent.layout(area(), { left: x, top: 0, width: 0, height: 0 });

describe("NumberField.ScrubArea", () => {
	it("steps by how far the finger moves, and commits as it goes", async () => {
		const onValueCommitted = vi.fn();
		await render(NumberFieldDemo, { props: { defaultValue: 0, onValueCommitted } });
		await moveTo(100);
		await fireEvent(area(), "touchstart");
		await moveTo(110);
		await fireEvent(area(), "touchmove");
		const scrubbed = value();
		expect(scrubbed).toBeGreaterThan(0);
		expect(area().attribute("class")).toContain("ui-scrubbing");
		await moveTo(90);
		await fireEvent(area(), "touchmove");
		expect(value()).toBeLessThan(0);
		expect(onValueCommitted).not.toHaveBeenCalled();
		await fireEvent(area(), "touchend");
		expect(onValueCommitted).toHaveBeenCalledOnce();
		expect(area().attribute("class")).not.toContain("ui-scrubbing");
	});

	it("steps by whole steps, though a phone tells of parts of a pixel", async () => {
		await render(NumberFieldDemo, { props: { defaultValue: 0, step: 0.5 } });
		await moveTo(100);
		await fireEvent(area(), "touchstart");
		await moveTo(107.36);
		await fireEvent(area(), "touchmove");
		expect(value() % 0.5).toBe(0);
		expect(value()).toBeGreaterThan(0);
	});

	it("ends without a commit when the field is read-only", async () => {
		const onValueCommitted = vi.fn();
		await render(NumberFieldDemo, { props: { defaultValue: 0, onValueCommitted, stopAt: 10 } });
		await moveTo(100);
		await fireEvent(area(), "touchstart");
		await moveTo(110);
		await fireEvent(area(), "touchmove");
		expect(value()).toBe(10);
		await moveTo(130);
		await fireEvent(area(), "touchmove");
		await fireEvent(area(), "touchend");
		expect(value()).toBe(10);
		expect(onValueCommitted).not.toHaveBeenCalled();
	});
});
