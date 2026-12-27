<!--
  @component
  Positions the popover against the trigger. Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import {
		initialPosition,
		place,
		POSITIONER_DEFAULTS,
		PositionerStore,
		samePosition,
		type PlaceRequest,
	} from "@sohedra/primitives-core/foundation/position";
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import {
		DirectionContext,
		keepLayout,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { PopupInternalBackdrop, popupStateMapping } from "../../foundation/popup/index.js";
	import { positionFacts, positionMeasure } from "../../foundation/position/index.js";
	import {
		PopoverPortalContext,
		PopoverPositionerContext,
		PopoverRootContext,
	} from "./popover-context.js";
	import type { PopoverPositionerProps } from "./popover-types.js";

	// 1. Props
	let {
		anchor,
		side = "bottom",
		sideOffset = POSITIONER_DEFAULTS.sideOffset,
		align = POSITIONER_DEFAULTS.align,
		alignOffset = POSITIONER_DEFAULTS.alignOffset,
		collisionPadding = POSITIONER_DEFAULTS.collisionPadding,
		sticky = POSITIONER_DEFAULTS.sticky,
		arrowPadding = POSITIONER_DEFAULTS.arrowPadding,
		disableAnchorTracking = false,
		collisionAvoidance = POSITIONER_DEFAULTS.collisionAvoidance,
		ref = $bindable(null),
		...rest
	}: PopoverPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Positioner");
	const popup = popover.popup;
	const portal = PopoverPortalContext.get("Popover.Positioner");
	const parentNode = PopupNodeContext.getOr(null);
	const nodeId = sohedraId(uid);
	PopupNodeContext.set(nodeId);
	const direction = DirectionContext.current();
	const rtl = $derived(direction.direction === "rtl");
	const positioner = new PositionerStore<LynxTypes>(() => ({ keepMounted: portal.keepMounted }), {
		initial: untrack(() => initialPosition({ side, align, rtl })),
		popup,
	});
	positioner.connect();
	PopoverPositionerContext.set(positioner);

	// 4. Own wiring
	let element: LynxElement | null = $state.raw(null);
	const target = $derived(anchor ?? popup.anchorElement);

	// The popup is a node of the popup tree while it is mounted.
	$effect(() => {
		if (!popup.mounted) return;
		return popup.joinPopupTree(nodeId, parentNode);
	});

	// The popup reads its position from this Positioner while it is rendered.
	$effect(() => popup.positionerClaim.claim({}, positioner));

	// What Lynx reported that the position depends on, compared by value: the popup reported again
	// at a new place but the same size gives the same facts.
	const facts = $derived(
		target && element
			? positionFacts(disableAnchorTracking ? null : target, element, positioner.arrowElement)
			: null,
	);

	const asked = $derived({
		side,
		align,
		sideOffset,
		alignOffset,
		collisionPadding,
		sticky,
		arrowPadding,
		collisionAvoidance,
		rtl,
	});

	/** The newest placement request; a placement in flight takes it when it runs again. */
	let latest: PlaceRequest | null = null;

	// The popup's position, kept in step with those facts, the anchor and the placement props.
	$effect(() => {
		if (!popup.mounted || !element || !target || facts === null) return;
		latest = { ...asked, anchor: target, floating: element, strategy: "absolute" };
		const arrow = positioner.arrowElement;
		// What a placement reads as it starts (the boxes Lynx reported, the page) is not kept in step.
		untrack(() => placeSoon(arrow));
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

	// The popup takes its taps, in a layer that lets them through.
	const after = { "event-through": false };

	// The part places its view.
	const placedStyle = $derived.by(() => {
		const { x, y, isPositioned } = positioner.position;
		return `position: absolute; width: max-content; overflow: visible; left: ${x}px; top: ${y}px; opacity: ${isPositioned ? 1 : 0}`;
	});
</script>

{#if popover.internalBackdropMounted}<PopupInternalBackdrop />{/if}
<Part
	bind:ref
	state={positioner.state}
	attrs={popupStateMapping}
	style={placedStyle}
	onlayoutchange={keepLayout}
	{@attach attach}
	user={rest}
	{after}
	hidden={!popup.mounted}
/>
