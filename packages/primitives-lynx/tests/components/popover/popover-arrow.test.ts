// Popover.Arrow on Lynx: placed once Lynx reports its box, on the popup's edge that faces the
// trigger, and passing its state to its children.
import { fireEvent, render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { openOuter } from "../../kit/kit-popover.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverParts from "./fixtures/popover-parts.svelte";

const SIDES = ["left", "right", "top", "bottom"];

describe("Popover.Arrow", () => {
	it.each([
		{ side: "bottom", left: 24, edge: "top", along: "left" },
		{ side: "top", left: 24, edge: "bottom", along: "left" },
		{ side: "right", left: 24, edge: "left", along: "top" },
		{ side: "left", left: 220, edge: "right", along: "top" },
	] as const)(
		"sits on the edge that faces its trigger on the $side, once Lynx reports its box",
		async ({ side, left, edge, along }) => {
			await render(PopoverDemo, { props: { side } });
			await openOuter({ left, top: 400, width: 160, height: 40 });
			const arrow = screen.getByTestId("outer-arrow");
			expect(arrow).toHaveStyle({ position: "absolute", [edge]: "-6px" });
			expect(arrow.style(along)).toMatch(/^[1-9]/);
			const set = SIDES.filter((each) => arrow.style(each) !== undefined);
			expect(set).toHaveLength(2);
		},
	);

	it("follows a new size on Android", async () => {
		await render(PopoverDemo, { systemInfo: { platform: "Android" } });
		await openOuter();
		const arrow = screen.getByTestId("outer-arrow");
		expect(arrow).toHaveStyle({ left: "93px" });
		await fireEvent.layout(arrow, { left: 93, top: 92, width: 24, height: 24 });
		expect(arrow).toHaveStyle({ left: "87px" });
	});

	it("stays in place when iOS reports its transformed box", async () => {
		await render(PopoverDemo, { systemInfo: { platform: "iOS" } });
		await openOuter();
		const arrow = screen.getByTestId("outer-arrow");
		expect(arrow).toHaveStyle({ left: "93px" });
		await fireEvent.layout(arrow, { left: 90, top: 92, width: 17, height: 17 });
		expect(arrow).toHaveStyle({ left: "93px" });
	});

	it("passes its state to its children", async () => {
		await render(PopoverParts);
		await openOuter();
		expect(screen.getByTestId("arrow-state")).toHaveTextContent("bottom");
	});
});
