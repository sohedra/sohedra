<!-- A number field around a part of its own. -->
<script lang="ts">
	import { NumberField } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<NumberField.Root {...stateProps}>{@render part()}</NumberField.Root>
