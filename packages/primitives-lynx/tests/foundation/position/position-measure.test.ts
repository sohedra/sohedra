import { place, POSITIONER_DEFAULTS } from "@sohedra/primitives-core/foundation/position";
// Lynx's measure under core's placement: the anchor and the popup measured against the screen, the
// page as the clipping area, and an anchor scrolled out of the page reported hidden.
import type { LynxElement } from "@sohedra/svelte-lynx";
import { afterEach, describe, expect, it, vi } from "vitest";

import { layout, page } from "../../../src/foundation/kernel/index.js";
import { positionMeasure } from "../../../src/foundation/position/position-measure.js";

type Box = { left: number; top: number; width: number; height: number };

/** A node whose `boundingClientRect` answers `box`. */
function nodeAt(box: Box): LynxElement {
	return { invoke: async () => box } as unknown as LynxElement;
}

async function placeAgainst(anchor: Box, arrow: LynxElement | null = null) {
	return place(
		{
			...POSITIONER_DEFAULTS,
			side: "bottom",
			rtl: false,
			anchor: nodeAt(anchor),
			floating: nodeAt({ left: 0, top: 0, width: 200, height: 120 }),
			strategy: "absolute",
		},
		positionMeasure(arrow),
	);
}

describe("positionMeasure", () => {
	afterEach(() => {
		page.width = 0;
		page.height = 0;
	});

	it("places against the anchor's box on the screen, inside the page", async () => {
		page.width = 390;
		page.height = 844;
		const { position } = await placeAgainst({ left: 24, top: 60, width: 160, height: 40 });
		expect([position.x, position.y, position.anchorHidden]).toEqual([5, 100, false]);
	});

	it("asks for the place on the screen as Android takes it", async () => {
		const invoke = vi.fn(async () => ({ left: 0, top: 0, width: 1, height: 1 }));
		// Boundary: a measure calls only `invoke`.
		const node = { invoke } as unknown as LynxElement;
		await positionMeasure(null).getElementRects({
			reference: node,
			floating: node,
			strategy: "absolute",
		});
		const params = { relativeTo: "screen", androidEnableTransformProps: true };
		expect(invoke.mock.calls).toEqual([
			["boundingClientRect", params],
			["boundingClientRect", params],
		]);
	});

	it("reports the anchor hidden once it is scrolled out of the page", async () => {
		page.width = 390;
		page.height = 844;
		const { position } = await placeAgainst({ left: 24, top: -100, width: 160, height: 40 });
		expect(position.anchorHidden).toBe(true);
	});

	it("places the arrow by a box Lynx reports while the popup is measured", async () => {
		page.width = 390;
		page.height = 844;
		const arrow = nodeAt({ left: 0, top: 0, width: 12, height: 12 });
		const placing = placeAgainst({ left: 100, top: 60, width: 160, height: 40 }, arrow);
		layout.set(arrow, { x: 0, y: 0, width: 12, height: 12 });
		const { position } = await placing;
		layout.delete(arrow);
		expect(position.arrow?.x).toBe(94);
	});
});
