<!--
  A part-root-wrapper with the part inside a Tooltip.Popup.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import TooltipRootWrapper from "./tooltip-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<TooltipRootWrapper {partProps} level="popup" triggerId="wrapper-trigger"
	>{@render children()}</TooltipRootWrapper
>
