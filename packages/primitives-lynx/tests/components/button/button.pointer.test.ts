// Button on Lynx: a tap, Enter and Space press it; a disabled one hears none of them, and stays
// focusable only when asked to.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ButtonDemo from "./fixtures/button-demo.svelte";

const systemInfo = { platform: "macOS" } as const;

describe("Button", () => {
	it("hears a tap, and is a button to assistive technology", async () => {
		const presses: string[] = [];
		await render(ButtonDemo, { props: { presses } });
		await userEvent.tap(screen.getByRole("button", { name: "Save" }));
		expect(presses).toEqual(["tap"]);
	});

	it("hears Enter and Space on a desktop", async () => {
		const presses: string[] = [];
		await render(ButtonDemo, { systemInfo, props: { presses } });
		await fireEvent(screen.getByTestId("button"), "keydown", { key: "Enter" });
		await fireEvent(screen.getByTestId("button"), "keydown", { key: " " });
		expect(presses).toEqual(["keydown", "keydown"]);
	});

	it("hears nothing while disabled, and takes focus only when asked to", async () => {
		const presses: string[] = [];
		const props = { presses, disabled: true, focusableWhenDisabled: false };
		const { rerender } = await render(ButtonDemo, { systemInfo, props });
		const button = screen.getByTestId("button");
		await userEvent.tap(button);
		await fireEvent(button, "keydown", { key: "Enter" });
		expect(presses).toEqual([]);
		expect(button).toHaveTextContent("Off");
		expect(button.attribute("focusable")).toBe(false);
		await rerender({ focusableWhenDisabled: true });
		expect(button.attribute("focusable")).toBe(true);
	});
});
