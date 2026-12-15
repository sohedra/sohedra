// Popover.Close on Lynx: a tap closes the popover through core's press; a tap on a disabled Close
// closes nothing, and counts as a tap inside the popup.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Close", () => {
	it("closes the popover on a tap", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverParts, { props: { onOpenChange } });
		await fireEvent.tap(byId("outer-trigger"));
		await fireEvent.tap(byId("close"));
		expect(byId("trigger-state").textContent).toBe("closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("close-press");
	});

	it("closes nothing while disabled", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverParts, { props: { onOpenChange } });
		await fireEvent.tap(byId("outer-trigger"));
		await fireEvent.tap(byId("close-off"));
		expect(byId("trigger-state").textContent).toBe("open");
		expect(onOpenChange).toHaveBeenCalledTimes(1);
	});
});
