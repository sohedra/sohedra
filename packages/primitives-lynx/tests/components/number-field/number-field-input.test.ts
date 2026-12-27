// NumberField.Input on Lynx: what is typed is the value at once and is formatted as the field is left;
// text that is no number doesn't stay; the keyboard fits the numbers it takes.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { NumberFieldRootProps } from "../../../src/index.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

const input = () => screen.getByTestId("input");
const text = (id: string) => screen.getByTestId(id).text;

describe("NumberField.Input", () => {
	it("takes a number as it is typed, and formats it once it is left", async () => {
		const onValueCommitted = vi.fn();
		await render(NumberFieldDemo, { props: { onValueCommitted } });
		await userEvent.type(input(), "1234.5");
		expect(text("value")).toBe("1234.5");
		expect(input().text).toBe("1,234.5");
		expect(onValueCommitted.mock.calls.map(([value]) => value)).toEqual([1234.5]);
	});

	it("shows its text again in place of one that is no number", async () => {
		await render(NumberFieldDemo, { props: { defaultValue: 12 } });
		await fireEvent(input(), "input", { value: "12x", selectionStart: 3, selectionEnd: 3 });
		expect(input().text).toBe("12");
		await userEvent.clear(input());
		expect(text("value")).toBe("none");
	});

	it("asks for the keyboard that has the keys its numbers need", async () => {
		const { rerender } = await render(NumberFieldDemo);
		expect(input().attribute("type")).toBe("text");
		await rerender({ min: 0 });
		expect(input().attribute("type")).toBe("digit");
		await rerender({ min: 0, format: { maximumFractionDigits: 0 } });
		expect(input().attribute("type")).toBe("number");
	});

	it("steps with the arrows on a desktop", async () => {
		await render(NumberFieldDemo, {
			systemInfo: { platform: "macOS" },
			props: { defaultValue: 5, max: 20 },
		});
		await fireEvent(input(), "keydown", { key: "ArrowUp" });
		expect(text("value")).toBe("6");
		await fireEvent(input(), "keydown", { key: "ArrowUp", shiftKey: true });
		expect(text("value")).toBe("16");
		await fireEvent(input(), "keydown", { key: "End" });
		expect(text("value")).toBe("20");
	});

	it("blocks its form while it is empty, if it must not be, or out of its range", async () => {
		await render(NumberFieldDemo, { props: { required: true, max: 10, allowOutOfRange: true } });
		await userEvent.tap(screen.getByTestId("submit"));
		expect(text("missing")).toBe("Enter an amount");
		await userEvent.type(input(), "11");
		await userEvent.tap(screen.getByTestId("submit"));
		expect(text("over")).toBe("Too much");
		await userEvent.clear(input());
		await userEvent.type(input(), "9");
		await userEvent.tap(screen.getByTestId("submit"));
		expect(text("sent")).toBe('{"amount":9}');
	});

	it("asks an iPhone for its number pad only if that shows all of the text", async () => {
		const props: NumberFieldRootProps = { min: 0 };
		const { rerender } = await render(NumberFieldDemo, { systemInfo: { platform: "iOS" }, props });
		const type = () => input().attribute("type");
		expect(type()).toBe("text");
		await rerender({ min: 0, format: { maximumFractionDigits: 0 } });
		expect(type()).toBe("text");
		await rerender({ min: 0, max: 30, format: { maximumFractionDigits: 0 } });
		expect(type()).toBe("number");
	});
});
