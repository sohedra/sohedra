<!--
  @component
  A heading that labels the popover. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverTitleProps } from "./popover-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: PopoverTitleProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Title");

	// 4. Own wiring
	// The popover's title id names this part while it is mounted.
	$effect(() => popover.titleId.claim({}, id));
</script>

<Part
	bind:ref
	state={popover.titleState}
	{id}
	accessibility-heading={true}
	accessibility-traits="header"
	user={rest}
/>
