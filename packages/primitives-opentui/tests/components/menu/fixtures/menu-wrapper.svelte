<script lang="ts">
	import { Menu, type MenuRootProps } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	// Boundary: a case gives the props of a menu, where the part goes and what the menu filters by.
	const {
		in: place,
		filters,
		query,
		hasInput,
		...root
	} = $derived(
		stateProps as MenuRootProps & {
			in?: string;
			filters?: boolean;
			query?: string;
			hasInput?: boolean;
		},
	);
</script>

{#snippet menu()}
	<Menu.Root {...root}>
		{#if place === "root"}
			{@render part()}
		{:else}
			<Menu.Trigger position="absolute" left={12} top={3}><text>Menu</text></Menu.Trigger>
			<Menu.Portal>
				{#if place === "portal"}
					{@render part()}
				{:else}
					<Menu.Positioner sideOffset={2}>
						{#if place === "positioner"}
							{@render part()}
						{:else}
							<Menu.Popup>
								{#if hasInput}<Menu.Input width={4} />{/if}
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
{/snippet}

{#if filters}
	<Menu.FilterProvider defaultValue={query}>{@render menu()}</Menu.FilterProvider>
{:else}
	{@render menu()}
{/if}
