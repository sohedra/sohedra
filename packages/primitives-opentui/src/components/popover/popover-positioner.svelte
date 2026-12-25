<!--
  @component
  Positions the popover against the trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import {
		initialPosition,
		place,
		POSITIONER_DEFAULTS,
		PositionerStore,
		samePosition,
	} from "@sohedra/primitives-core/foundation/position";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { positionMeasure, watchPosition } from "../../foundation/position/index.js";
	import {
		PopoverPortalContext,
		PopoverPositionerContext,
		PopoverRootContext,
		PopupNodeContext,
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
		children,
		...rest
	}: PopoverPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const popup = PopoverRootContext.get("Popover.Positioner").popup;
	const portal = PopoverPortalContext.get("Popover.Positioner");
	const parentNode = PopupNodeContext.current() ?? null;
	const nodeId = sohedraId(uid);
	PopupNodeContext.set(nodeId);
	// A terminal has no text direction to read: logical sides keep their physical ones.
	const positioner = new PositionerStore<OpenTUITypes>(
		() => ({ keepMounted: portal.keepMounted }),
		{ initial: untrack(() => initialPosition({ side, align, rtl: false })), popup },
	);
	positioner.connect();
	PopoverPositionerContext.set(positioner);

	// 4. Own wiring
	const renderer = useRenderer();
	let element: OpenTUIElement | null = $state.raw(null);

	// The popup is a node of the popup tree while its Positioner is mounted.
	$effect(() => popup.joinPopupTree(nodeId, parentNode));

	// The popup is placed against its anchor while mounted, again on each resize the watch reports
	// and whenever a placement prop or the arrow changes.
	$effect(() => {
		const target = anchor ?? popup.anchorElement;
		const arrow = positioner.arrowElement;
		if (!popup.mounted || !element || !target) return;
		const request = {
			side,
			align,
			sideOffset,
			alignOffset,
			collisionPadding,
			sticky,
			arrowPadding,
			collisionAvoidance,
			rtl: false,
			anchor: target,
			floating: element,
			strategy: "absolute" as const,
		};
		let live = true;
		const update = () =>
			void place(request, positionMeasure(renderer, arrow)).then(({ position }) => {
				if (live && !samePosition(positioner.position, position)) positioner.setPosition(position);
			});
		const stop = watchPosition(renderer, target, element, arrow, update, !disableAnchorTracking);
		return () => {
			live = false;
			stop();
		};
	});

	// Spread, as svelte-check lowercases an attribute written on an element. Unplaced, the popup is
	// laid out but not drawn.
	const placed = $derived({
		position: "absolute" as const,
		left: positioner.position.x,
		top: positioner.position.y,
		opacity: positioner.position.isPositioned ? 1 : 0,
	});
</script>

<box
	{...rest}
	{...placed}
	visible={popup.mounted}
	{@attach (node: OpenTUIElement) => {
		element = node;
		popup.setPositionerElement(node);
		return () => {
			element = null;
			popup.setPositionerElement(null);
		};
	}}>{@render children?.({ state: positioner.state })}</box
>
