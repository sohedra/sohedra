<!--
  @component
  Positions the popup against the input. Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { DROPDOWN_COLLISION_AVOIDANCE } from "@sohedra/primitives-core/foundation/position";

	import { isTriggerPress } from "../../foundation/list/index.js";
	import { popupStateMapping } from "../../foundation/popup/index.js";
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
</script>

<!-- Against the input (or its group), or the trigger while the input is inside the popup. It covers the
     page once the press that opened the popup is over: that ends on the trigger. -->
<AnchoredPositioner
	bind:ref
	popup={combobox.popup}
	nodeId={sohedraId(uid)}
	context={ComboboxPositionerContext}
	state={(positioner) => combobox.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	attrs={popupStateMapping}
	defaultAnchor={combobox.positionerAnchor}
	backdrop={combobox.internalBackdropMounted && !isTriggerPress(combobox.popup)}
	lazyFlip="placement"
	{user}
/>
