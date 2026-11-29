<!-- Drawer.Viewport's conformance tree: the part in a Portal of a non-modal Root, before a Popup. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartWrapper from "./drawer-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartWrapper {partProps} layout="portal">{@render children()}</PartWrapper>
