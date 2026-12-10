<!-- A part-root-wrapper with the part in a kept-mounted Dialog.Portal before a Dialog.Popup (Dialog.Viewport's conformance tree); a press on the viewport is an outside press, which the wrapper cancels. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartRootWrapper from "./dialog-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartRootWrapper {partProps} layout="before-popup" keepMounted ignoreOutsidePress
	>{@render children()}</PartRootWrapper
>
