<!-- A field around a part of its own. -->
<script lang="ts">
	import { Field } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Field.Root {...stateProps}>{@render part()}</Field.Root>
