<!-- A fieldset around a part of its own. -->
<script lang="ts">
	import { Fieldset } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Fieldset.Root {...stateProps}>{@render part()}</Fieldset.Root>
