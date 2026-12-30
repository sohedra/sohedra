<!-- An open dialog around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { Dialog } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Dialog.Root {...root}>
	{#if place === "root"}
		{@render part()}
	{:else}
		<Dialog.Portal>
			{#if place === "portal"}
				{@render part()}
			{:else}
				<Dialog.Popup>{@render part()}</Dialog.Popup>
			{/if}
		</Dialog.Portal>
	{/if}
</Dialog.Root>
