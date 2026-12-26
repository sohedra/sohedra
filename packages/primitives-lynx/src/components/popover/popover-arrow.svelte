<!--
  @component
  Displays an element positioned against the popover anchor. Renders a `<view>` element.
-->
<script lang="ts" module>
	import type { PhysicalSide } from "@sohedra/primitives-core/foundation/position";

	/** The popup's edge that faces the anchor, for each side it is placed on. */
	const FACING_EDGE: Record<PhysicalSide, PhysicalSide> = {
		top: "bottom",
		bottom: "top",
		left: "right",
		right: "left",
	};
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { keepUntransformedLayout, Part } from "../../foundation/kernel/index.js";
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { PopoverPositionerContext, PopoverRootContext } from "./popover-context.js";
	import type { PopoverArrowProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverArrowProps = $props();

	// 2. Store and context
	// The Arrow belongs in a Popover.Root: outside one this throws first.
	PopoverRootContext.get("Popover.Arrow");
	const positioner = PopoverPositionerContext.get("Popover.Arrow");

	// 4. Own wiring
	// The arrow sits along the edge that faces the anchor, half past it.
	const place = $derived.by(() => {
		const { arrow, physicalSide } = positioner.position;
		if (!arrow) return "position: absolute";
		const along = arrow.x == null ? `top: ${arrow.y ?? 0}px` : `left: ${arrow.x}px`;
		return `position: absolute; ${along}; ${FACING_EDGE[physicalSide]}: -6px`;
	});

	function attach(node: LynxElement) {
		positioner.setArrowElement(node);
		return () => positioner.setArrowElement(null);
	}
</script>

<Part
	bind:ref
	state={positioner.arrowState}
	attrs={popupStateMapping}
	style={place}
	onlayoutchange={keepUntransformedLayout}
	{@attach attach}
	user={rest}
/>
