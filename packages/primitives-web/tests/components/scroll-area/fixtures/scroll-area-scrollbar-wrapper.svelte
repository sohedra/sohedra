<!--
  The ScrollArea.Root and Scrollbar a ScrollArea.Thumb is placed within, with a viewport to
  measure (the thumb is invisible until the first measurement).
-->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children }: ConformanceWrapperProps = $props();
</script>

<ScrollArea.Root style="width: 100px; height: 100px">
	<ScrollArea.Viewport style="width: 100%; height: 100%"></ScrollArea.Viewport>
	<ScrollArea.Scrollbar keepMounted>
		{@render children()}
	</ScrollArea.Scrollbar>
</ScrollArea.Root>
