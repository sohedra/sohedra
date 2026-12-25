// Popover.Close on Lynx: a tap closes the popover through core's press; a tap on a disabled Close
// closes nothing, and counts as a tap inside the popup.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Close", () => {
	it("closes the popover on a tap", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverParts, { props: { onOpenChange } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await userEvent.tap(screen.getByRole("button", { name: "Close" }));
		expect(screen.getByTestId("trigger-state")).toHaveTextContent("closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("close-press");
	});

	it("closes nothing while disabled", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverParts, { props: { onOpenChange } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await userEvent.tap(screen.getByRole("button", { name: "Off" }));
		expect(screen.getByTestId("trigger-state")).toHaveTextContent("open");
		expect(onOpenChange).toHaveBeenCalledTimes(1);
	});
});
