// Placing a card against one line of a wrapped link, on the web: the trigger measures where the
// pointer is over its line boxes, and the Positioner runs a step that positions against the line
// core picks. The geometry is core's (`preview-card-rules.ts`).

import type { Middleware, VirtualElement } from "@floating-ui/dom";
import {
	getInlineRectCoords,
	getInlineReferenceRect,
	type InlineRectCoords,
} from "@sohedra/primitives-core/preview-card";

import { isElement } from "../../foundation/kernel/index.js";

/** What the inline step reads of the card: the hovered point it anchors to. */
interface InlineRectView {
	readonly inlinePoint: InlineRectCoords<Element> | undefined;
}

/** Where on `element` the pointer at (`x`, `y`) is, with the line under it (a wrapped trigger). */
export function measureInlinePoint(
	element: Element,
	x: number,
	y: number,
): InlineRectCoords<Element> | undefined {
	return getInlineRectCoords(element, Array.from(element.getClientRects()), x, y);
}

function getContextElement(reference: Element | VirtualElement): Element | undefined {
	if ("contextElement" in reference && reference.contextElement) {
		return reference.contextElement;
	}
	return isElement(reference) ? reference : undefined;
}

/**
 * A positioning step that places the card against one line box of a wrapped trigger: the
 * hovered line, else the line nearest the side it opens on. `card` is the step's view of the
 * card: a part passes its store.
 */
export function createInlineMiddleware(card: InlineRectView): Middleware {
	return {
		name: "inline",
		async fn(state) {
			const reference = state.elements.reference;
			if (typeof (reference as Partial<Element>).getClientRects !== "function") {
				return {};
			}
			const contextElement = getContextElement(reference);
			const coords = card.inlinePoint;
			const current =
				coords?.element === reference || coords?.element === contextElement ? coords : undefined;
			const side = state.placement.split("-")[0] as "top" | "right" | "bottom" | "left";
			const rect = getInlineReferenceRect(
				Array.from((reference as Element).getClientRects()),
				side,
				current,
			);
			if (!rect || typeof state.platform.getElementRects !== "function") {
				return {};
			}
			const clientRect = {
				...rect,
				top: rect.y,
				left: rect.x,
				right: rect.x + rect.width,
				bottom: rect.y + rect.height,
			};
			const resetRects = await state.platform.getElementRects({
				reference: { contextElement, getBoundingClientRect: () => clientRect },
				floating: state.elements.floating,
				strategy: state.strategy,
			});
			const before = state.rects.reference;
			const after = resetRects.reference;
			if (
				before.x === after.x &&
				before.y === after.y &&
				before.width === after.width &&
				before.height === after.height
			) {
				return {};
			}
			return { reset: { rects: resetRects } };
		},
	};
}
