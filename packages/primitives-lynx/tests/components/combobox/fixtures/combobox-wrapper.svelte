<!-- An open combobox around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { Combobox } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Combobox.Root {...root}>
	{#if place === "root"}
		{@render part()}
	{:else if place === "item"}
		<Combobox.Item value="one">{@render part()}</Combobox.Item>
	{:else if place === "chips"}
		<Combobox.Chips>{@render part()}</Combobox.Chips>
	{:else if place === "chip"}
		<Combobox.Chips><Combobox.Chip>{@render part()}</Combobox.Chip></Combobox.Chips>
	{:else if place === "group"}
		<Combobox.Group>{@render part()}</Combobox.Group>
	{:else}
		<Combobox.Portal>
			{#if place === "portal"}
				{@render part()}
			{:else}
				<Combobox.Positioner>{@render part()}</Combobox.Positioner>
			{/if}
		</Combobox.Portal>
	{/if}
</Combobox.Root>
