// Popover.Positioner on the terminal: the popup is placed against its trigger in cells, on the
// side asked for, flipped where the screen has no room, and placed again when the screen resizes.
import { describe, expect, it } from "vitest";

import { drawPopover } from "../../kit/kit-popover.js";

/** The rows of the frame, from `from` to `to`. */
function rows(frame: string, from: number, to: number): string[] {
	return frame.split("\n").slice(from, to + 1);
}

describe("Popover.Positioner", () => {
	it("places the popup below the trigger, centered on it", async () => {
		const popover = await drawPopover({ triggerLeft: 12 });
		await popover.click(12, 2);
		expect(rows(await popover.frame(), 2, 3)).toEqual([
			"            [Open]",
			"          pop:bottom",
		]);
	});

	it("places it against the trigger where the trigger is on the screen", async () => {
		const popover = await drawPopover({ triggerLeft: 9, triggerTop: 1, inset: 3 });
		await popover.click(12, 4);
		expect(rows(await popover.frame(), 4, 5)).toEqual([
			"            [Open]",
			"          pop:bottom",
		]);
	});

	it("places it on the side asked for", async () => {
		const popover = await drawPopover({ side: "top", triggerLeft: 12 });
		await popover.click(12, 2);
		expect(rows(await popover.frame(), 1, 2)).toEqual([
			"            pop:top",
			"            [Open]",
		]);
	});

	it("flips it where the screen has no room, and says so in its state", async () => {
		const popover = await drawPopover({ triggerLeft: 12, triggerTop: 7 });
		await popover.click(12, 7);
		expect(rows(await popover.frame(), 6, 7)).toEqual([
			"outside     pop:top",
			"            [Open]",
		]);
	});

	it("keeps it on its side in the last row, and at the screen's edge", async () => {
		const popover = await drawPopover({ triggerLeft: 24, triggerTop: 6 });
		await popover.click(24, 6);
		expect(rows(await popover.frame(), 6, 7)).toEqual([
			"outside                 [Open]",
			"                    pop:bottom",
		]);
	});

	it("leaves it where it is once the trigger is gone, also when the screen resizes", async () => {
		const popover = await drawPopover({ removes: true, triggerLeft: 12 });
		await popover.click(12, 2);
		const [, placed] = rows(await popover.frame(), 2, 3);
		const { x, y } = popover.setup.renderer.root.findDescendantById("remove")!;
		await popover.click(x, y);
		expect(rows(await popover.frame(), 2, 3)).toEqual(["", placed]);
		popover.setup.resize(34, 9);
		expect(rows(await popover.frame(), 2, 3)).toEqual(["", placed]);
	});

	it("is drawn nowhere before it is placed", async () => {
		const popover = await drawPopover({ side: "top", triggerLeft: 12 });
		const { renderer, captureCharFrame } = popover.setup;
		/** The row of the popup in each frame that shows it. */
		const drawnAt = new Set<number>();
		renderer.on("frame", () => {
			const row = captureCharFrame()
				.split("\n")
				.findIndex((line) => line.includes("pop:"));
			if (row !== -1) drawnAt.add(row);
		});
		await popover.click(12, 2);
		expect([...drawnAt]).toEqual([1]);
	});

	it("places it again when the trigger moves", async () => {
		const popover = await drawPopover({ triggerLeft: 12 });
		await popover.click(12, 2);
		popover.setup.renderer.root.findDescendantById("demo-trigger")!.top = 4;
		expect(rows(await popover.frame(), 4, 5)).toEqual([
			"            [Open]",
			"          pop:bottom",
		]);
	});

	it("places it again when the screen resizes", async () => {
		const popover = await drawPopover({ side: "right", triggerLeft: 12 });
		await popover.click(12, 2);
		expect(rows(await popover.frame(), 2, 2)).toEqual(["            [Open]pop:right"]);
		popover.setup.resize(24, 8);
		expect(rows(await popover.frame(), 2, 2)).toEqual(["    pop:left[Open]"]);
	});
});
