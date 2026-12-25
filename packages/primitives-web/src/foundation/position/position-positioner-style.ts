import type {
	Measured,
	MeasuredPosition,
	OriginOffset,
} from "@sohedra/primitives-core/foundation/position";

import { PositionerCssVariables } from "./position-attributes.js";
import { getDevicePixelRatio, toPx } from "./position-measure.js";

function formatOrigin(offset: OriginOffset) {
	if (offset.percent !== undefined && offset.px !== undefined) {
		return `calc(${offset.percent}% + ${offset.px}px)`;
	}
	return offset.percent !== undefined ? `${offset.percent}%` : toPx(offset.px ?? 0);
}

/** The `--transform-origin` value of a measured origin. */
function formatTransformOrigin(origin: { x: OriginOffset; y: OriginOffset }): string {
	return `${formatOrigin(origin.x)} ${formatOrigin(origin.y)}`;
}

/**
 * The Positioner element's inline style for a position: placement (a transform, or the far
 * edges when a Viewport asks for them), the CSS variables, invisibility until it is positioned,
 * and no pointer input while `inert`.
 */
export function positionerStyle(
	position: MeasuredPosition,
	element: HTMLElement | null,
	positionMethod: "absolute" | "fixed",
	layoutStyle: string | undefined,
	inert: boolean,
): string {
	const declarations: string[] = [];
	if (!position.isPositioned) {
		// Until the first position of this opening, render at the origin, invisible, and fixed so
		// `autofocus` can't scroll the page.
		declarations.push("position: fixed", "top: 0px", "left: 0px");
	} else {
		if (position.farEdges) {
			// Placed from the edges that keep the popup's anchored side fixed while a Viewport
			// resizes it. The percentage follows the containing block, whatever the pinch zoom.
			const { right, bottom } = position.farEdges;
			declarations.push(
				`position: ${positionMethod}`,
				right === undefined ? `left: ${position.x}px` : `right: calc(100% - ${right}px)`,
				bottom === undefined ? `top: ${position.y}px` : `bottom: calc(100% - ${bottom}px)`,
			);
		} else {
			declarations.push(`position: ${positionMethod}`, "left: 0px", "top: 0px");
			declarations.push(`transform: translate(${position.x}px, ${position.y}px)`);
			if (element && getDevicePixelRatio(element) >= 1.5) {
				declarations.push("will-change: transform");
			}
		}
	}
	// A kept-mounted popup keeps the last measured variables while closed.
	const measured: Measured = position;
	const px = (value: number | undefined, fallback: string) =>
		value === undefined ? fallback : toPx(value);
	// Seeded so `max-height: var(--available-height)` resolves on the first pass.
	declarations.push(
		`${PositionerCssVariables.availableWidth}: ${px(measured.availableWidth, "100vw")}`,
		`${PositionerCssVariables.availableHeight}: ${px(measured.availableHeight, "100vh")}`,
	);
	if (measured.anchorWidth !== undefined) {
		declarations.push(`${PositionerCssVariables.anchorWidth}: ${toPx(measured.anchorWidth)}`);
	}
	if (measured.anchorHeight !== undefined) {
		declarations.push(`${PositionerCssVariables.anchorHeight}: ${toPx(measured.anchorHeight)}`);
	}
	const origin = measured.transformOrigin;
	if (origin) {
		declarations.push(
			`${PositionerCssVariables.transformOrigin}: ${formatTransformOrigin(origin)}`,
		);
	}
	if (!position.isPositioned) {
		declarations.push("opacity: 0");
	}
	if (layoutStyle) {
		declarations.push(layoutStyle);
	}
	if (inert) {
		declarations.push("pointer-events: none");
	}
	return declarations.join("; ");
}

/** An Arrow's inline style: placed at the computed arrow offsets. */
export function arrowStyle(arrow: MeasuredPosition["arrow"]): string {
	const declarations = ["position: absolute"];
	if (arrow?.y != null) {
		declarations.push(`top: ${arrow.y}px`);
	}
	if (arrow?.x != null) {
		declarations.push(`left: ${arrow.x}px`);
	}
	return declarations.join("; ");
}

/**
 * The style of the layer a modal popup puts over the page: fixed, over the whole viewport, with
 * `cutout` (the trigger) cut out, so the trigger stays pressable.
 */
export function internalBackdropStyle(cutout: Element | null): string {
	const base = "position: fixed; inset: 0px; user-select: none; -webkit-user-select: none";
	if (!cutout) {
		return base;
	}
	const rect = cutout.getBoundingClientRect();
	return `${base}; clip-path: polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${rect.left}px ${rect.top}px,${rect.left}px ${rect.bottom}px,${rect.right}px ${rect.bottom}px,${rect.right}px ${rect.top}px,${rect.left}px ${rect.top}px)`;
}

/**
 * The Positioner's style while its popup places it itself (a select's item aligned with its
 * trigger): fixed, keeping the measured CSS variables, and no pointer input while `inert`.
 */
export function selfPlacedPositionerStyle(position: MeasuredPosition, inert: boolean): string {
	const declarations = ["position: fixed"];
	const variables: [string, number | undefined][] = [
		[PositionerCssVariables.availableWidth, position.availableWidth],
		[PositionerCssVariables.availableHeight, position.availableHeight],
		[PositionerCssVariables.anchorWidth, position.anchorWidth],
		[PositionerCssVariables.anchorHeight, position.anchorHeight],
	];
	for (const [name, value] of variables) {
		if (value !== undefined) {
			declarations.push(`${name}: ${value}px`);
		}
	}
	if (position.transformOrigin) {
		declarations.push(
			`${PositionerCssVariables.transformOrigin}: ${formatTransformOrigin(position.transformOrigin)}`,
		);
	}
	if (inert) {
		declarations.push("pointer-events: none");
	}
	return declarations.join("; ");
}
