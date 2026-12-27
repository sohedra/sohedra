<!-- A context menu around a part of its own. -->
<script lang="ts">
	import { ContextMenu } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<ContextMenu.Root {...stateProps}>{@render part()}</ContextMenu.Root>
