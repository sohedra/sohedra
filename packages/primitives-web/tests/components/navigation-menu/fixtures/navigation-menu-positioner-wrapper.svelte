<!-- A part-wrapper at the `positioner` level. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartWrapper from "./navigation-menu-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartWrapper {partProps} level="positioner">{@render children()}</PartWrapper>
