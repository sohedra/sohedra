// What useDirection reads on Lynx: `ltr` outside a DirectionProvider and without a direction, else
// the provider's direction, which `current` follows; a popover places its logical sides by it.
import {
	fireEvent,
	render,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import DirectionProviderDemo from "./fixtures/direction-provider-demo.svelte";
import DirectionProviderPopover from "./fixtures/direction-provider-popover.svelte";
import DirectionProviderProbe from "./fixtures/direction-provider-probe.svelte";

describe("DirectionProvider", () => {
	it("defaults useDirection to ltr outside a provider", async () => {
		await render(DirectionProviderProbe);
		expect(screen.getByTestId("direction")).toHaveTextContent("ltr");
	});

	it("defaults to ltr without a direction", async () => {
		await render(DirectionProviderDemo);
		expect(screen.getByTestId("direction")).toHaveTextContent("ltr");
	});

	it("provides its direction, and follows it when it changes", async () => {
		const { rerender } = await render(DirectionProviderDemo, { props: { direction: "rtl" } });
		expect(screen.getByTestId("direction")).toHaveTextContent("rtl");
		await rerender({ direction: "ltr" });
		expect(screen.getByTestId("direction")).toHaveTextContent("ltr");
	});
});

describe("DirectionProvider around Popover.Positioner", () => {
	/** Opens the popover beside a trigger at x 150-250, and returns its positioner. */
	async function open(): Promise<ScreenElement> {
		const page = { left: 0, top: 0, width: 390, height: 844 };
		await fireEvent.layout(screen.getByTestId("page"), page);
		const trigger = screen.getByTestId("trigger");
		await fireEvent.layout(trigger, { left: 150, top: 60, width: 100, height: 40 });
		await userEvent.tap(trigger);
		const positioner = screen.getByTestId("positioner");
		await fireEvent.layout(positioner, { left: 0, top: 0, width: 80, height: 40 });
		return positioner;
	}

	it("places inline-end on the right left to right", async () => {
		await render(DirectionProviderPopover, { props: { direction: "ltr" } });
		expect(await open()).toHaveStyle({ left: "250px" });
	});

	it("places inline-end on the left right to left", async () => {
		await render(DirectionProviderPopover, { props: { direction: "rtl" } });
		expect(await open()).toHaveStyle({ left: "70px" });
	});

	it("places again when the direction changes while open", async () => {
		const { rerender } = await render(DirectionProviderPopover, { props: { direction: "ltr" } });
		const positioner = await open();
		expect(positioner).toHaveStyle({ left: "250px" });
		await rerender({ direction: "rtl" });
		expect(positioner).toHaveStyle({ left: "70px" });
	});
});
