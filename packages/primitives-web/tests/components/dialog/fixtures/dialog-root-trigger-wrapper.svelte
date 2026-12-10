<!-- A part-root-wrapper with a trigger beside the part (data-testid="wrapper-trigger"); presses on the part (outside any popup) are ignored, so only its own handler can close the dialog. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import PartRootWrapper from "./dialog-root-wrapper.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<PartRootWrapper {partProps} withTrigger triggerId="wrapper-trigger" ignoreOutsidePress
	>{@render children()}</PartRootWrapper
>
