<!--
  @component
  Positions the tooltip against the trigger. Renders a `<div>` element.
-->
<script lang="ts">
	import type { VirtualElement } from "@floating-ui/dom";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { POPUP_BEHAVIOR } from "@sohedra/primitives-core/foundation/popup";

	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredPositioner } from "../../foundation/position/index.js";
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
	// Core keeps the reference opaque: it is the virtual element the cursor wiring built.
	const cursorAnchor = $derived(tooltip.positionReference as VirtualElement | null);
</script>

<!-- Against the user's `anchor`, else the cursor for a cursor-tracking tooltip, else the trigger. -->
<AnchoredPositioner
	bind:ref
	popup={tooltip.popup}
	nodeId={sohedraId(uid)}
	context={TooltipPositionerContext}
	state={(positioner) => tooltip.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	attrs={popupStateMapping}
	defaultSide={POPUP_BEHAVIOR.tooltip.side}
	defaultAnchor={cursorAnchor}
	user={rest}
/>
