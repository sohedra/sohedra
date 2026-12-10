<!--
  A part-root-wrapper whose root is open for the trigger with id "conformance-trigger" (the
  part's id), so the trigger shows the open state from the server render on.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PreviewCardRootWrapper from "./preview-card-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PreviewCardRootWrapper {partProps} triggerId="conformance-trigger"
	>{@render children()}</PreviewCardRootWrapper
>
