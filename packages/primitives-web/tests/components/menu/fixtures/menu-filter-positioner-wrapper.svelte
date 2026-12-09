<!-- The conformance wrapper of Menu.Popup in a filterable menu: a Positioner, a Menu.Input beside the part. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} filter level="positioner">{@render children()}</MenuRootWrapper>
