<!--
  A part-root-wrapper with the part inside a PreviewCard.Positioner.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PreviewCardRootWrapper from "./preview-card-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PreviewCardRootWrapper {partProps} level="positioner" triggerId="wrapper-trigger"
	>{@render children()}</PreviewCardRootWrapper
>
