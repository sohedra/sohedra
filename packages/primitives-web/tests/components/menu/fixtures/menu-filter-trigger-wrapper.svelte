<!-- The conformance wrapper of Menu.Trigger in a filterable Root open for it from the first render. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} filter triggerId="conformance-trigger"
	>{@render children()}</MenuRootWrapper
>
