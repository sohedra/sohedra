<!-- An open tooltip around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { Tooltip } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Tooltip.Root {...root}>
	{#if place === "root"}
		{@render part()}
	{:else}
		<Tooltip.Trigger position="absolute" left={12} top={3}><text>trigger</text></Tooltip.Trigger>
		<Tooltip.Portal>
			{#if place === "portal"}
				{@render part()}
			{:else}
				<Tooltip.Positioner sideOffset={3}>
					{#if place === "positioner"}
						{@render part()}
					{:else}
						<Tooltip.Popup>{@render part()}</Tooltip.Popup>
					{/if}
				</Tooltip.Positioner>
			{/if}
		</Tooltip.Portal>
	{/if}
</Tooltip.Root>
