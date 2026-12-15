// Popover.Backdrop on Lynx: it covers the screen beneath the popup and takes taps, so a tap outside
// the popup lands on it and closes the popover; its content gets its state.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Backdrop", () => {
	it("covers the screen and takes taps, with its state", async () => {
		await render(PopoverParts, { props: { backdrop: true } });
		await fireEvent.tap(byId("outer-trigger"));
		const backdrop = byId("backdrop");
		expect(backdrop.getAttribute("style")).toContain("width: 100vw; height: 100vh");
		expect(backdrop.getAttribute("event-through")).toBe("false");
		expect(byId("backdrop-state").textContent).toBe("open");
	});

	it.each([false, true])(
		"shows with the popup, once it is placed (keepMounted: %s)",
		async (keepMounted) => {
			const { lynx } = await render(PopoverParts, { props: { backdrop: true, keepMounted } });
			await fireEvent.tap(byId("outer-trigger"));
			expect(byId("outer-positioner").getAttribute("style")).toContain("opacity: 0");
			expect(byId("backdrop").getAttribute("style")).toMatch(/opacity: 0$/);
			await fireEvent.tap(byId("outer-trigger"));

			await openOuter(lynx);
			await vi.waitFor(() =>
				expect(byId("outer-positioner").getAttribute("style")).toContain("opacity: 1"),
			);
			expect(byId("backdrop").getAttribute("style")).not.toMatch(/opacity|display/);
		},
	);

	it("has a popup to wait for again once a kept-mounted one closes", async () => {
		const { lynx } = await render(PopoverParts, { props: { backdrop: true, keepMounted: true } });
		await openOuter(lynx);
		const positioner = byId("outer-positioner");
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("opacity: 1"));
		await fireEvent.tap(byId("outer-trigger"));
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("opacity: 0"));
	});

	it("closes the popover on a tap", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverParts, { props: { backdrop: true, onOpenChange } });
		await fireEvent.tap(byId("outer-trigger"));
		await fireEvent.tap(byId("backdrop"));
		expect(byId("trigger-state").textContent).toBe("closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("outside-press");
	});

	it("is hidden while a kept-mounted popup is closed", async () => {
		await render(PopoverParts, { props: { backdrop: true, keepMounted: true } });
		expect(byId("backdrop").getAttribute("style")).toMatch(/display: none$/);
	});
});
