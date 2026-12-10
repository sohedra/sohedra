<!-- A part-root-wrapper for Dialog.Portal: a press on the portal element is an outside press, which the wrapper cancels. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartRootWrapper from "./dialog-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartRootWrapper {partProps} ignoreOutsidePress>{@render children()}</PartRootWrapper>
