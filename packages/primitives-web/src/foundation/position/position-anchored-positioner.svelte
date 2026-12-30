<!--
  @component
  The Positioner part of every anchored popup: places the popup against its anchor, holds the
  position state the parts inside read, is the popup's tree node, locks the page scroll and is
  `inert` when its store says so. Renders a `<div>` element, after a modal popup's internal
  backdrop. A component's own Positioner hands over its state, built from the measured position.
-->
<script lang="ts" generics="State extends object">
	import type { Middleware } from "@floating-ui/dom";
	import { mergeStyles } from "@sohedra/primitives-core/foundation/kernel";
	import {
		initialPosition,
		POSITIONER_DEFAULTS,
		PositionerStore,
	} from "@sohedra/primitives-core/foundation/position";
	import type { PositionPopupView } from "@sohedra/primitives-core/foundation/position";
	import { getAbortSignal, untrack } from "svelte";

	import {
		attachClaim,
		attachmentProps,
		attachRef,
		DirectionContext,
		Part,
		type PartUserProps,
		type StateAttributesMapping,
		type WebTypes,
	} from "../kernel/index.js";
	import { PopupNodeContext, INERT_MARKER } from "../popup-base/index.js";
	import { DISABLED_TRANSITIONS_STYLE, waitForAnimations } from "../presence/index.js";
	import { useAnchoredScrollLock } from "./position-anchored-scroll-lock.svelte.js";
	import { PopupLayoutContext, PopupLayoutStore } from "./position-popup-layout-store.svelte.js";
	import { usePositioner } from "./position-positioner.svelte.js";
	import type {
		AnchoredPositionerPlacement,
		PositionerAnchor,
		PositionerOptions,
	} from "./position-types.js";

	/** What the user passed to the component's Positioner: the placement props and the rest. */
	type UserProps = PartUserProps<State> & AnchoredPositionerPlacement;

	interface Props {
		/** The Positioner's view of the popup: a component passes its store. */
		popup: PositionPopupView<WebTypes>;
		/** The Positioner's node id in the popup tree, fixed for its life (`$props.id()`). */
		nodeId: string;
		/**
		 * The component's context for this Positioner's state: its Popup, Arrow and Viewport read it,
		 * the whole store or the members they read.
		 */
		context: { set(positioner: PositionerStore<WebTypes>): unknown };
		/** The Positioner part's state, from its measured position: the component's store says. */
		state: (positioner: PositionerStore<WebTypes>) => State;
		/** Whether the component's Portal keeps the popup mounted while closed. */
		keepMounted: boolean;
		attrs: StateAttributesMapping<State>;
		/**
		 * What the popup is anchored to when the user gives no `anchor`: the trigger when not given
		 * (a tooltip that follows the cursor gives the cursor).
		 */
		defaultAnchor?: PositionerAnchor | undefined;
		/**
		 * A step that places the popup against one line box of a wrapped anchor (a preview card's
		 * link), run before the others. None when not given.
		 */
		inline?: Middleware | undefined;
		/**
		 * Whether the internal backdrop of a modal popup is rendered. It sits beside the Positioner's
		 * element, with the trigger cut out so it stays pressable.
		 */
		backdrop?: boolean | undefined;
		/** The element the internal backdrop cuts out: the active trigger when not given. */
		backdropCutout?: Element | null | undefined;
		/** Told of the internal backdrop element, and of `null` once it is gone (a context menu's). */
		backdropRef?: ((element: HTMLElement | null) => void) | undefined;
		/**
		 * Adds the popup's node to its tree while the Positioner is mounted, returning the removal:
		 * the popup's own `joinPopupTree` when not given (a menu places its node itself).
		 */
		join?: ((nodeId: string, parentNodeId: string | null) => () => void) | undefined;
		/** Overrides of the shift collision avoidance sets up (a menu at the pointer). */
		shift?: PositionerOptions["shift"];
		/** Keeps a flipped placement while mounted (a filterable menu's resizing list). */
		lazyFlip?: PositionerOptions["lazyFlip"];
		ref?: HTMLDivElement | null | undefined;
		user: UserProps;
	}

	let {
		popup,
		nodeId,
		context,
		state,
		keepMounted,
		attrs,
		defaultAnchor,
		inline,
		backdrop = false,
		backdropCutout,
		backdropRef,
		join,
		shift,
		lazyFlip,
		ref = $bindable(null),
		user,
	}: Props = $props();

	// A part's store, node id and context never change while it is mounted.
	const fixed = untrack(() => ({ popup, nodeId, context, join }));
	const view = fixed.popup;
	// The kind's defaults for what the user leaves out, from its row of the behaviour table.
	const side = $derived(user.side ?? view.behavior.side ?? "bottom");
	const align = $derived(user.align ?? view.behavior.placement?.align ?? POSITIONER_DEFAULTS.align);
	const direction = DirectionContext.current();
	const parentNodeId = PopupNodeContext.getOr(null);
	// A popup without a tree (a tooltip) isn't a node: popups nested in it join the enclosing one.
	if (view.tree) {
		PopupNodeContext.set(fixed.nodeId);
		// The popup's node is in the popup tree while its Positioner is mounted.
		$effect(() => (fixed.join ?? view.joinPopupTree)(fixed.nodeId, parentNodeId));
	}

	// The position state the Popup and the Arrow read, and the sizes and anchoring a Viewport
	// inside measures.
	const positioner = new PositionerStore<WebTypes>(() => ({ keepMounted }), {
		initial: untrack(() =>
			initialPosition({
				side,
				align,
				rtl: direction.direction === "rtl",
			}),
		),
		popup: view,
	});
	positioner.connect();
	const layout = new PopupLayoutStore();
	fixed.context.set(positioner);
	PopupLayoutContext.set(layout);

	// While the popup moves to another trigger, waits for the Positioner's animations, then tells
	// the popup the move finished. A move to yet another trigger waits afresh.
	$effect(() => {
		// A new anchor while the move runs starts the wait again.
		void view.anchorElement;
		if (!view.activeTrigger.triggerChanging) {
			return;
		}
		const signal = getAbortSignal();
		// With animations off, `waitForAnimations` calls back at once, inside this effect.
		untrack(() => {
			const element = view.positionerElement as HTMLElement | null;
			if (element) {
				waitForAnimations(element, { signal }, view.activeTrigger.finishTriggerChange);
			}
		});
	});

	// The page scroll is locked while the store says so.
	useAnchoredScrollLock(() => ({
		enabled: view.anchoredScrollLockEnabled,
		touchOpen: view.openMethod === "touch",
		positionerElement: view.positionerElement as HTMLElement | null,
		triggerElement: view.activeTriggerElement,
	}));

	const position = usePositioner(
		positioner,
		() => ({
			layout,
			inline,
			anchor: user.anchor ?? defaultAnchor ?? undefined,
			positionMethod: user.positionMethod ?? view.behavior.placement?.positionMethod,
			side,
			align,
			sideOffset: user.sideOffset,
			alignOffset: user.alignOffset,
			collisionBoundary: user.collisionBoundary,
			collisionPadding: user.collisionPadding,
			arrowPadding: user.arrowPadding,
			sticky: user.sticky,
			disableAnchorTracking: user.disableAnchorTracking,
			collisionAvoidance:
				user.collisionAvoidance ??
				view.behavior.placement?.collisionAvoidance ??
				POSITIONER_DEFAULTS.collisionAvoidance,
			keepMounted,
			rtl: direction.direction === "rtl",
			inert: view.positionerIgnoresPointer,
			backdropCutout,
			shift,
			lazyFlip,
		}),
		{ popup: view },
	);

	// The popup reads this Positioner's measured state (for the safe polygon's side) while its
	// element is in the document.
	const attachPositionerClaim = attachClaim(
		(token, value: PositionerStore<WebTypes>) => view.positionerClaim.claim(token, value),
		() => positioner,
	);

	// The positioned style, with no transitions on the first frame.
	const style = $derived(
		mergeStyles(
			position.style,
			view.transitionStatus === "starting" ? DISABLED_TRANSITIONS_STYLE : undefined,
		),
	);
	// What reaches the element: the user's props without the placement props.
	const elementProps: PartUserProps<State> = $derived.by(() => {
		const {
			anchor: _anchor,
			positionMethod: _positionMethod,
			side: _side,
			sideOffset: _sideOffset,
			align: _align,
			alignOffset: _alignOffset,
			collisionBoundary: _collisionBoundary,
			collisionPadding: _collisionPadding,
			sticky: _sticky,
			arrowPadding: _arrowPadding,
			disableAnchorTracking: _disableAnchorTracking,
			collisionAvoidance: _collisionAvoidance,
			...rest
		} = user;
		return rest;
	});

	const attachBackdrop = attachmentProps(
		attachRef<HTMLElement>((element) => untrack(() => backdropRef)?.(element)),
	);
	const attachPositioner = attachRef<HTMLElement>(
		(element) => view.setPositionerElement(element),
		() => view.positionerElement as HTMLElement | null,
	);
</script>

{#if backdrop}
	<!-- The internal backdrop of a modal popup, with the trigger cut out so it stays pressable. -->
	<div
		role="presentation"
		{...{ [INERT_MARKER]: "" }}
		inert={!view.open}
		style={position.backdropStyle}
		{...attachBackdrop}
	></div>
{/if}
<Part
	tag="div"
	bind:ref
	state={state(positioner)}
	{attrs}
	role="presentation"
	hidden={!view.mounted}
	inert={view.positionerInert}
	{style}
	{@attach attachPositioner}
	{@attach attachPositionerClaim}
	{...position.props}
	user={elementProps}
/>
