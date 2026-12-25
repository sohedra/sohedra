// Popover.Trigger on Lynx: a tap toggles the popover, and says so to `onOpenChange`; a disabled one
// ignores it; it passes its state to its children.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Trigger", () => {
	it("opens and closes on a tap on its trigger", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverDemo, { props: { onOpenChange } });
		const state = screen.getByTestId("state");
		expect(state).toHaveTextContent("outer closed, inner closed");
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		expect(state).toHaveTextContent("outer open, inner closed");
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		expect(state).toHaveTextContent("outer closed, inner closed");
		expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.reason])).toEqual([
			[true, "trigger-press"],
			[false, "trigger-press"],
		]);
	});

	it("ignores a tap while disabled", async () => {
		await render(PopoverParts, { props: { disabled: true } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		expect(screen.getByTestId("trigger-state")).toHaveTextContent("closed");
		expect(screen.queryByTestId("outer-positioner")).toBeNull();
	});

	it("passes its state to its children", async () => {
		await render(PopoverParts);
		expect(screen.getByTestId("trigger-state")).toHaveTextContent("closed");
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		expect(screen.getByTestId("trigger-state")).toHaveTextContent("open");
	});
});
