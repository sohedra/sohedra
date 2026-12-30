<script lang="ts">
	import { ScrollArea } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part }: ConformanceWrapperProps = $props();
</script>

<ScrollArea.Root><ScrollArea.Viewport>{@render part()}</ScrollArea.Viewport></ScrollArea.Root>
