<!-- A radio, in its group, around a part of its own. -->
<script lang="ts">
	import { Radio, RadioGroup } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<RadioGroup {...stateProps}><Radio.Root value="one">{@render part()}</Radio.Root></RadioGroup>
