// Popover.Positioner on Lynx: hidden until Lynx has measured the anchor and the popup, then placed
// against the anchor with its placement props, again when the page scrolls or the anchor shifts.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId, report } from "../../kit/kit-layout.js";
import { openOuter } from "../../kit/kit-popover.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Positioner", () => {
	it("is hidden until measured, then placed below its trigger", async () => {
		const { lynx } = await render(PopoverDemo);
		const positioner = await openOuter(lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("opacity: 1"));
		expect(positioner.getAttribute("style")).toContain("top: 100px");
	});

	it("follows its trigger when the page scrolls", async () => {
		const { lynx } = await render(PopoverDemo);
		const positioner = await openOuter(lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 100px"));
		lynx.setBoundingClientRect(byId("outer-trigger"), {
			left: 24,
			top: 10,
			width: 160,
			height: 40,
		});
		await fireEvent(byId("page"), "scroll", { detail: { scrollTop: 50 } });
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 50px"));
	});

	it("doesn't measure again when it is reported at a new place, the same size", async () => {
		const { lynx } = await render(PopoverDemo);
		const positioner = await openOuter(lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 100px"));
		const measured = () =>
			lynx.invocations.filter(({ method }) => method === "boundingClientRect").length;
		const before = measured();
		await report(positioner, { left: 5, top: 100, width: 200, height: 120 });
		expect(measured()).toBe(before);
	});

	it("passes its state to its children", async () => {
		const { lynx } = await render(PopoverParts, { props: { align: "start" } });
		await openOuter(lynx);
		expect(byId("positioner-state").textContent).toBe("bottom start");
	});

	it("places with its side offset and alignment", async () => {
		const { lynx } = await render(PopoverParts, { props: { sideOffset: 8, align: "start" } });
		const positioner = await openOuter(lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 108px"));
		expect(positioner.getAttribute("style")).toContain("left: 24px");
	});

	it("places against its anchor", async () => {
		const { lynx } = await render(PopoverParts, { props: { anchored: true } });
		lynx.setBoundingClientRect(byId("anchor"), { left: 100, top: 300, width: 100, height: 40 });
		const positioner = await openOuter(lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 340px"));
	});

	it("follows its anchor's layout shifts", async () => {
		const { lynx } = await render(PopoverParts);
		const positioner = await openOuter(lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 100px"));
		await report(byId("outer-trigger"), { left: 24, top: 160, width: 160, height: 40 }, lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 200px"));
	});

	it("doesn't follow its anchor's layout shifts with disableAnchorTracking", async () => {
		const { lynx } = await render(PopoverParts, { props: { disableAnchorTracking: true } });
		const positioner = await openOuter(lynx);
		await vi.waitFor(() => expect(positioner.getAttribute("style")).toContain("top: 100px"));
		const measured = () =>
			lynx.invocations.filter(({ method }) => method === "boundingClientRect").length;
		const before = measured();
		await report(byId("outer-trigger"), { left: 24, top: 160, width: 160, height: 40 }, lynx);
		expect(measured()).toBe(before);
	});
});
