<!--
  A part-root-wrapper with the part inside the kept-mounted PreviewCard.Portal.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PreviewCardRootWrapper from "./preview-card-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PreviewCardRootWrapper {partProps} level="portal" triggerId="wrapper-trigger"
	>{@render children()}</PreviewCardRootWrapper
>
