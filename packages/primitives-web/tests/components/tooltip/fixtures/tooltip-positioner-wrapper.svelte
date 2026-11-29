<!--
  A part-root-wrapper with the part inside a Tooltip.Positioner.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import TooltipRootWrapper from "./tooltip-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<TooltipRootWrapper {partProps} level="positioner" triggerId="wrapper-trigger"
	>{@render children()}</TooltipRootWrapper
>
