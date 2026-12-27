<!--
  @component
  The Positioner part of every anchored popup: places the popup against its anchor, holds the position
  state the parts inside read, and is the popup's tree node. Renders a `<box>` element, after a modal
  popup's internal backdrop. A component's own Positioner hands over its state, built from the measured
  position.
-->
<script lang="ts" generics="State extends object">
	import type { Renderable } from "@opentui/core";
	import {
		initialPosition,
		place,
		PositionerStore,
		type PositionPopupView,
		samePosition,
	} from "@sohedra/primitives-core/foundation/position";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import {
		DirectionContext,
		Part,
		type PartUserProps,
		type OpenTUITypes,
	} from "../kernel/index.js";
	import { PopupInternalBackdrop, PopupNodeContext } from "../popup-base/index.js";
	import { TERMINAL_DEFAULTS } from "./position-defaults.js";
	import { positionMeasure } from "./position-measure.js";
	import type { AnchoredPositionerPlacement, PositionerAnchor } from "./position-types.js";
	import { watchPosition } from "./position-watch.js";

	interface Props {
		/** The Positioner's view of the popup: a component passes its store. */
		popup: PositionPopupView<OpenTUITypes>;
		/** The Positioner's node id in the popup tree, fixed for its life (`$props.id()`). */
		nodeId: string;
		/** The component's context for this Positioner's state: its Popup, Arrow and Viewport read it. */
		context: { set(positioner: PositionerStore<OpenTUITypes>): unknown };
		/** The Positioner part's state, from its measured position: the component's store says. */
		state: (positioner: PositionerStore<OpenTUITypes>) => State;
		/** Whether the component's Portal keeps the popup mounted while closed. */
		keepMounted: boolean;
		/**
		 * What the popup is anchored to when the user gives no `anchor`: the trigger when not given (a
		 * tooltip that follows the mouse gives its cell).
		 */
		defaultAnchor?: PositionerAnchor | null | undefined;
		/** Whether the internal backdrop of a modal popup is rendered. */
		backdrop?: boolean | undefined;
		ref?: OpenTUIElement | null | undefined;
		user: PartUserProps<State> & AnchoredPositionerPlacement;
	}

	let {
		popup,
		nodeId,
		context,
		state: stateOf,
		keepMounted,
		defaultAnchor,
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
		align: user.align ?? view.behavior.placement?.align ?? TERMINAL_DEFAULTS.align,
		sideOffset: user.sideOffset ?? TERMINAL_DEFAULTS.sideOffset,
		alignOffset: user.alignOffset ?? TERMINAL_DEFAULTS.alignOffset,
		collisionPadding: user.collisionPadding ?? TERMINAL_DEFAULTS.collisionPadding,
		sticky: user.sticky ?? TERMINAL_DEFAULTS.sticky,
		arrowPadding: user.arrowPadding ?? TERMINAL_DEFAULTS.arrowPadding,
		collisionAvoidance:
			user.collisionAvoidance ??
			view.behavior.placement?.collisionAvoidance ??
			TERMINAL_DEFAULTS.collisionAvoidance,
		rtl: direction.direction === "rtl",
	});
	const parentNodeId = PopupNodeContext.getOr(null);
	// A popup without a tree (a tooltip) isn't a node: popups nested in it join the enclosing one.
	if (view.tree) {
		PopupNodeContext.set(fixed.nodeId);
		// The popup's node is in the popup tree while its Positioner is mounted.
		$effect(() => {
			return view.joinPopupTree(fixed.nodeId, parentNodeId);
		});
	}

	const positioner = new PositionerStore<OpenTUITypes>(() => ({ keepMounted }), {
		initial: untrack(() => initialPosition(asked)),
		popup: view,
	});
	positioner.connect();
	fixed.context.set(positioner);

	const renderer = useRenderer();
	let element: OpenTUIElement | null = $state.raw(null);

	// The popup reads its position from this Positioner while it is rendered.
	$effect(() => view.positionerClaim.claim({}, positioner));

	// The popup is placed against its anchor while mounted, again on each resize the watch reports
	// and whenever a placement prop or the arrow changes.
	$effect(() => {
		const target = user.anchor ?? defaultAnchor ?? view.anchorElement;
		const arrow = positioner.arrowElement;
		if (!view.mounted || !element || !target) return;
		const request = {
			...asked,
			anchor: target,
			floating: element,
			strategy: "absolute" as const,
		};
		let live = true;
		// Boundary: the popup is a box, or what a `render` snippet put in its place.
		const box = element.renderable as Renderable;
		const update = () => {
			// Not laid out yet: its first size places it, before it is drawn anywhere.
			if (box.width === 0 || box.height === 0) return;
			void place(request, positionMeasure(renderer, arrow)).then(({ position }) => {
				if (live && !samePosition(positioner.position, position)) positioner.setPosition(position);
			});
		};
		const stop = watchPosition(
			renderer,
			target,
			element,
			arrow,
			update,
			!user.disableAnchorTracking,
		);
		return () => {
			live = false;
			stop();
		};
	});

	// A terminal has no transitions: a move to another trigger is over at once.
	$effect(() => {
		if (view.activeTrigger.triggerChanging) view.activeTrigger.finishTriggerChange();
	});

	function attach(node: OpenTUIElement) {
		element = node;
		view.setPositionerElement(node);
		return () => {
			element = null;
			view.setPositionerElement(null);
		};
	}

	const after = $derived({
		position: "absolute",
		left: positioner.position.x,
		top: positioner.position.y,
		// Unplaced, the popup is laid out but not drawn.
		opacity: positioner.position.isPositioned ? 1 : 0,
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
	{@attach attach}
	user={elementProps}
	{after}
	hidden={!view.mounted}
/>
