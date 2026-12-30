<!--
  @component
  Positions the tooltip against the trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { AnchoredPositioner, type CursorAnchor } from "../../foundation/position/index.js";
	import {
		TooltipPortalContext,
		TooltipPositionerContext,
		TooltipRootContext,
	} from "./tooltip-context.js";
	import type { TooltipPositionerProps } from "./tooltip-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TooltipPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Positioner");
	const portal = TooltipPortalContext.get("Tooltip.Positioner");
	// Core keeps the reference opaque: it is the mouse's cell, from the cursor wiring.
	const cursorAnchor = $derived(tooltip.positionReference as CursorAnchor | null);
</script>

<!-- Against the user's `anchor`, else the mouse for a tooltip that follows it, else the trigger. -->
<AnchoredPositioner
	bind:ref
	popup={tooltip.popup}
	nodeId={sohedraId(uid)}
	context={TooltipPositionerContext}
	state={(positioner) => tooltip.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	defaultAnchor={cursorAnchor}
	user={rest}
/>
