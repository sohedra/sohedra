<!-- An accordion around an item. -->
<script lang="ts">
	import { Accordion } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Accordion.Root {...stateProps}>{@render part()}</Accordion.Root>
