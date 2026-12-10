<!-- The conformance wrapper at the `chips` layer (see conformance-wrapper.svelte). -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import ConformanceWrapper from "./combobox-conformance-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<ConformanceWrapper {partProps} layer="chips">{@render children()}</ConformanceWrapper>
