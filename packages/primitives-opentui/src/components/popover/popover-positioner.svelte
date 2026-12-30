<!--
  @component
  Positions the popover against the trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import {
		PopoverPortalContext,
		PopoverPositionerContext,
		PopoverRootContext,
	} from "./popover-context.js";
	import type { PopoverPositionerProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Positioner");
	const portal = PopoverPortalContext.get("Popover.Positioner");

	// 4. Own wiring
	// A press on the backdrop closes the popover alone: a popup around it doesn't take it as outside itself.
	const claimPress = (event: MouseEvent) =>
		popover.popup.dismiss.claimPress(event, popover.popup.positionerElement);
</script>

<AnchoredPositioner
	bind:ref
	popup={popover.popup}
	nodeId={sohedraId(uid)}
	context={PopoverPositionerContext}
	state={(positioner) => positioner.state}
	keepMounted={portal.keepMounted}
	backdrop={popover.internalBackdropMounted}
	backdropCutout={popover.popup.activeTriggerElement}
	onBackdropPress={claimPress}
	user={rest}
/>
