import type { Renderable } from "@opentui/core";
import {
	keepsPlacement,
	place,
	type PositionerStore,
	samePosition,
} from "@sohedra/primitives-core/foundation/position";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes, Props } from "../kernel/index.js";
import { positionMeasure } from "./position-measure.js";
import type { Positioner, PositionerOptions, PositionerPopupView } from "./position-types.js";
import { watchPosition } from "./position-watch.js";

/**
 * Places a popup against its anchor, for as long as it is mounted: measures the boxes and gives core's
 * answer to `positioner`. Call it while the Positioner part starts.
 */
export function usePositioner(
	positioner: PositionerStore<OpenTUITypes>,
	options: () => PositionerOptions,
	fixed: { readonly popup: PositionerPopupView },
): Positioner {
	const { popup } = fixed;
	const renderer = useRenderer();
	let element: OpenTUIElement | null = $state.raw(null);
	/** Where the box around the popup is: a place on the screen counts from it. */
	let origin = $state.raw({ x: 0, y: 0 });

	/** Where the popup flipped to, which it keeps while it is open. */
	let kept: string | null = null;

	/** Whether the popup was laid out since it is shown: a box that was hidden says it is 1 by 1. */
	let isLaidOut = false;
	/** Places the popup that is mounted now. */
	let placeNow: (() => void) | null = null;
	// The popup's first layout each time it is shown: its size places it then.
	$effect(() => {
		if (!popup.mounted || !element) return;
		const { root } = renderer;
		const onLayout = () => {
			root.off("layout-changed", onLayout);
			isLaidOut = true;
			placeNow?.();
		};
		root.on("layout-changed", onLayout);
		return () => {
			root.off("layout-changed", onLayout);
			isLaidOut = false;
		};
	});

	// The popup is placed against its anchor while mounted, again on each resize the watch reports
	// and whenever a placement prop or the arrow changes.
	$effect(() => {
		const target = options().anchor ?? popup.anchorElement;
		const arrow = positioner.arrowElement;
		if (!popup.mounted) {
			kept = null;
		}
		if (!popup.mounted || !element || !target) return;
		const request = {
			...options().placement,
			anchor: target,
			floating: element,
			strategy: "absolute" as const,
		};
		let live = true;
		// Boundary: the popup and its anchor are boxes, or what a `render` snippet put in their place.
		const box = element.renderable as Renderable;
		const anchorBox = "renderable" in target ? (target.renderable as Renderable | null) : null;
		const update = () => {
			// Not laid out yet: its first size places it, before it is drawn anywhere.
			if (!isLaidOut || box.width === 0 || box.height === 0) return;
			const placed = place({ ...request, kept }, positionMeasure(renderer, arrow, request.rtl));
			void placed.then(({ position, requested, rendered }) => {
				if (!live) return;
				// An anchor that is gone has no place: the popup stays where it was, if it was placed.
				if (anchorBox?.isDestroyed && positioner.position.isPositioned) return;
				if (keepsPlacement(request.lazyFlip ?? false, requested, rendered)) {
					kept = rendered;
				}
				const around = box.parent as Renderable | null;
				origin = { x: around?.screenX ?? 0, y: around?.screenY ?? 0 };
				if (!samePosition(positioner.position, position)) {
					positioner.setPosition(position);
				}
			});
		};
		placeNow = update;
		const stop = watchPosition(
			renderer,
			target,
			element,
			arrow,
			update,
			!options().disableAnchorTracking,
		);
		return () => {
			live = false;
			placeNow = null;
			stop();
		};
	});

	function attach(node: OpenTUIElement) {
		element = node;
		popup.setPositionerElement(node);
		return () => {
			element = null;
			popup.setPositionerElement(null);
		};
	}

	return {
		attach,
		get after(): Props {
			const { x, y, isPositioned } = positioner.position;
			return {
				position: "absolute",
				// Unplaced, the popup is laid out but not drawn, and beside the screen: one that isn't drawn
				// still has the mouse.
				left: isPositioned ? x - origin.x : renderer.width,
				top: y - origin.y,
				opacity: isPositioned ? 1 : 0,
			};
		},
	};
}
