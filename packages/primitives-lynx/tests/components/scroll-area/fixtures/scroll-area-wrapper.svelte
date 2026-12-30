<!-- A scroll area around a part of its own. -->
<script lang="ts">
	import { ScrollArea } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part }: ConformanceWrapperProps = $props();
</script>

<ScrollArea.Root>{@render part()}</ScrollArea.Root>
