<!-- Drawer.Popup's conformance tree: the part in a kept-mounted Portal > Viewport of a non-modal Root whose `open` the part's props set. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartWrapper from "./drawer-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartWrapper {partProps} layout="viewport">{@render children()}</PartWrapper>
