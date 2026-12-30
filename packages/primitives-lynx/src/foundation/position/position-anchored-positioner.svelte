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
		POSITIONER_DEFAULTS,
		type LazyFlip,
		type PositionerMiddlewareOptions,
		PositionerStore,
		type PositionPopupView,
	} from "@sohedra/primitives-core/foundation/position";
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import {
		DirectionContext,
		Part,
		type PartUserProps,
		type StateAttributesMapping,
		type LynxTypes,
	} from "../kernel/index.js";
	import {
		PopupInternalBackdrop,
		PopupLayerContext,
		PopupNodeContext,
	} from "../popup-base/index.js";
	import { useAnimations } from "../presence/index.js";
	import { usePositioner } from "./position-positioner.svelte.js";
	import type { AnchoredPositionerPlacement, PositionerAnchor } from "./position-types.js";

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
		/**
		 * What the popup is anchored to when the user gives no `anchor`: the trigger when not given (a
		 * context menu gives the place it was opened at).
		 */
		defaultAnchor?: PositionerAnchor | null | undefined;
		/** How the popup shifts into view, beyond what `collisionAvoidance` says. */
		shift?: PositionerMiddlewareOptions["shift"];
		/** Whether a popup that flipped stays there while it is open, though what is typed resizes it. */
		lazyFlip?: LazyFlip | undefined;
		/** Joins the popup tree in the popup's own way (a menu's); as any popup does when not given. */
		join?: ((nodeId: string) => () => void) | undefined;
		attrs: StateAttributesMapping<State>;
		/** Whether the internal backdrop of a modal popup is rendered, while the popup is open. */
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
		join,
		shift,
		lazyFlip = false,
		defaultAnchor,
		attrs,
		backdrop = false,
		ref = $bindable(null),
		user,
	}: Props = $props();

	// A part's store, node id and context never change while it is mounted.
	const fixed = untrack(() => ({ popup, nodeId, context, join }));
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
		shift,
		lazyFlip,
	});
	const parentNodeId = PopupNodeContext.getOr(null);
	const layer = PopupLayerContext.getOr(null);
	// A popup without a tree (a tooltip) isn't a node: popups nested in it join the enclosing one.
	if (view.tree) {
		PopupNodeContext.set(fixed.nodeId);
		// The popup's node is in the popup tree while it is mounted.
		$effect(() => {
			if (!view.mounted) return;
			return (fixed.join ?? view.joinPopupTree)(fixed.nodeId, parentNodeId);
		});
	}

	const positioner = new PositionerStore<LynxTypes>(() => ({ keepMounted }), {
		initial: untrack(() => initialPosition(asked)),
		popup: view,
	});
	positioner.connect();
	fixed.context.set(positioner);
	const position = usePositioner(
		positioner,
		() => ({
			placement: asked,
			anchor: user.anchor ?? defaultAnchor,
			disableAnchorTracking: user.disableAnchorTracking ?? false,
			around: layer?.isInPage ? layer.element : undefined,
		}),
		{ popup: view },
	);
	const animations = useAnimations();
	// Once the popup is placed against another trigger, waits for its transitions, then tells it that
	// the move is over.
	$effect(() => {
		const element = view.positionerElement;
		const target = user.anchor ?? defaultAnchor ?? view.anchorElement;
		if (!element || !view.activeTrigger.triggerChanging || position.placedAt !== target) return;
		return animations.wait(element, view.activeTrigger.finishTriggerChange);
	});
	// The popup reads its position from this Positioner while it is rendered.
	$effect(() => view.positionerClaim.claim({}, positioner));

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

{#if backdrop && view.open}<PopupInternalBackdrop />{/if}
<Part
	bind:ref
	state={stateOf(positioner)}
	{attrs}
	{...animations.props}
	{...position.props}
	{@attach position.attach}
	user-interaction-enabled={view.positionerInert ? false : undefined}
	user={elementProps}
	after={position.after}
	hidden={!view.mounted}
/>
