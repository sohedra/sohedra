<!-- The conformance wrapper of Menu.Positioner: a Root > kept-mounted Portal. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import MenuRootWrapper from "./menu-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<MenuRootWrapper {partProps} level="portal">{@render children()}</MenuRootWrapper>
