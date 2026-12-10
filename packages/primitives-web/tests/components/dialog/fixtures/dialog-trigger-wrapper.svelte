<!-- A part-root-wrapper open for the trigger with id "conformance-trigger" (the part's id), so the trigger shows the open state from the server render on. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartRootWrapper from "./dialog-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartRootWrapper {partProps} triggerId="conformance-trigger">{@render children()}</PartRootWrapper>
