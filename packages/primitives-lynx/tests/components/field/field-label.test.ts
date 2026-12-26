// Field.Label on Lynx: a tap on it focuses its text field, or presses its switch, once.
import { hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import FieldDemo from "./fixtures/field-demo.svelte";

const state = () => screen.getByTestId("switch-state").text;

describe("Field.Label", () => {
	it("focuses its text field", async () => {
		await render(FieldDemo);
		const focused = vi.fn();
		hostApp.answer("focus", focused);
		await userEvent.tap(screen.getByTestId("label"));
		expect(focused).toHaveBeenCalledOnce();
		expect(focused.mock.calls[0]![1]).toBe(screen.getByTestId("control"));
	});

	it("leaves a disabled text field alone", async () => {
		await render(FieldDemo, { props: { disabled: true } });
		const focused = vi.fn();
		hostApp.answer("focus", focused);
		await userEvent.tap(screen.getByTestId("label"));
		expect(focused).not.toHaveBeenCalled();
	});

	it("presses the switch in it, which a tap on the switch itself does once", async () => {
		await render(FieldDemo);
		await userEvent.tap(screen.getByTestId("switch-label"));
		expect(state()).toBe("on touched dirty");
		await userEvent.tap(screen.getByTestId("switch"));
		expect(state()).toBe("off touched");
	});

	it("leaves a press on a button in it to that button", async () => {
		await render(FieldDemo);
		await userEvent.tap(screen.getByTestId("why"));
		expect(state()).toBe("off");
	});
});
