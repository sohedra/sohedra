<!-- A Switch.Root around a Switch.Thumb, checked by the state's props. -->
<script lang="ts">
	import { Switch } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: thumb, stateProps }: ConformanceWrapperProps = $props();
</script>

<Switch.Root {...stateProps}>{@render thumb()}</Switch.Root>
