<!--
  @component
  Positions the select's popup against its trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";

	import { usePlatform } from "../../foundation/kernel/index.js";
	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectPositionerProps } from "./select-types.js";

	// 1. Props
	let { collisionAvoidance, ref = $bindable(null), ...rest }: SelectPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Positioner");

	// 4. Own wiring
	const user = $derived({
		...rest,
		collisionAvoidance: collisionAvoidance ?? { fallbackAxisSide: "none" as const },
	});
	const { events } = usePlatform();
	// A press on the backdrop closes the select alone: a popup around it doesn't take it as outside itself.
	const claimPress = (event: MouseEvent) =>
		select.popup.dismiss.claimPress(event, select.popup.positionerElement);
	// The registered items changed: core decides whether the value is reconciled with them. A filter only
	// leaves some of them out, and the value stays.
	watch(
		() => select.collection.entries,
		(entries) => {
			if (!select.filter) {
				select.selection.itemsRendered(entries.length, events.none());
			}
		},
	);
	// The items of a select whose trigger never had focus go with the closed popup, and the value stays.
	$effect(() => () => select.selection.itemsLeft());
</script>

<AnchoredPositioner
	bind:ref
	popup={select.popup}
	nodeId={sohedraId(uid)}
	context={SelectPositionerContext}
	state={(positioner) => select.positionerState(positioner)}
	keepMounted
	capsHeight
	backdrop={select.internalBackdropMounted}
	backdropCutout={select.triggerElement}
	onBackdropPress={claimPress}
	{user}
/>
