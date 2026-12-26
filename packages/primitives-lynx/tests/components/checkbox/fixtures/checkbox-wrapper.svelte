<!-- A checkbox around a part of its own. -->
<script lang="ts">
	import { Checkbox } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Checkbox.Root {...stateProps}>{@render part()}</Checkbox.Root>
