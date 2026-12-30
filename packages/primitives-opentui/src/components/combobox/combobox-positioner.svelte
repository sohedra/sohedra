<!--
  @component
  Positions the popup against the input. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { DROPDOWN_COLLISION_AVOIDANCE } from "@sohedra/primitives-core/foundation/position";

	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import {
		ComboboxPortalContext,
		ComboboxPositionerContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import type { ComboboxPositionerProps } from "./combobox-types.js";

	// 1. Props
	let { collisionAvoidance, ref = $bindable(null), ...rest }: ComboboxPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Positioner");
	const portal = ComboboxPortalContext.get("Combobox.Positioner");

	// 4. Own wiring
	const user = $derived({
		...rest,
		collisionAvoidance: collisionAvoidance ?? DROPDOWN_COLLISION_AVOIDANCE,
	});
	// A press on the backdrop closes the combobox alone: a popup around it doesn't take it as outside itself.
	const claimPress = (event: MouseEvent) =>
		combobox.popup.dismiss.claimPress(event, combobox.popup.positionerElement);
</script>

<!-- Against the input (or its group), or the trigger while the input is inside the popup. -->
<AnchoredPositioner
	bind:ref
	popup={combobox.popup}
	nodeId={sohedraId(uid)}
	context={ComboboxPositionerContext}
	state={(positioner) => combobox.positionerState(positioner)}
	keepMounted={portal.keepMounted || combobox.forceMounted}
	capsHeight
	defaultAnchor={combobox.positionerAnchor}
	backdrop={combobox.internalBackdropMounted}
	backdropCutout={combobox.positionerAnchor}
	onBackdropPress={claimPress}
	lazyFlip="placement"
	{user}
/>
