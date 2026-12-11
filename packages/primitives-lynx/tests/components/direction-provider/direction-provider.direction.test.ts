// What useDirection reads on Lynx: `ltr` outside a DirectionProvider and without a direction, else
// the provider's direction, which `current` follows; a popover places its logical sides by it.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId, report } from "../../kit/kit-layout.js";
import DirectionProviderDemo from "./fixtures/direction-provider-demo.svelte";
import DirectionProviderPopover from "./fixtures/direction-provider-popover.svelte";
import DirectionProviderProbe from "./fixtures/direction-provider-probe.svelte";

describe("DirectionProvider", () => {
	it("defaults useDirection to ltr outside a provider", async () => {
		await render(DirectionProviderProbe);
		expect(byId("direction").textContent).toBe("ltr");
	});

	it("defaults to ltr without a direction", async () => {
		await render(DirectionProviderDemo, { props: {} });
		expect(byId("direction").textContent).toBe("ltr");
	});

	it("provides its direction, and follows it when it changes", async () => {
		const { rerender } = await render(DirectionProviderDemo, { props: { direction: "rtl" } });
		expect(byId("direction").textContent).toBe("rtl");
		await rerender({ direction: "ltr" });
		expect(byId("direction").textContent).toBe("ltr");
	});
});

describe("DirectionProvider around Popover.Popup", () => {
	/** Opens the popover beside a trigger at x 150-250, and returns its popup. */
	async function open(lynx: Awaited<ReturnType<typeof render>>["lynx"]): Promise<Element> {
		await report(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await report(byId("trigger"), { left: 150, top: 60, width: 100, height: 40 }, lynx);
		await fireEvent.tap(byId("trigger"));
		const content = screen.getByText("Popover").parentElement as Element;
		const popup = content.parentElement as Element;
		lynx.setBoundingClientRect(popup, { left: 0, top: 0, width: 80, height: 40 });
		await report(content, { left: 0, top: 0, width: 80, height: 40 });
		return popup;
	}

	it("places inline-end on the right left to right", async () => {
		const { lynx } = await render(DirectionProviderPopover, { props: { direction: "ltr" } });
		const popup = await open(lynx);
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("left: 250px"));
	});

	it("places inline-end on the left right to left", async () => {
		const { lynx } = await render(DirectionProviderPopover, { props: { direction: "rtl" } });
		const popup = await open(lynx);
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("left: 70px"));
	});

	it("places again when the direction changes while open", async () => {
		const { lynx, rerender } = await render(DirectionProviderPopover, {
			props: { direction: "ltr" },
		});
		const popup = await open(lynx);
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("left: 250px"));
		await rerender({ direction: "rtl" });
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("left: 70px"));
	});
});
