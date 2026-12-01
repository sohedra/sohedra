<!-- Places a Tabs part where the conformance suite needs it (see tabs-part-wrapper.svelte). -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import TabsPartWrapper from "./tabs-part-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<TabsPartWrapper part="indicator" {partProps}>{@render children()}</TabsPartWrapper>
