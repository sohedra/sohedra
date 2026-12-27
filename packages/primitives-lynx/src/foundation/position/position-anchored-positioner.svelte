<!--
  @component
  The Positioner part of every anchored popup: places the popup against its anchor, holds the position
  state the parts inside read, and is the popup's tree node. Renders a `<view>` element, after a modal
  popup's internal backdrop. A component's own Positioner hands over its state, built from the measured
  position.
-->
<script lang="ts" generics="State extends object">
	import {
		initialPosition,
		place,
		type PlaceRequest,
		POSITIONER_DEFAULTS,
		PositionerStore,
		type PositionPopupView,
		samePosition,
	} from "@sohedra/primitives-core/foundation/position";
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import {
		DirectionContext,
		keepLayout,
		Part,
		type PartUserProps,
		type StateAttributesMapping,
		type LynxTypes,
	} from "../kernel/index.js";
	import { PopupInternalBackdrop, PopupNodeContext } from "../popup-base/index.js";
	import { useAnimations } from "../presence/index.js";
	import { positionMeasure } from "./position-measure.js";
	import type { AnchoredPositionerPlacement } from "./position-types.js";
	import { positionFacts } from "./position-watch.js";

	interface Props {
		/** The Positioner's view of the popup: a component passes its store. */
		popup: PositionPopupView<LynxTypes>;
		/** The Positioner's node id in the popup tree, fixed for its life (`$props.id()`). */
		nodeId: string;
		/** The component's context for this Positioner's state: its Popup, Arrow and Viewport read it. */
		context: { set(positioner: PositionerStore<LynxTypes>): unknown };
		/** The Positioner part's state, from its measured position: the component's store says. */
		state: (positioner: PositionerStore<LynxTypes>) => State;
		/** Whether the component's Portal keeps the popup mounted while closed. */
		keepMounted: boolean;
		attrs: StateAttributesMapping<State>;
		/** Whether the internal backdrop of a modal popup is rendered. */
		backdrop?: boolean | undefined;
		ref?: LynxElement | null | undefined;
		user: PartUserProps<State> & AnchoredPositionerPlacement;
	}

	let {
		popup,
		nodeId,
		context,
		state: stateOf,
		keepMounted,
		attrs,
		backdrop = false,
		ref = $bindable(null),
		user,
	}: Props = $props();

	// A part's store, node id and context never change while it is mounted.
	const fixed = untrack(() => ({ popup, nodeId, context }));
	const view = fixed.popup;
	const direction = DirectionContext.current();
	// The kind's defaults for what the user leaves out, from its row of the behaviour table.
	const asked = $derived({
		side: user.side ?? view.behavior.side ?? "bottom",
		align: user.align ?? view.behavior.placement?.align ?? POSITIONER_DEFAULTS.align,
		sideOffset: user.sideOffset ?? POSITIONER_DEFAULTS.sideOffset,
		alignOffset: user.alignOffset ?? POSITIONER_DEFAULTS.alignOffset,
		collisionPadding: user.collisionPadding ?? POSITIONER_DEFAULTS.collisionPadding,
		sticky: user.sticky ?? POSITIONER_DEFAULTS.sticky,
		arrowPadding: user.arrowPadding ?? POSITIONER_DEFAULTS.arrowPadding,
		collisionAvoidance:
			user.collisionAvoidance ??
			view.behavior.placement?.collisionAvoidance ??
			POSITIONER_DEFAULTS.collisionAvoidance,
		rtl: direction.direction === "rtl",
	});
	const parentNodeId = PopupNodeContext.getOr(null);
	// A popup without a tree (a tooltip) isn't a node: popups nested in it join the enclosing one.
	if (view.tree) {
		PopupNodeContext.set(fixed.nodeId);
		// The popup's node is in the popup tree while it is mounted.
		$effect(() => {
			if (!view.mounted) return;
			return view.joinPopupTree(fixed.nodeId, parentNodeId);
		});
	}

	const positioner = new PositionerStore<LynxTypes>(() => ({ keepMounted }), {
		initial: untrack(() => initialPosition(asked)),
		popup: view,
	});
	positioner.connect();
	fixed.context.set(positioner);

	let element: LynxElement | null = $state.raw(null);
	const target = $derived(user.anchor ?? view.anchorElement);

	// The popup reads its position from this Positioner while it is rendered.
	$effect(() => view.positionerClaim.claim({}, positioner));

	// What Lynx reported that the position depends on, compared by value: the popup reported again
	// at a new place but the same size gives the same facts.
	const facts = $derived(
		target && element
			? positionFacts(user.disableAnchorTracking ? null : target, element, positioner.arrowElement)
			: null,
	);

	/** What the popup was last placed against. */
	let placedAt: PlaceRequest["anchor"] | null = $state.raw(null);
	/** The newest placement request; a placement in flight takes it when it runs again. */
	let latest: PlaceRequest | null = null;

	// The popup's position, kept in step with those facts, the anchor and the placement props.
	$effect(() => {
		if (!view.mounted || !element || !target || facts === null) return;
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
				if (!view.mounted || !request) return;
				const placed = await place(request, positionMeasure(arrow)).catch(() => null);
				// An answer for the trigger before this one, which the popup left meanwhile, places nothing.
				if (placed && view.mounted && latest?.anchor === request.anchor) {
					placedAt = request.anchor;
					// The layer starts at the screen's origin, so the popup takes screen coordinates.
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

	const animations = useAnimations();
	// Once the popup is placed against another trigger, waits for its transitions, then tells it that
	// the move is over.
	$effect(() => {
		if (!element || !view.activeTrigger.triggerChanging || placedAt !== target) return;
		return animations.wait(element, view.activeTrigger.finishTriggerChange);
	});

	function attach(node: LynxElement) {
		element = node;
		view.setPositionerElement(node);
		return () => {
			element = null;
			view.setPositionerElement(null);
		};
	}

	// The popup takes its taps, in a layer that lets them through.
	const after = { "event-through": false };

	// The part places its view.
	const placedStyle = $derived.by(() => {
		const { x, y, isPositioned } = positioner.position;
		return `position: absolute; width: max-content; overflow: visible; left: ${x}px; top: ${y}px; opacity: ${isPositioned ? 1 : 0}`;
	});

	// What reaches the element: the user's props without the placement props.
	const elementProps: PartUserProps<State> = $derived.by(() => {
		const {
			anchor: _anchor,
			side: _side,
			sideOffset: _sideOffset,
			align: _align,
			alignOffset: _alignOffset,
			collisionPadding: _collisionPadding,
			sticky: _sticky,
			arrowPadding: _arrowPadding,
			disableAnchorTracking: _disableAnchorTracking,
			collisionAvoidance: _collisionAvoidance,
			...rest
		} = user;
		return rest;
	});
</script>

{#if backdrop}<PopupInternalBackdrop />{/if}
<Part
	bind:ref
	state={stateOf(positioner)}
	{attrs}
	style={placedStyle}
	{...animations.props}
	onlayoutchange={keepLayout}
	{@attach attach}
	user={elementProps}
	{after}
	hidden={!view.mounted}
/>
