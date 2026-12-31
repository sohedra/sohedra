<!--
  @component
  The Positioner part of every anchored popup: places the popup against its anchor, holds the position
  state the parts inside read, and is the popup's tree node. Renders a `<box>` element, after a modal
  popup's internal backdrop. A component's own Positioner hands over its state, built from the measured
  position.
-->
<script lang="ts" generics="State extends object">
	import type { MouseEvent } from "@opentui/core";
	import {
		initialPosition,
		type LazyFlip,
		type PositionerMiddlewareOptions,
		PositionerStore,
		type PositionPopupView,
	} from "@sohedra/primitives-core/foundation/position";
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
	import { usePositioner } from "./position-positioner.svelte.js";
	import type { AnchoredPositionerPlacement, PositionerAnchor } from "./position-types.js";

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
		/** Whether the popup is no higher than the room for it: a list in it scrolls then. */
		capsHeight?: boolean | undefined;
		/** How the popup shifts into view, beyond what `collisionAvoidance` says. */
		shift?: PositionerMiddlewareOptions["shift"];
		/** Whether a popup that flipped stays there while it is open, though what is typed resizes it. */
		lazyFlip?: LazyFlip | undefined;
		/** Joins the popup tree in the popup's own way (a menu's); as any popup does when not given. */
		join?: ((nodeId: string) => () => void) | undefined;
		/**
		 * What the popup is anchored to when the user gives no `anchor`: the trigger when not given (a
		 * tooltip that follows the mouse gives its cell).
		 */
		defaultAnchor?: PositionerAnchor | null | undefined;
		/** Whether the internal backdrop of a modal popup is rendered, while the popup is open. */
		backdrop?: boolean | undefined;
		/** What the internal backdrop leaves out: a menubar, which still takes the mouse. */
		backdropCutout?: OpenTUIElement | null | undefined;
		/** Hears a press on the internal backdrop. */
		onBackdropPress?: ((event: MouseEvent) => void) | undefined;
		ref?: OpenTUIElement | null | undefined;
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
		capsHeight = false,
		defaultAnchor,
		backdrop = false,
		backdropCutout,
		onBackdropPress,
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
		shift,
		lazyFlip,
	});
	const parentNodeId = PopupNodeContext.getOr(null);
	// A popup without a tree (a tooltip) isn't a node: popups nested in it join the enclosing one.
	if (view.tree) {
		PopupNodeContext.set(fixed.nodeId);
		// The popup's node is in the popup tree while its Positioner is mounted.
		$effect(() => {
			return (fixed.join ?? view.joinPopupTree)(fixed.nodeId, parentNodeId);
		});
	}

	const positioner = new PositionerStore<OpenTUITypes>(() => ({ keepMounted }), {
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
		}),
		{ popup: view },
	);
	// A terminal has no transitions: a move to another trigger is over at once.
	$effect(() => {
		if (view.activeTrigger.triggerChanging) {
			view.activeTrigger.finishTriggerChange();
		}
	});
	// The popup reads its position from this Positioner while it is rendered.
	$effect(() => view.positionerClaim.claim({}, positioner));

	const after = $derived(
		capsHeight
			? { ...position.after, maxHeight: positioner.position.availableHeight }
			: position.after,
	);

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

<!-- A closed popup the app keeps on the screen takes no press: OpenTUI has no box the mouse goes through. -->
{#snippet body({ state: of }: { state: State })}
	{@render user.children?.({ state: of })}
	{#if view.mounted && view.positionerInert}
		<box position="absolute" left={0} top={0} width="100%" height="100%"></box>
	{/if}
{/snippet}

{#if backdrop && view.open}
	<PopupInternalBackdrop cutout={backdropCutout} onMouseDown={onBackdropPress} />
{/if}
<Part
	bind:ref
	state={stateOf(positioner)}
	{@attach position.attach}
	user={elementProps}
	{after}
	{body}
	hidden={!view.mounted}
/>
