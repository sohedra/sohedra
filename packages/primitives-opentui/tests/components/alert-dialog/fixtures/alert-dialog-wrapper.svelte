<!-- An open dialog around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { AlertDialog } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<AlertDialog.Root {...root}>
	{#if place === "root"}
		{@render part()}
	{:else}
		<AlertDialog.Portal>
			{#if place === "portal"}
				{@render part()}
			{:else}
				<AlertDialog.Popup>{@render part()}</AlertDialog.Popup>
			{/if}
		</AlertDialog.Portal>
	{/if}
</AlertDialog.Root>
