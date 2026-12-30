<!-- A toolbar around a part of its own. -->
<script lang="ts">
	import { Toolbar } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Toolbar.Root {...stateProps}>{@render part()}</Toolbar.Root>
