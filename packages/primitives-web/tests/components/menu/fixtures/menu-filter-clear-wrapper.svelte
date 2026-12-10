<!--
  The conformance wrapper of Menu.Clear: a filterable Popup whose query stays "query" (a Clear press
  can't empty it), so Clear renders.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} filter level="popup" fixedValue="query"
	>{@render children()}</MenuRootWrapper
>
