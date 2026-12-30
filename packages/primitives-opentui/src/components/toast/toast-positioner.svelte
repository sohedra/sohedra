<!--
  @component
  Positions the toast against the anchor. Renders a `<box>` element.
-->
<script lang="ts">
	import { initialPosition } from "@sohedra/primitives-core/foundation/position";
	import { ToastPositionerStore } from "@sohedra/primitives-core/toast";
	import { untrack } from "svelte";

	import { DirectionContext, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { TERMINAL_DEFAULTS, usePositioner } from "../../foundation/position/index.js";
	import { ToastPositionerContext } from "./toast-context.js";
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
	const direction = DirectionContext.current();
	const DEFAULTS = TERMINAL_DEFAULTS;
	// Props not given fall back to the toast's `positionerProps`, then to the defaults.
	const fromToast = $derived(toast.positionerProps ?? {});
	const anchorGiven = $derived(anchor === undefined ? fromToast.anchor : anchor);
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
	const anchored = new ToastPositionerStore<OpenTUITypes>({
		initial: untrack(() => initialPosition(placement)),
	});
	ToastPositionerContext.set(anchored);

	// 3. Shared behaviours
	const position = usePositioner(
		anchored.positioner,
		() => ({
			placement,
			anchor: anchorGiven,
			disableAnchorTracking: disableAnchorTracking ?? fromToast.disableAnchorTracking ?? false,
		}),
		{ popup: anchored },
	);
</script>

<!-- A toast without an anchor lies in the Viewport as the others do. -->
<Part
	bind:ref
	state={anchored.state}
	{@attach position.attach}
	user={rest}
	after={anchorGiven ? position.after : undefined}
/>
