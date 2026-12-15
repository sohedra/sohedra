// Popover.Trigger on Lynx: a tap toggles the popover, and says so to `onOpenChange`; a disabled one
// ignores it; it passes its state to its children.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverParts from "./fixtures/popover-parts.svelte";

const state = () => screen.getByText(/^outer /).textContent;

describe("Popover.Trigger", () => {
	it("opens and closes on a tap on its trigger", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverDemo, { props: { onOpenChange } });
		expect(state()).toBe("outer closed, inner closed");
		await fireEvent.tap(byId("outer-trigger"));
		expect(state()).toBe("outer open, inner closed");
		await fireEvent.tap(byId("outer-trigger"));
		expect(state()).toBe("outer closed, inner closed");
		expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.reason])).toEqual([
			[true, "trigger-press"],
			[false, "trigger-press"],
		]);
	});

	it("ignores a tap while disabled", async () => {
		await render(PopoverParts, { props: { disabled: true } });
		await fireEvent.tap(byId("outer-trigger"));
		expect(byId("trigger-state").textContent).toBe("closed");
		expect(document.querySelector("#outer-positioner")).toBeNull();
	});

	it("passes its state to its children", async () => {
		await render(PopoverParts);
		expect(byId("trigger-state").textContent).toBe("closed");
		await fireEvent.tap(byId("outer-trigger"));
		expect(byId("trigger-state").textContent).toBe("open");
	});
});
