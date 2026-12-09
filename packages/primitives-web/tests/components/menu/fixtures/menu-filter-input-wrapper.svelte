<!-- The conformance wrapper of Menu.Input: a filterable Popup without an input of its own. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} filter level="popup" withInput={false}
	>{@render children()}</MenuRootWrapper
>
