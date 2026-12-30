<!-- An open drawer around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { Drawer } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Drawer.Provider>
	<Drawer.Root {...root}>
		{#if place === "root"}
			{@render part()}
		{:else}
			<Drawer.Portal>
				{#if place === "portal"}
					{@render part()}
				{:else}
					<Drawer.Popup>{@render part()}</Drawer.Popup>
				{/if}
			</Drawer.Portal>
		{/if}
	</Drawer.Root>
</Drawer.Provider>
