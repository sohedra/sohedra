// place: one placement from the request to the position the parts read. It runs core's steps with
// the positioning library's `computePosition` on a fake measure over plain rectangles.
import { describe, expect, it } from "vitest";

import {
	measuredArrow,
	place,
	POSITIONER_DEFAULTS,
	type PlaceRequest,
	type PositionMeasure,
} from "../../../src/foundation/position/index.js";
import type { Rect, Size } from "../../../src/foundation/position/position-types.js";

const PAGE: Rect = { x: 0, y: 0, width: 500, height: 500 };
const POPUP: Size = { width: 80, height: 50 };

const REQUEST: PlaceRequest = {
	...POSITIONER_DEFAULTS,
	side: "bottom",
	rtl: false,
	anchor: "anchor",
	floating: "popup",
	strategy: "absolute",
};

/** A measure over rectangles: the page clips everything; the anchor sits at `anchor`. */
function measureWith(anchor: Rect, extra: Partial<PositionMeasure> = {}): PositionMeasure {
	return {
		getElementRects: () => ({ reference: anchor, floating: { x: 0, y: 0, ...POPUP } }),
		getClippingRect: () => PAGE,
		getDimensions: () => POPUP,
		arrow: measuredArrow(null),
		anchorOverflow: async (state, next) =>
			next(await state.platform.detectOverflow(state, { elementContext: "reference" })),
		...extra,
	};
}

const ANCHOR: Rect = { x: 100, y: 100, width: 40, height: 20 };

describe("place", () => {
	it("places the popup below its anchor, centred, with the side offset", async () => {
		const { position, requested, rendered } = await place(
			{ ...REQUEST, sideOffset: 8 },
			measureWith(ANCHOR),
		);
		expect([requested, rendered]).toEqual(["bottom", "bottom"]);
		expect(position).toMatchObject({
			isPositioned: true,
			x: 80,
			y: 128,
			strategy: "absolute",
			side: "bottom",
			physicalSide: "bottom",
			align: "center",
			anchorHidden: false,
			anchorWidth: 40,
			anchorHeight: 20,
		});
	});

	it("points the arrow at the anchor from the rounded place of the popup", async () => {
		const reference = { x: 100, y: 100, width: 6, height: 1 };
		const { position } = await place(
			{ ...REQUEST, side: "right", arrowPadding: 0, collisionPadding: 0 },
			measureWith(reference, {
				getElementRects: () => ({ reference, floating: { x: 0, y: 0, width: 8, height: 2 } }),
				getDimensions: () => ({ width: 8, height: 2 }),
				arrow: measuredArrow({ width: 1, height: 1 }),
			}),
		);
		// Centered, the popup lies at 99.5: rounded to 100, its first row is the anchor's.
		expect(position.y).toBe(100);
		expect(position.arrow?.y).toBe(0);
	});

	it("asks for the physical side a logical one names, and reports the logical side back", async () => {
		const { position, requested } = await place(
			{ ...REQUEST, side: "inline-end", rtl: true },
			measureWith(ANCHOR),
		);
		expect(requested).toBe("left");
		expect([position.side, position.physicalSide]).toEqual(["inline-end", "left"]);
	});

	it("keeps a placement lazy flipping kept", async () => {
		const { requested } = await place(
			{ ...REQUEST, kept: "top-start", lazyFlip: "placement" },
			measureWith(ANCHOR),
		);
		expect(requested).toBe("top-start");
	});

	it("reports the side it flipped to, and its alignment", async () => {
		const { position, rendered } = await place(
			{ ...REQUEST, align: "start" },
			measureWith({ x: 100, y: 470, width: 40, height: 20 }),
		);
		expect(rendered).toBe("top-start");
		expect([position.physicalSide, position.align]).toEqual(["top", "start"]);
	});

	it("snaps the position to the device's pixels", async () => {
		const { position } = await place(
			{ ...REQUEST, sideOffset: 0.3 },
			measureWith({ x: 100.2, y: 100, width: 40, height: 20 }, { devicePixelRatio: () => 2 }),
		);
		expect([position.x, position.y]).toEqual([80, 120.5]);
	});

	it("says the anchor is hidden once it is clipped away", async () => {
		const { position } = await place(
			{ ...REQUEST, sticky: true },
			measureWith({ x: 100, y: -100, width: 40, height: 20 }),
		);
		expect(position.anchorHidden).toBe(true);
	});

	it("places and reports the arrow from its measured size", async () => {
		const { position } = await place(
			REQUEST,
			measureWith(ANCHOR, { arrow: measuredArrow({ width: 10, height: 10 }) }),
		);
		expect(position.arrow).toEqual({ x: 35, y: undefined, centerOffset: 0 });
	});

	it("passes on the far edges a platform's last step keeps", async () => {
		const { position } = await place(
			REQUEST,
			measureWith(ANCHOR, {
				last: { name: "adaptiveOrigin", fn: () => ({ data: { right: 110 } }) },
			}),
		);
		expect(position.farEdges).toEqual({ right: 110 });
	});
});
