<!--
  A part-root-wrapper with the part inside the kept-mounted Tooltip.Portal.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import TooltipRootWrapper from "./tooltip-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<TooltipRootWrapper {partProps} level="portal" triggerId="wrapper-trigger"
	>{@render children()}</TooltipRootWrapper
>
