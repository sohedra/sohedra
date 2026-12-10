<!-- Drawer.Content's conformance tree: the part in a Popup in a Portal > Viewport of an open non-modal Root. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartWrapper from "./drawer-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartWrapper {partProps} layout="popup">{@render children()}</PartWrapper>
