<!--
  @component
  A heading that labels the popover. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverTitleProps } from "./popover-types.js";

	// 1. Props
	let { id: idProp, children, ...rest }: PopoverTitleProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Title");

	// 4. Own wiring
	// The popover's title id names this part while it is mounted.
	$effect(() => popover.titleId.claim({}, id));
</script>

<view {...rest} {id}>{@render children?.({ state: popover.titleState })}</view>
