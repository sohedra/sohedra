<!-- The conformance wrapper of the parts in a filterable Popup after its Menu.Input (Arrow, List, Empty). -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} filter level="popup">{@render children()}</MenuRootWrapper>
