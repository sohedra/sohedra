import {
	place,
	type PlaceRequest,
	type PositionerStore,
	samePosition,
} from "@sohedra/primitives-core/foundation/position";
import type { LynxElement } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";

import { keepLayout, type LynxTypes, type Props } from "../kernel/index.js";
import { positionMeasure } from "./position-measure.js";
import type { Positioner, PositionerOptions, PositionerPopupView } from "./position-types.js";
import { positionFacts } from "./position-watch.js";

/**
 * Places a popup against its anchor, for as long as it is mounted: reads the layout Lynx reports and
 * gives core's answer to `positioner`. Call it while the Positioner part starts.
 */
export function usePositioner(
	positioner: PositionerStore<LynxTypes>,
	options: () => PositionerOptions,
	fixed: { readonly popup: PositionerPopupView },
): Positioner {
	const { popup } = fixed;
	let element: LynxElement | null = $state.raw(null);
	const target = $derived(options().anchor ?? popup.anchorElement);

	// What Lynx reported that the position depends on, compared by value: the popup reported again
	// at a new place but the same size gives the same facts.
	const facts = $derived(
		target && element
			? positionFacts(
					options().disableAnchorTracking ? null : target,
					element,
					positioner.arrowElement,
				)
			: null,
	);

	const placement = $derived(options().placement);

	/** The newest placement request; a placement in flight takes it when it runs again. */
	let latest: PlaceRequest | null = null;

	// The popup's position, kept in step with those facts, the anchor and the placement props.
	$effect(() => {
		if (!popup.mounted || !element || !target || facts === null) return;
		latest = { ...placement, anchor: target, floating: element, strategy: "absolute" };
		const arrow = positioner.arrowElement;
		// What a placement reads as it starts (the boxes Lynx reported, the page) is not kept in step.
		untrack(() => void placeSoon(arrow));
	});

	// One placement at a time: Lynx answers each measurement in turn, so a placement per scroll event
	// would queue them faster than they come back. A change while one runs places once more after it.
	let placing = false;
	let again = false;
	async function placeSoon(arrow: LynxElement | null): Promise<void> {
		if (placing) {
			again = true;
			return;
		}
		placing = true;
		try {
			do {
				again = false;
				const request = latest;
				if (!popup.mounted || !request) return;
				const placed = await place(request, positionMeasure(arrow)).catch(() => null);
				// The layer starts at the screen's origin, so the popup takes screen coordinates.
				if (placed && popup.mounted && !samePosition(positioner.position, placed.position)) {
					positioner.setPosition(placed.position);
				}
				arrow = positioner.arrowElement;
			} while (again);
		} finally {
			placing = false;
		}
	}

	function attach(node: LynxElement) {
		element = node;
		popup.setPositionerElement(node);
		return () => {
			element = null;
			popup.setPositionerElement(null);
		};
	}

	// The part places its view.
	const style = $derived.by(() => {
		const { x, y, isPositioned } = positioner.position;
		return `position: absolute; width: max-content; overflow: visible; left: ${x}px; top: ${y}px; opacity: ${isPositioned ? 1 : 0}`;
	});

	return {
		get props(): Props {
			return { style, onlayoutchange: keepLayout };
		},
		attach,
		// The popup takes its taps, in a layer that lets them through.
		after: { "event-through": false },
	};
}
