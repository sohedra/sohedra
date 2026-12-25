// Core's steps on the web's measure: `hide`, compared with the positioning library's own, and
// `shift`, whose boundary is the visual viewport by default. Each is the step of that name in the
// list core builds for the measure.
import {
	hide as nativeHide,
	type MiddlewareState,
	type Rect,
	type SideObject,
} from "@floating-ui/dom";
import {
	positionerMiddleware,
	type PositionerMiddlewareOptions,
} from "@sohedra/primitives-core/foundation/position";
import { describe, expect, it, vi } from "vitest";

import { positionMeasure } from "#lib/foundation/position/position-measure.js";
import type { MeasureOptions } from "#lib/foundation/position/position-types.js";

type PositionerOptions = PositionerMiddlewareOptions & MeasureOptions;

const DEFAULTS: PositionerOptions = {
	side: "bottom",
	align: "center",
	rtl: false,
	sideOffset: 0,
	alignOffset: 0,
	sticky: false,
	arrowPadding: 5,
	collisionPadding: 5,
	collisionBoundary: "clipping-ancestors",
	collisionAvoidance: {},
	adaptiveOrigin: false,
	arrowElement: null,
};

const floatingRect: Rect = { x: 0, y: 0, width: 5, height: 5 };

/** The middleware named `name` for `options`. */
function middleware(name: string, options: Partial<PositionerOptions> = {}) {
	const all = { ...DEFAULTS, ...options };
	return positionerMiddleware(all, positionMeasure(all), {}).find((item) => item.name === name);
}

/** A middleware state whose reference has `reference` and overflows by `overflow`. */
function createState(reference: Rect, overflow: SideObject): MiddlewareState {
	return {
		x: 0,
		y: 0,
		initialPlacement: "bottom",
		placement: "bottom",
		strategy: "absolute",
		middlewareData: {},
		elements: {
			reference: document.createElement("button"),
			floating: document.createElement("div"),
		},
		rects: { reference, floating: floatingRect },
		platform: {
			detectOverflow: vi.fn(async () => overflow),
			getElementRects: vi.fn(async () => ({ reference, floating: floatingRect })),
			getClippingRect: vi.fn(async () => reference),
			getDimensions: vi.fn(async () => ({ width: 5, height: 5 })),
		},
	} as unknown as MiddlewareState;
}

describe("positionMeasure", () => {
	describe("hide", () => {
		const hide = middleware("hide")!;

		it.each([
			{ name: "nowhere", overflow: { top: 19, right: 9, bottom: 19, left: 9 }, expected: false },
			{ name: "at the top", overflow: { top: 20, right: 9, bottom: 19, left: 9 }, expected: true },
			{
				name: "on the right",
				overflow: { top: 19, right: 10, bottom: 19, left: 9 },
				expected: true,
			},
			{
				name: "at the bottom",
				overflow: { top: 19, right: 9, bottom: 20, left: 9 },
				expected: true,
			},
			{
				name: "on the left",
				overflow: { top: 19, right: 9, bottom: 19, left: 10 },
				expected: true,
			},
		] satisfies Array<{ name: string; overflow: SideObject; expected: boolean }>)(
			"agrees with the library's hide() when the reference overflows $name",
			async ({ overflow, expected }) => {
				const state = createState({ x: 1, y: 2, width: 10, height: 20 }, overflow);

				const nativeResult = await nativeHide().fn(state);
				const result = await hide.fn(state);

				expect(result.data?.referenceHidden).toBe(nativeResult.data?.referenceHidden);
				expect(result.data?.referenceHidden).toBe(expected);
				expect(state.platform.detectOverflow).toHaveBeenCalledTimes(2);
				expect(state.platform.detectOverflow).toHaveBeenNthCalledWith(1, state, {
					elementContext: "reference",
				});
				expect(state.platform.detectOverflow).toHaveBeenNthCalledWith(2, state, {
					elementContext: "reference",
				});
			},
		);

		it("treats an all-zero reference rect as hidden", async () => {
			const state = createState(
				{ x: 0, y: 0, width: 0, height: 0 },
				{ top: -1, right: -1, bottom: -1, left: -1 },
			);

			const nativeResult = await nativeHide().fn(state);
			const result = await hide.fn(state);

			expect(nativeResult.data?.referenceHidden).toBe(false);
			expect(result.data?.referenceHidden).toBe(true);
		});
	});

	describe("shift", () => {
		it("uses the visual viewport for shift by default", () => {
			const shift = middleware("shift", { collisionAvoidance: { fallbackAxisSide: "none" } }) as
				| { options?: { rootBoundary?: unknown } }
				| undefined;

			expect(shift).not.toBe(undefined);
			expect(shift?.options?.rootBoundary).toBe(undefined);
		});
	});

	describe("devicePixelRatio", () => {
		it("reads the ratio of the popup's window", () => {
			const measure = positionMeasure(DEFAULTS);
			expect(measure.devicePixelRatio?.(document.createElement("div"))).toBe(
				window.devicePixelRatio || 1,
			);
		});
	});

	describe("arrow", () => {
		it("measures nothing without an Arrow", async () => {
			const state = createState({ x: 1, y: 2, width: 10, height: 20 }, floatingRect as never);
			const place = vi.fn();
			await positionMeasure(DEFAULTS).arrow.measure(state, place);
			expect(state.platform.getDimensions).not.toHaveBeenCalled();
			expect(place).toHaveBeenCalledWith(
				expect.objectContaining({ present: false, size: { width: 0, height: 0 } }),
			);
		});
	});

	describe("the adaptive origin", () => {
		it("adds its far-edge step only when a Viewport asks for it", () => {
			expect(positionMeasure(DEFAULTS).last).toBe(null);
			expect(positionMeasure({ ...DEFAULTS, adaptiveOrigin: true }).last?.name).toBe(
				"adaptiveOrigin",
			);
		});

		it("measures from the near edges while the popup has no transition", async () => {
			const step = positionMeasure({ ...DEFAULTS, adaptiveOrigin: true }).last!;
			const floating = document.createElement("div");
			document.body.append(floating);
			try {
				const state = createState(
					{ x: 1, y: 2, width: 10, height: 20 },
					{
						top: 0,
						right: 0,
						bottom: 0,
						left: 0,
					},
				);
				const result = await step.fn({
					...state,
					x: 7,
					y: 9,
					elements: { ...state.elements, floating },
				});
				expect(result).toEqual({ x: 7, y: 9, data: {} });
			} finally {
				floating.remove();
			}
		});

		it("keeps the far edge, on a device pixel, while the popup has a transition", async () => {
			const step = positionMeasure({ ...DEFAULTS, adaptiveOrigin: true }).last!;
			const floating = document.createElement("div");
			floating.style.transition = "opacity 1s";
			document.body.append(floating);
			vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);
			try {
				const state = createState({ x: 1, y: 2, width: 10, height: 20 }, floatingRect as never);
				const result = await step.fn({
					...state,
					x: 7.3,
					y: 9.1,
					placement: "left",
					elements: { ...state.elements, floating },
				});
				expect(result).toEqual({ x: 7.5, y: 9, data: { right: 12.5 } });
			} finally {
				floating.remove();
			}
		});
	});
});
