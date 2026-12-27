<!-- An open menu around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { Menu } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Menu.Root {...root}>
	{#if place === "root"}
		{@render part()}
	{:else}
		<Menu.Portal>
			{#if place === "portal"}
				{@render part()}
			{:else}
				<Menu.Positioner>
					{#if place === "positioner"}
						{@render part()}
					{:else}
						<Menu.Popup>{@render part()}</Menu.Popup>
					{/if}
				</Menu.Positioner>
			{/if}
		</Menu.Portal>
	{/if}
</Menu.Root>
