<!-- A part-root-wrapper with the part in a kept-mounted Dialog.Portal (Dialog.Popup's conformance tree), so a closed popup stays in the DOM. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartRootWrapper from "./dialog-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartRootWrapper {partProps} layout="portal" keepMounted>{@render children()}</PartRootWrapper>
