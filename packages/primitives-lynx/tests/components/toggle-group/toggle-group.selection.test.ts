// ToggleGroup on Lynx: one toggle is on at a time, or several with `multiple`; on a desktop the arrows
// move focus between the toggles that take it.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import ToggleGroupDemo from "./fixtures/toggle-group-demo.svelte";

const value = () => screen.getByTestId("value").text;

describe("ToggleGroup", () => {
	it("keeps one toggle on at a time", async () => {
		await render(ToggleGroupDemo);
		await userEvent.tap(screen.getByTestId("right"));
		expect(value()).toBe("right");
		await userEvent.tap(screen.getByTestId("right"));
		expect(value()).toBe("none");
	});

	it("keeps several on with multiple", async () => {
		await render(ToggleGroupDemo, { props: { multiple: true } });
		await userEvent.tap(screen.getByTestId("right"));
		expect(value()).toBe("left+right");
	});

	it("disables its toggles", async () => {
		await render(ToggleGroupDemo, { props: { disabled: true } });
		await userEvent.tap(screen.getByTestId("right"));
		expect(value()).toBe("left");
		expect(screen.getByTestId("right").attribute("accessibility-traits")).toBe("button,disabled");
	});

	it("moves focus past a disabled toggle with an arrow, by the text's direction", async () => {
		await render(ToggleGroupDemo, {
			systemInfo: { platform: "macOS" },
			props: { direction: "rtl" },
		});
		const focused = vi.fn();
		hostApp.answer("setFocus", focused);
		await fireEvent(screen.getByTestId("left"), "focus");
		await fireEvent(screen.getByTestId("left"), "keydown", { key: "ArrowLeft" });
		expect(focused.mock.calls).toEqual([[{ focus: true }, screen.getByTestId("right")]]);
	});
});
