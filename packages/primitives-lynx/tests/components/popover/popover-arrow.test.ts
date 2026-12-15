// Popover.Arrow on Lynx: placed once Lynx reports its box, on the popup's edge that faces the
// trigger, and passing its state to its children.
import { render } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId, report } from "../../kit/kit-layout.js";
import { openOuter } from "../../kit/kit-popover.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Arrow", () => {
	it("is placed once Lynx reports its box", async () => {
		const { lynx } = await render(PopoverDemo);
		await openOuter(lynx);
		await vi.waitFor(() => expect(byId("outer-arrow").getAttribute("style")).toMatch(/left: \d/));
	});

	it.each([
		{ side: "top", left: 24, edge: "bottom", along: "left" },
		{ side: "right", left: 24, edge: "left", along: "top" },
		{ side: "left", left: 220, edge: "right", along: "top" },
	] as const)(
		"sits on the edge that faces its trigger on the $side",
		async ({ side, left, edge, along }) => {
			const { lynx } = await render(PopoverDemo, { props: { side } });
			await openOuter(lynx, { left, top: 400, width: 160, height: 40 });
			await vi.waitFor(() => {
				const style = byId("outer-arrow").getAttribute("style") ?? "";
				const declarations = style
					.split(";")
					.map((each) => each.trim())
					.filter(Boolean);
				expect(declarations).toHaveLength(3);
				expect(declarations).toContain("position: absolute");
				expect(declarations).toContain(`${edge}: -6px`);
				expect(declarations).toContainEqual(expect.stringMatching(new RegExp(`^${along}: [1-9]`)));
			});
		},
	);

	it("follows a new size on Android", async () => {
		const { lynx } = await render(PopoverDemo, { lynx: { systemInfo: { platform: "Android" } } });
		await openOuter(lynx);
		const arrow = byId("outer-arrow");
		await vi.waitFor(() => expect(arrow.getAttribute("style")).toContain("left: 93px"));
		await report(arrow, { left: 93, top: 92, width: 24, height: 24 }, lynx);
		await vi.waitFor(() => expect(arrow.getAttribute("style")).toContain("left: 87px"));
	});

	it("stays in place when iOS reports its transformed box", async () => {
		const { lynx } = await render(PopoverDemo, { lynx: { systemInfo: { platform: "iOS" } } });
		await openOuter(lynx);
		const arrow = byId("outer-arrow");
		await vi.waitFor(() => expect(arrow.getAttribute("style")).toMatch(/left: \d/));
		const placed = arrow.getAttribute("style");
		await report(arrow, { left: 90, top: 92, width: 17, height: 17 }, lynx);
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(arrow.getAttribute("style")).toBe(placed);
	});

	it("passes its state to its children", async () => {
		const { lynx } = await render(PopoverParts);
		await openOuter(lynx);
		expect(byId("arrow-state").textContent).toBe("bottom");
	});
});
