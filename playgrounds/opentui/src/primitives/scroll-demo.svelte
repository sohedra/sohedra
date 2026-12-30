<script lang="ts">
	import { ScrollArea } from "@sohedra/primitives-opentui/scroll-area";
</script>

<ScrollArea.Root>
	{#snippet children({ state })}
		<text>{state.overflowYStart ? "▲ more" : ""}</text>
		<ScrollArea.Viewport height={6} width={24}>
			<ScrollArea.Content>
				{#each { length: 20 }, index (index)}<text>Message {index + 1}</text>{/each}
			</ScrollArea.Content>
		</ScrollArea.Viewport>
		<text>{state.overflowYEnd ? "▼ more" : ""}</text>
	{/snippet}
</ScrollArea.Root>
