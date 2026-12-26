// NumberField.Increment and Decrement on Lynx: a tap steps once, holding steps on until the finger goes
// or the bound is reached, and a scroll that starts on one steps nothing.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

const value = () => Number(screen.getByTestId("value").text);
const more = () => screen.getByTestId("more");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("NumberField.Increment", () => {
	it("steps once with each tap, down with Decrement", async () => {
		const onValueCommitted = vi.fn();
		await render(NumberFieldDemo, { props: { defaultValue: 5, onValueCommitted } });
		await userEvent.tap(more());
		await userEvent.tap(more());
		expect(value()).toBe(7);
		await userEvent.tap(screen.getByTestId("less"));
		expect(value()).toBe(6);
		expect(onValueCommitted.mock.calls.map(([committed]) => committed)).toEqual([6, 7, 6]);
	});

	it("steps on while it is held, and commits once as the finger goes", async () => {
		const onValueCommitted = vi.fn();
		await render(NumberFieldDemo, { props: { defaultValue: 0, onValueCommitted } });
		await fireEvent(more(), "touchstart");
		await wait(700);
		expect(value()).toBeGreaterThan(2);
		expect(onValueCommitted).not.toHaveBeenCalled();
		await fireEvent(more(), "touchend");
		await fireEvent(more(), "tap");
		const held = value();
		await wait(150);
		expect(value()).toBe(held);
		expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(held, expect.anything());
	});

	it("steps with a screen reader's tap, which has no touch, also after a hold", async () => {
		await render(NumberFieldDemo, { props: { defaultValue: 0 } });
		await fireEvent(more(), "touchstart");
		await wait(80);
		await fireEvent(more(), "touchend");
		expect(value()).toBe(1);
		await wait(350);
		await fireEvent(more(), "tap");
		expect(value()).toBe(2);
	});

	it("stops at the bound, where it is off", async () => {
		await render(NumberFieldDemo, { props: { defaultValue: 8, max: 10 } });
		await fireEvent(more(), "touchstart");
		await wait(700);
		expect(value()).toBe(10);
		expect(more().attribute("accessibility-traits")).toBe("button,disabled");
		await fireEvent(more(), "touchend");
	});
});
