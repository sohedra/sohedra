<!-- The ScrollArea.Root a conformance part (a Viewport, a Scrollbar) is placed within. -->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children }: ConformanceWrapperProps = $props();
</script>

<ScrollArea.Root style="width: 100px; height: 100px">
	{@render children()}
</ScrollArea.Root>
