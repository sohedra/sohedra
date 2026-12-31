<script lang="ts">
	import { ScrollArea } from "@sohedra/primitives-lynx/scroll-area";

	const row = "padding: 12px; border-bottom: 1px solid #e5e5e5";
	const chip = "margin-right: 8px; padding: 12px 20px; background-color: #f5f5f5";
</script>

{#snippet edges(state: ScrollArea.Root.State)}
	<text>
		{[
			state.scrolling && "scrolling",
			(state.overflowYStart || state.overflowXStart) && "more before",
			(state.overflowYEnd || state.overflowXEnd) && "more after",
		]
			.filter(Boolean)
			.join(", ") || "all shown"}
	</text>
{/snippet}

<ScrollArea.Root style="margin-bottom: 24px">
	{#snippet children({ state })}
		{@render edges(state)}
		<ScrollArea.Viewport style="height: 220px; border: 1px solid #a3a3a3">
			<ScrollArea.Content>
				{#each { length: 20 }, index (index)}<text style={row}>Message {index + 1}</text>{/each}
			</ScrollArea.Content>
		</ScrollArea.Viewport>
	{/snippet}
</ScrollArea.Root>
<ScrollArea.Root>
	{#snippet children({ state })}
		{@render edges(state)}
		<ScrollArea.Viewport scroll-orientation="horizontal" style="height: 60px; width: 100%">
			<ScrollArea.Content style="display: flex; flex-direction: row">
				{#each { length: 9 }, index (index)}<text style={chip}>Tag {index + 1}</text>{/each}
			</ScrollArea.Content>
		</ScrollArea.Viewport>
	{/snippet}
</ScrollArea.Root>
