<!-- Drawer.Indent's and Drawer.IndentBackground's conformance tree: the part in a Drawer.Provider whose drawer is open while the part's `active` prop isn't `false`. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartWrapper from "./drawer-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartWrapper {partProps} layout="provider">{@render children()}</PartWrapper>
