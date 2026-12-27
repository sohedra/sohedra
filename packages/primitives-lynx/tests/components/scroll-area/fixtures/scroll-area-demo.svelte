<!-- Twelve rows in a scroll area, and the state its Root hands its children. -->
<script lang="ts">
	import { ScrollArea, type ScrollAreaRootProps } from "../../../../src/index.js";

	let { rows = 12, ...root }: { rows?: number } & ScrollAreaRootProps = $props();
</script>

<ScrollArea.Root data-testid="root" {...root}>
	{#snippet children({ state })}
		<ScrollArea.Viewport data-testid="viewport">
			<ScrollArea.Content data-testid="content">
				{#each { length: rows }, row (row)}<text>line {row}</text>{/each}
			</ScrollArea.Content>
		</ScrollArea.Viewport>
		<text data-testid="state"
			>{Object.entries(state)
				.filter(([name, isOn]) => isOn && name !== "cornerHidden")
				.map(([name]) => name)
				.join(" ") || "nothing"}</text
		>
	{/snippet}
</ScrollArea.Root>
