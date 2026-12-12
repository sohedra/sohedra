<!--
  @component
  A paragraph with additional information about the popover. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverDescriptionProps } from "./popover-types.js";

	// 1. Props
	let { id: idProp, children, ...rest }: PopoverDescriptionProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Description");

	// 4. Own wiring
	// The popover's description id names this part while it is mounted.
	$effect(() => popover.descriptionId.claim({}, id));
</script>

<view {...rest} {id}>{@render children?.({ state: popover.descriptionState })}</view>
