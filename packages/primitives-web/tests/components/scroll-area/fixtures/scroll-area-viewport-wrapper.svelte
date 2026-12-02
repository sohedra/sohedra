<!-- The ScrollArea.Root and Viewport a ScrollArea.Content is placed within. -->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children }: ConformanceWrapperProps = $props();
</script>

<ScrollArea.Root>
	<ScrollArea.Viewport>
		{@render children()}
	</ScrollArea.Viewport>
</ScrollArea.Root>
