<!--
  @component
  Positions the popup against the input. Renders a `<div>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { DROPDOWN_COLLISION_AVOIDANCE } from "@sohedra/primitives-core/foundation/position";

	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import {
		ComboboxPortalContext,
		ComboboxPositionerContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import type { ComboboxPositionerProps } from "./combobox-types.js";

	// 1. Props
	let {
		collisionAvoidance,
		collisionBoundary = "clipping-ancestors",
		ref = $bindable(null),
		...rest
	}: ComboboxPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Positioner");
	const portal = ComboboxPortalContext.get("Combobox.Positioner");

	// 4. Own wiring
	const user = $derived({
		...rest,
		collisionBoundary,
		collisionAvoidance: collisionAvoidance ?? DROPDOWN_COLLISION_AVOIDANCE,
	});
</script>

<!-- Against the input (or its group), or the trigger while the input is inside the popup. A
filtered list resizes the popup: once flipped, it keeps its side and alignment. -->
<AnchoredPositioner
	bind:ref
	popup={combobox.popup}
	nodeId={sohedraId(uid)}
	context={ComboboxPositionerContext}
	state={(positioner) => combobox.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	attrs={popupStateMapping}
	defaultAnchor={combobox.positionerAnchor as Element | null}
	backdrop={combobox.internalBackdropMounted}
	backdropCutout={combobox.positionerAnchor as Element | null}
	lazyFlip="placement"
	{user}
/>
