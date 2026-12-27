<!--
  Twelve rows in a scroll area of four, a text that leaves three of them once pressed, and the state its
  Root hands its children.
-->
<script lang="ts">
	import { ScrollArea, type ScrollAreaRootProps } from "../../../../src/index.js";

	let root: ScrollAreaRootProps = $props();
	let rows = $state(12);
</script>

<ScrollArea.Root id="root" {...root}>
	{#snippet children({ state })}
		<ScrollArea.Viewport id="viewport" height={4}>
			<ScrollArea.Content id="content">
				{#each { length: rows }, row (row)}<text>line {row}</text>{/each}
			</ScrollArea.Content>
		</ScrollArea.Viewport>
		<text id="more" onMouseDown={() => (rows = 3)}>Fewer</text>
		<text id="state"
			>{Object.entries(state)
				.filter(([name, isOn]) => isOn && name !== "cornerHidden")
				.map(([name]) => name)
				.join(" ") || "nothing"}</text
		>
	{/snippet}
</ScrollArea.Root>
