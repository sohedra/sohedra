<!-- A provider, or a toast in one, around a part of its own. -->
<script lang="ts">
	import { Toast } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();

	const toast = { id: "toast", type: "success" };
</script>

<Toast.Provider>
	{#if stateProps["in"] === "provider"}
		{@render part()}
	{:else if stateProps["in"] === "positioner"}
		<Toast.Positioner {toast}>{@render part()}</Toast.Positioner>
	{:else}
		<Toast.Root {toast}>{@render part()}</Toast.Root>
	{/if}
</Toast.Provider>
