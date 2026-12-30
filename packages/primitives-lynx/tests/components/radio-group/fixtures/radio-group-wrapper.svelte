<!-- A radio group around a radio. -->
<script lang="ts">
	import { RadioGroup } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<RadioGroup {...stateProps}>{@render part()}</RadioGroup>
