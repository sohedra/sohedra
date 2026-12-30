<!--
  @component
  Positions the toast against the anchor. Renders a `<view>` element.
-->
<script lang="ts">
	import {
		initialPosition,
		POSITIONER_DEFAULTS,
	} from "@sohedra/primitives-core/foundation/position";
	import { ToastPositionerStore } from "@sohedra/primitives-core/toast";
	import { untrack } from "svelte";

	import { DirectionContext, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { usePositioner } from "../../foundation/position/index.js";
	import { ToastPositionerContext, ToastProviderContext } from "./toast-context.js";
	import type { ToastPositionerProps } from "./toast-types.js";

	// 1. Props
	let {
		toast,
		anchor,
		side,
		align,
		sideOffset,
		alignOffset,
		collisionPadding,
		arrowPadding,
		sticky,
		disableAnchorTracking,
		collisionAvoidance,
		ref = $bindable(null),
		...rest
	}: ToastPositionerProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Positioner");
	const direction = DirectionContext.current();
	const DEFAULTS = POSITIONER_DEFAULTS;
	// Props not given fall back to the toast's `positionerProps`, then to the defaults.
	const fromToast = $derived(toast.positionerProps ?? {});
	const placement = $derived({
		side: side ?? fromToast.side ?? "top",
		align: align ?? fromToast.align ?? DEFAULTS.align,
		sideOffset: sideOffset ?? fromToast.sideOffset ?? DEFAULTS.sideOffset,
		alignOffset: alignOffset ?? fromToast.alignOffset ?? DEFAULTS.alignOffset,
		collisionPadding: collisionPadding ?? fromToast.collisionPadding ?? DEFAULTS.collisionPadding,
		arrowPadding: arrowPadding ?? fromToast.arrowPadding ?? DEFAULTS.arrowPadding,
		sticky: sticky ?? fromToast.sticky ?? DEFAULTS.sticky,
		collisionAvoidance:
			collisionAvoidance ?? fromToast.collisionAvoidance ?? DEFAULTS.collisionAvoidance,
		rtl: direction.direction === "rtl",
	});
	// What positioning reads of the anchored toast, and the position its Arrow reads.
	const anchored = new ToastPositionerStore<LynxTypes>({
		initial: untrack(() => initialPosition(placement)),
	});
	ToastPositionerContext.set(anchored);

	// 3. Shared behaviours
	const position = usePositioner(
		anchored.positioner,
		() => ({
			placement,
			anchor: anchor === undefined ? fromToast.anchor : anchor,
			disableAnchorTracking: disableAnchorTracking ?? fromToast.disableAnchorTracking ?? false,
			around: provider.viewport,
		}),
		{ popup: anchored },
	);
</script>

<Part
	bind:ref
	state={anchored.state}
	attrs={{ anchorHidden: popupStateMapping.anchorHidden }}
	{...position.props}
	{@attach position.attach}
	user={rest}
	after={position.after}
/>
