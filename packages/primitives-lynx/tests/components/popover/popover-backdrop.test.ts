// Popover.Backdrop on Lynx: it covers the screen beneath the popup and takes taps, so a tap outside
// the popup lands on it and closes the popover; its content gets its state.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Backdrop", () => {
	it("covers the screen and takes taps, with its state", async () => {
		await render(PopoverParts, { props: { backdrop: true } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		const backdrop = screen.getByTestId("backdrop");
		// The test's phone is 844 px high, which covers it turned too.
		expect(backdrop).toHaveStyle({ width: "844px", height: "844px" });
		expect(backdrop.attribute("event-through")).toBe(false);
		expect(screen.getByTestId("backdrop-state")).toHaveTextContent("open");
	});

	it.each([false, true])(
		"shows with the popup, once it is placed (keepMounted: %s)",
		async (keepMounted) => {
			await render(PopoverParts, { props: { backdrop: true, keepMounted } });
			await userEvent.tap(screen.getByTestId("outer-trigger"));
			expect(screen.getByTestId("outer-positioner")).toHaveStyle({ opacity: "0" });
			expect(screen.getByTestId("backdrop")).toHaveStyle({ opacity: "0" });
			await userEvent.tap(screen.getByTestId("outer-trigger"));

			expect(await openOuter()).toHaveStyle({ opacity: "1" });
			const backdrop = screen.getByTestId("backdrop");
			expect([backdrop.style("opacity"), backdrop.style("display")]).toEqual([
				undefined,
				undefined,
			]);
		},
	);

	it("has a popup to wait for again once a kept-mounted one closes", async () => {
		await render(PopoverParts, { props: { backdrop: true, keepMounted: true } });
		const positioner = await openOuter();
		expect(positioner).toHaveStyle({ opacity: "1" });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		expect(positioner).toHaveStyle({ opacity: "0" });
	});

	it("closes the popover on a tap", async () => {
		const onOpenChange = vi.fn();
		await render(PopoverParts, { props: { backdrop: true, onOpenChange } });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		await userEvent.tap(screen.getByTestId("backdrop"));
		expect(screen.getByTestId("trigger-state")).toHaveTextContent("closed");
		expect(onOpenChange.mock.lastCall?.[1].reason).toBe("outside-press");
	});

	it("is hidden while a kept-mounted popup is closed", async () => {
		await render(PopoverParts, { props: { backdrop: true, keepMounted: true } });
		expect(screen.queryByTestId("backdrop")).toBeNull();
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		const backdrop = screen.getByTestId("backdrop");
		await userEvent.tap(backdrop);
		expect(backdrop).toHaveStyle({ display: "none" });
	});
});
