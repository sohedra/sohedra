// The middleware that positions a PreviewCard against one line box of a wrapped trigger: the
// edge-aligned box for left and right placements, no box without client rects, and no reset when
// the box is the reference already.
import { describe, expect, it } from "vitest";

import { createInlineMiddleware } from "#lib/components/preview-card/preview-card-inline-rect.js";

type RectLike = {
	left: number;
	top: number;
	right: number;
	bottom: number;
	width: number;
	height: number;
};

function createTrigger(rects: RectLike[] | (() => RectLike[])) {
	const trigger = document.createElement("span");
	Object.defineProperty(trigger, "getClientRects", {
		value: () => (typeof rects === "function" ? rects() : rects),
	});
	return trigger;
}

/** The card's view the middleware reads the hovered point from. */
function inlineStore(current: unknown) {
	return { inlinePoint: current } as never;
}

function createMiddlewareState(
	reference: Element | { getClientRects(): ArrayLike<RectLike>; contextElement?: Element },
	placement: string,
	referenceRect: { x: number; y: number; width: number; height: number },
) {
	const floatingRect = { x: 0, y: 0, width: 20, height: 10 };

	return {
		placement,
		strategy: "absolute",
		elements: { reference, floating: document.createElement("div") },
		rects: {
			reference: referenceRect,
			floating: floatingRect,
		},
		platform: {
			getElementRects: async ({
				reference: positioningReference,
			}: {
				reference: {
					contextElement?: Element;
					getBoundingClientRect(): RectLike & { x: number; y: number };
				};
			}) => {
				const rect = positioningReference.getBoundingClientRect();
				return {
					reference: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
					floating: floatingRect,
				};
			},
		},
	};
}

describe("PreviewCard's inline rect middleware", () => {
	it("uses the edge-aligned rect for right placements", async () => {
		const rects: RectLike[] = [
			{ left: 0, top: 0, right: 40, bottom: 10, width: 40, height: 10 },
			{ left: 0, top: 20, right: 60, bottom: 30, width: 60, height: 10 },
			{ left: 20, top: 40, right: 60, bottom: 50, width: 40, height: 10 },
		];
		const trigger = createTrigger(rects);
		const middleware = createInlineMiddleware(inlineStore(undefined));

		expect(
			await middleware.fn?.(
				createMiddlewareState(trigger, "right", { x: 0, y: 0, width: 60, height: 50 }) as never,
			),
		).toEqual({
			reset: {
				rects: {
					reference: {
						x: rects[0]!.left,
						y: rects[1]!.top,
						width: rects[1]!.right - rects[0]!.left,
						height: rects[2]!.bottom - rects[1]!.top,
					},
					floating: { x: 0, y: 0, width: 20, height: 10 },
				},
			},
		});
	});

	it("uses the edge-aligned rect for left placements", async () => {
		const rects: RectLike[] = [
			{ left: 20, top: 0, right: 60, bottom: 10, width: 40, height: 10 },
			{ left: 0, top: 20, right: 60, bottom: 30, width: 60, height: 10 },
			{ left: 0, top: 40, right: 40, bottom: 50, width: 40, height: 10 },
		];
		const trigger = createTrigger(rects);
		const middleware = createInlineMiddleware(inlineStore(undefined));

		expect(
			await middleware.fn?.(
				createMiddlewareState(trigger, "left", { x: 0, y: 0, width: 60, height: 50 }) as never,
			),
		).toEqual({
			reset: {
				rects: {
					reference: {
						x: rects[1]!.left,
						y: rects[1]!.top,
						width: rects[1]!.right - rects[1]!.left,
						height: rects[2]!.bottom - rects[1]!.top,
					},
					floating: { x: 0, y: 0, width: 20, height: 10 },
				},
			},
		});
	});

	it("does not run when the reference has no client rects", async () => {
		const state = createMiddlewareState(document.createElement("span"), "bottom", {
			x: 0,
			y: 0,
			width: 10,
			height: 10,
		});

		expect(
			await createInlineMiddleware(inlineStore(undefined)).fn?.({
				...state,
				elements: {
					...state.elements,
					reference: {},
				},
			} as never),
		).toEqual({});
	});

	it("does not reset when the inline rect matches the current reference rect", async () => {
		const rects: RectLike[] = [
			{ left: 0, top: 0, right: 80, bottom: 10, width: 80, height: 10 },
			{ left: 0, top: 20, right: 80, bottom: 30, width: 80, height: 10 },
		];
		const trigger = createTrigger(rects);

		expect(
			await createInlineMiddleware(
				inlineStore({ x: 2, y: 23, lineIndex: 1, element: trigger }),
			).fn?.(
				createMiddlewareState(trigger, "bottom", {
					x: rects[1]!.left,
					y: rects[1]!.top,
					width: rects[1]!.width,
					height: rects[1]!.height,
				}) as never,
			),
		).toEqual({});
	});
});
