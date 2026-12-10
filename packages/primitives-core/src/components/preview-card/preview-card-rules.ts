// PreviewCard's own decisions, as pure functions: facts in, outcome out. Also the line-box
// geometry a wrapped trigger (a link across lines) is anchored with: measuring the line boxes is
// the platform's, these functions only do the geometry.

import type { Rect, InstantType } from "../../foundation/kernel/index.js";
import { REASONS } from "../../foundation/kernel/kernel-reasons.js";
import type { PreviewCardInstantType } from "./preview-card-types.js";

/** How long the pointer rests on a trigger before the card opens. */
export const PREVIEW_CARD_OPEN_DELAY = 600;
/** How long after the pointer left the card closes. */
export const PREVIEW_CARD_CLOSE_DELAY = 300;

/** A box in viewport coordinates. */
export interface LineBox {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

/** Where the pointer was on a wrapped trigger: its point and the line under it. */
export interface InlineRectCoords<Handle = unknown> {
	readonly x: number;
	readonly y: number;
	/** The line under the pointer when it was captured. */
	readonly lineIndex?: number | undefined;
	/** The trigger whose line boxes these coordinates belong to. */
	readonly element: Handle;
}

/** Why the card skips its transitions: the stored type when it is one a card shows. */
export function previewCardInstantType(stored: InstantType): PreviewCardInstantType {
	return stored === "focus" || stored === "dismiss" ? stored : undefined;
}

/**
 * Whether the Root's interactions reach the triggers and the popup: while open or mounted, and
 * always with a handle (detached triggers then get stable props).
 */
export function previewCardInteractionsActive(
	open: boolean,
	mounted: boolean,
	hasHandle: boolean,
): boolean {
	return open || mounted || hasHandle;
}

/**
 * Whether an accepted opening anchors to the point it carries: a hover opening from a trigger,
 * unless the card already holds a point of that trigger.
 */
export function anchorsHoverPoint(
	reason: string | null,
	point: InlineRectCoords | undefined,
	trigger: unknown,
	heldElement: unknown,
): boolean {
	return (
		reason === REASONS.triggerHover && point != null && trigger != null && heldElement !== trigger
	);
}

function height(box: LineBox) {
	return box.bottom - box.top;
}

/** Merges a trigger's client rects into its line boxes, top to bottom. */
export function getLineBoxes(rects: readonly LineBox[]): { lines: LineBox[]; fallback: LineBox } {
	const lines: { left: number; top: number; right: number; bottom: number }[] = [];
	let previous: LineBox | undefined;
	let left = Number.POSITIVE_INFINITY;
	let top = Number.POSITIVE_INFINITY;
	let right = Number.NEGATIVE_INFINITY;
	let bottom = Number.NEGATIVE_INFINITY;
	const sorted = rects.slice().sort((a, b) => a.top - b.top);
	for (const rect of sorted) {
		left = Math.min(left, rect.left);
		top = Math.min(top, rect.top);
		right = Math.max(right, rect.right);
		bottom = Math.max(bottom, rect.bottom);
		if (!previous || rect.top - previous.top > height(previous) / 2) {
			lines.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
		} else {
			const line = lines[lines.length - 1];
			line.left = Math.min(line.left, rect.left);
			line.right = Math.max(line.right, rect.right);
			line.bottom = Math.max(line.bottom, rect.bottom);
		}
		previous = rect;
	}
	return { lines, fallback: { left, top, right, bottom } };
}

/** The line under the point, with a 2px tolerance, or -1. */
export function findLineIndex(lines: readonly LineBox[], x: number, y: number): number {
	for (let i = 0; i < lines.length; i += 1) {
		const line = lines[i];
		if (x > line.left - 2 && x < line.right + 2 && y > line.top - 2 && y < line.bottom + 2) {
			return i;
		}
	}
	return -1;
}

/**
 * The coordinates to keep for a pointer at (`x`, `y`) on a trigger with these client rects, or
 * `undefined` when the trigger fits on one line.
 */
export function getInlineRectCoords<Handle>(
	element: Handle,
	rects: readonly LineBox[],
	x: number,
	y: number,
): InlineRectCoords<Handle> | undefined {
	const { lines } = getLineBoxes(rects);
	if (lines.length < 2) {
		return undefined;
	}
	const lineIndex = findLineIndex(lines, x, y);
	return { x, y, lineIndex: lineIndex === -1 ? undefined : lineIndex, element };
}

function toRect(box: LineBox): Rect {
	return { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
}

/**
 * The box a wrapped trigger is positioned against on `side`: the captured line, the line under
 * the point, the whole box for two lines that don't overlap, or the first/last line (top/bottom)
 * or the outermost lines (left/right). `null` when the trigger fits on one line.
 */
export function getInlineReferenceRect(
	rects: readonly LineBox[],
	side: "top" | "right" | "bottom" | "left",
	coords: Pick<InlineRectCoords, "x" | "y" | "lineIndex"> | undefined,
): Rect | null {
	const { lines, fallback } = getLineBoxes(rects);
	if (lines.length < 2) {
		return null;
	}
	const x = coords?.x;
	const y = coords?.y;
	if (coords?.lineIndex != null && lines[coords.lineIndex]) {
		return toRect(lines[coords.lineIndex]);
	}
	if (x != null && y != null) {
		const lineIndex = findLineIndex(lines, x, y);
		if (lineIndex !== -1) {
			return toRect(lines[lineIndex]);
		}
	}
	if (lines.length === 2 && lines[0].left > lines[1].right && x != null && y != null) {
		return toRect(fallback);
	}
	if (side === "top" || side === "bottom") {
		const first = lines[0];
		const last = lines[lines.length - 1];
		const target = side === "top" ? first : last;
		return toRect({ left: target.left, top: first.top, right: target.right, bottom: last.bottom });
	}
	const isLeft = side === "left";
	let left = lines[0].left;
	let right = lines[0].right;
	let edge = isLeft ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
	let targetFirst = lines[0];
	let targetLast = lines[0];
	for (const rect of lines) {
		left = Math.min(left, rect.left);
		right = Math.max(right, rect.right);
		const nextEdge = isLeft ? rect.left : rect.right;
		if ((isLeft && nextEdge < edge) || (!isLeft && nextEdge > edge)) {
			edge = nextEdge;
			targetFirst = rect;
			targetLast = rect;
		} else if (nextEdge === edge) {
			targetLast = rect;
		}
	}
	return toRect({ left, top: targetFirst.top, right, bottom: targetLast.bottom });
}
