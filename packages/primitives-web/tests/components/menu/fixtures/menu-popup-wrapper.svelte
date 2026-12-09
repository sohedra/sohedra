<!-- The conformance wrapper of the parts in a Popup (Arrow, List): Root > Portal > Positioner > Popup. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} level="popup">{@render children()}</MenuRootWrapper>
