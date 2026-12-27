<!-- An open popover around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { Popover } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Popover.Root {...root}>
	{#if place === "root"}
		{@render part()}
	{:else}
		<Popover.Trigger position="absolute" left={12} top={3}><text>trigger</text></Popover.Trigger>
		<Popover.Portal>
			{#if place === "portal"}
				{@render part()}
			{:else}
				<Popover.Positioner sideOffset={3}>
					{#if place === "positioner"}
						{@render part()}
					{:else}
						<Popover.Popup>{@render part()}</Popover.Popup>
					{/if}
				</Popover.Positioner>
			{/if}
		</Popover.Portal>
	{/if}
</Popover.Root>
