import {
	keepsPlacement,
	place,
	type PlaceRequest,
	type PositionerStore,
	samePosition,
} from "@sohedra/primitives-core/foundation/position";
import type { LynxElement } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";
import { on } from "svelte/events";

import { keepLayout, layout, type LynxTypes, type Props } from "../kernel/index.js";
import { PositionerCssVariables } from "./position-attributes.js";
import { isElementAnchor, positionMeasure, screenBox } from "./position-measure.js";
import type {
	Positioner,
	PositionerAnchor,
	PositionerOptions,
	PositionerPopupView,
} from "./position-types.js";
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
	const target: PositionerAnchor | null = $derived(options().anchor ?? popup.anchorElement);
	/** The element the popup follows, unless it was opened at a place. */
	const targetElement = $derived(target && isElementAnchor(target) ? target : null);

	// A trigger keeps its own layout; an element of the app's to place the popup against tells nobody of it.
	$effect(() => {
		const { anchor, disableAnchorTracking } = options();
		if (!popup.mounted || disableAnchorTracking || !anchor || !isElementAnchor(anchor)) return;
		return on(anchor, "layoutchange", keepLayout);
	});

	// What Lynx reported that the position depends on, compared by value: the popup reported again
	// at a new place but the same size gives the same facts.
	const facts = $derived(
		target && element
			? positionFacts(
					options().disableAnchorTracking ? null : targetElement,
					element,
					positioner.arrowElement,
				)
			: null,
	);

	const placement = $derived(options().placement);

	/** What the popup was last placed against. */
	let placedAt: PositionerAnchor | null = $state.raw(null);
	/** Where the element around the popup is on the screen: a place there counts from it. */
	let origin = $state.raw({ x: 0, y: 0 });
	/** Where the popup flipped to, which it keeps while it is open. */
	let kept: string | null = null;
	/** The newest placement request; a placement in flight takes it when it runs again. */
	let latest: (PlaceRequest & { readonly anchor: PositionerAnchor }) | null = null;

	// The popup's position, kept in step with those facts, the anchor and the placement props.
	$effect(() => {
		if (!popup.mounted) {
			kept = null;
		}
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
				const { around } = options();
				const [placed, box] = await Promise.all([
					place({ ...request, kept }, positionMeasure(arrow, request.rtl)),
					around ? screenBox(around) : origin,
				]).catch(() => []);
				// An answer for the trigger before this one, which the popup left meanwhile, places nothing.
				if (placed && box && popup.mounted && latest?.anchor === request.anchor) {
					placedAt = request.anchor;
					if (keepsPlacement(request.lazyFlip ?? false, placed.requested, placed.rendered)) {
						kept = placed.rendered;
					}
					if (box.x !== origin.x || box.y !== origin.y) {
						origin = { x: box.x, y: box.y };
					}
					if (!samePosition(positioner.position, placed.position)) {
						positioner.setPosition(placed.position);
					}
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

	/**
	 * The room for the popup, once a placement measured it, and the size of its anchor: until then as Lynx
	 * reported it, so that a popup as wide as its anchor is placed with its own width at once.
	 */
	const sizes = $derived.by(() => {
		const reported = targetElement ? layout.get(targetElement) : undefined;
		const { availableWidth, availableHeight } = positioner.position;
		const { anchorWidth = reported?.width, anchorHeight = reported?.height } = positioner.position;
		const measured = { availableWidth, availableHeight, anchorWidth, anchorHeight };
		return Object.entries(measured)
			.filter(([, size]) => size !== undefined)
			.map(
				([name, size]) => `; ${PositionerCssVariables[name as keyof typeof measured]}: ${size}px`,
			)
			.join("");
	});
	// The part places its view.
	const style = $derived.by(() => {
		const { x, y, isPositioned } = positioner.position;
		return `position: absolute; pointer-events: auto; width: max-content; overflow: visible; left: ${x - origin.x}px; top: ${y - origin.y}px; opacity: ${isPositioned ? 1 : 0}${sizes}`;
	});

	return {
		get props(): Props {
			return { style, onlayoutchange: keepLayout };
		},
		attach,
		get placedAt() {
			return placedAt;
		},
		// The popup takes its taps, in a layer that lets them through.
		after: { "event-through": false },
	};
}
