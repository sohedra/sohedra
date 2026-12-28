<!-- An open select around a part of its own, in the part that `in` names, or a filterable one. -->
<script lang="ts">
	import { Select } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, isInput = false, ...root } = $derived(stateProps);
</script>

{#snippet popup()}
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				{#if !isInput}<Select.Input />{/if}
				{@render part()}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
{/snippet}

{#if place === "filter"}
	<Select.FilterProvider defaultValue="something">
		<Select.Root {...root}>{@render popup()}</Select.Root>
	</Select.FilterProvider>
{:else}
	<Select.Root {...root}>
		{#if place === "root"}
			{@render part()}
		{:else if place === "item"}
			<Select.Item value="one">{@render part()}</Select.Item>
		{:else if place === "group"}
			<Select.Group>{@render part()}</Select.Group>
		{:else}
			<Select.Portal>
				{#if place === "portal"}
					{@render part()}
				{:else}
					<Select.Positioner>{@render part()}</Select.Positioner>
				{/if}
			</Select.Portal>
		{/if}
	</Select.Root>
{/if}
