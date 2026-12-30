import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import { drawTooltip } from "../../kit/kit-tooltip.js";
import TooltipPlaced from "./fixtures/tooltip-placed.svelte";

/** The open tooltip on a 40 by 16 screen, against a trigger of 6 by 1 at 16, 4 unless `props` say otherwise. */
async function drawPlaced(props: ComponentProps<typeof TooltipPlaced> = {}) {
	const tooltip = await drawScreen(TooltipPlaced, props, { width: 40, height: 16 });
	await tooltip.hover("trigger", 0);
	return {
		...tooltip,
		at: (id = "popup") => tooltip.boxOf(id).slice(0, 2),
		/** The side the popup says it is on. */
		side: () => tooltip.linesOf("place")?.[0],
	};
}

describe("Tooltip.Positioner", () => {
	it("puts the tooltip above the trigger, centered on it, its arrow between them", async () => {
		const { at, side, linesOf } = await drawPlaced();
		expect(at()).toEqual([15, 2]);
		expect(side()).toBe("top");
		expect(at("arrow")).toEqual([19, 3]);
		expect(linesOf("arrow")).toEqual(["v"]);
	});

	it.each([
		{ side: "bottom", at: [15, 6] },
		{ side: "left", at: [7, 4] },
		{ side: "right", at: [23, 4] },
	] as const)("puts it on the $side side", async ({ side, at }) => {
		const placed = await drawPlaced({ positioner: { side } });
		expect(placed.at()).toEqual(at);
		expect(placed.side()).toBe(side);
	});

	it("turns it below at the top of the terminal, and shifts it at its edge", async () => {
		const turned = await drawPlaced({ top: 0 });
		expect(turned.at()).toEqual([15, 2]);
		expect(turned.side()).toBe("bottom");
		expect(turned.linesOf("arrow")).toEqual(["^"]);
		const shifted = await drawPlaced({ left: 36, width: 4 });
		expect(shifted.at()).toEqual([32, 2]);
		expect(shifted.at("arrow")).toEqual([38, 3]);
	});

	it("mirrors `inline-start` and `start` right to left", async () => {
		const beside = await drawPlaced({ direction: "rtl", positioner: { side: "inline-start" } });
		expect(beside.at()).toEqual([23, 4]);
		const above = await drawPlaced({ direction: "rtl", positioner: { align: "start" } });
		expect(above.at()).toEqual([14, 2]);
	});

	it("moves it along with its trigger and the terminal", async () => {
		const { props, act, setup, at, boxOf } = await drawPlaced();
		props.top = 8;
		await act();
		expect(at()).toEqual([15, 6]);
		props.left = 30;
		await act();
		await act(() => setup.resize(34, 12));
		expect(boxOf("popup")[0] + boxOf("popup")[2]).toBe(34);
	});
});

describe("Tooltip.Portal", () => {
	it("keeps the tooltip with `keepMounted`, hidden while it is closed", async () => {
		const { find, hover, leave, wait, isShown, click, told } = await drawTooltip({
			portal: { keepMounted: true },
		});
		const popup = find("tip Bold");
		expect(popup).toBeDefined();
		expect(isShown()).toBe(false);
		await hover("Bold");
		expect(isShown()).toBe(true);
		await leave();
		await wait(80);
		expect(isShown()).toBe(false);
		expect(find("tip Bold")).toBe(popup);
		told();
		await click("before");
		expect(told()).toEqual(["before"]);
	});
});
