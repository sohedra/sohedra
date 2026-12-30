<!-- A progress around a part of its own. -->
<script lang="ts">
	import { Progress } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Progress.Root value={40} {...stateProps}>{@render part()}</Progress.Root>
