<!-- A collapsible around a part of its own. -->
<script lang="ts">
	import { Collapsible } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Collapsible.Root {...stateProps}>{@render part()}</Collapsible.Root>
