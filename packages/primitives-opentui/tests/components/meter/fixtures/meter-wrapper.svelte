<!-- A meter around a part of its own. -->
<script lang="ts">
	import { Meter } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Meter.Root value={40} {...stateProps}>{@render part()}</Meter.Root>
