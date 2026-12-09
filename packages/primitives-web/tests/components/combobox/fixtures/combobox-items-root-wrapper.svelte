<!-- The conformance wrapper at the `items-root` layer (see conformance-wrapper.svelte). -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import ConformanceWrapper from "./combobox-conformance-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<ConformanceWrapper {partProps} layer="items-root">{@render children()}</ConformanceWrapper>
