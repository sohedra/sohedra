<!-- An open select around a part of its own, in the part that `in` names. -->
<script lang="ts">
	import { Select } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
	const { in: place, ...root } = $derived(stateProps);
</script>

<Select.Root {...root}>
	{#if place === "root"}
		{@render part()}
	{:else if place === "item"}
		<Select.Item value="one">{@render part()}</Select.Item>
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
