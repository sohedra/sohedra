<!-- A slider around a part of its own. -->
<script lang="ts">
	import { Slider } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Slider.Root {...stateProps}>{@render part()}</Slider.Root>
