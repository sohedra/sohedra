<!-- An open menu around a part of its own, in the part that `in` names, or a filterable one. -->
<script lang="ts">
	import { Menu } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, isInput = false, ...root } = $derived(stateProps);
</script>

{#if place === "filter"}
	<Menu.FilterProvider defaultValue="something">
		<Menu.Root {...root}>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						{#if !isInput}<Menu.Input />{/if}
						{@render part()}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
{:else}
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
							<Menu.Popup>
								{#if place === "group"}
									<Menu.Group>{@render part()}</Menu.Group>
								{:else}
									{@render part()}
								{/if}
							</Menu.Popup>
						{/if}
					</Menu.Positioner>
				{/if}
			</Menu.Portal>
		{/if}
	</Menu.Root>
{/if}
