<!-- An open select around a part of its own, in the part that `in` names; `filters` puts it in a FilterProvider. -->
<script lang="ts">
	import { Select } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, filters = false, query = "", ...root } = $derived(stateProps);
</script>

{#snippet inPositioner()}
	{#if place === "positioner"}
		{@render part()}
	{:else}
		<Select.Popup>
			{#if place === "group"}
				<Select.Group>{@render part()}</Select.Group>
			{:else}
				{@render part()}
			{/if}
		</Select.Popup>
	{/if}
{/snippet}

{#snippet select()}
	<Select.Root {...root}>
		{#if place === "root"}
			{@render part()}
		{:else if place === "item"}
			<Select.Item value="one">{@render part()}</Select.Item>
		{:else}
			<Select.Trigger position="absolute" left={12} top={3}><text>trigger</text></Select.Trigger>
			<Select.Portal>
				{#if place === "portal"}
					{@render part()}
				{:else}
					<Select.Positioner sideOffset={2}>{@render inPositioner()}</Select.Positioner>
				{/if}
			</Select.Portal>
		{/if}
	</Select.Root>
{/snippet}

{#if filters}
	<Select.FilterProvider defaultValue={String(query)}>{@render select()}</Select.FilterProvider>
{:else}
	{@render select()}
{/if}
