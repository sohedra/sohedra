<!--
  @component
  Positions the select's popup against its trigger. Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";

	import { lynxPlatform } from "../../foundation/kernel/index.js";
	import { isTriggerPress } from "../../foundation/list/index.js";
	import { popupStateMapping } from "../../foundation/popup/index.js";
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
	const { events } = lynxPlatform;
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
	// The items go with the closed popup, and the value stays.
	$effect(() => () => select.selection.itemsLeft());
</script>

<!-- It covers the page once the press that opened the select is over: that ends on the trigger. -->
<AnchoredPositioner
	bind:ref
	popup={select.popup}
	nodeId={sohedraId(uid)}
	context={SelectPositionerContext}
	state={(positioner) => select.positionerState(positioner)}
	keepMounted
	attrs={popupStateMapping}
	backdrop={select.internalBackdropMounted && !isTriggerPress(select.popup)}
	{user}
/>
