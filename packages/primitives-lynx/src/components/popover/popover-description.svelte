<!--
  @component
  A paragraph with additional information about the popover. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverDescriptionProps } from "./popover-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: PopoverDescriptionProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Description");

	// 4. Own wiring
	// The popover's description id names this part while it is mounted.
	$effect(() => popover.descriptionId.claim({}, id));
</script>

<Part bind:ref state={popover.descriptionState} {id} user={rest} />
