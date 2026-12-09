<!-- The conformance wrapper of Menu.Popup: a Root > Portal > Positioner. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} level="positioner">{@render children()}</MenuRootWrapper>
