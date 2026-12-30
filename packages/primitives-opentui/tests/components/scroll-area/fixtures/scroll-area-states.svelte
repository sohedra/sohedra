<script lang="ts">
	import { ScrollArea, type ScrollAreaRootState } from "../../../../src/index.js";

	let {
		told,
		width = 4,
	}: {
		log?: string[];
		/** By part: the state it was given last. */
		told: Record<string, ScrollAreaRootState>;
		width?: number;
	} = $props();

	function tell(part: string, state: ScrollAreaRootState) {
		told[part] = { ...state };
		return "";
	}
</script>

<ScrollArea.Root width={10}>
	{#snippet children({ state })}
		<text>{tell("Root", state)}</text>
		<ScrollArea.Viewport id="viewport" height={4} scrollX>
			{#snippet children({ state: view })}
				<text>{tell("Viewport", view)}</text>
				<ScrollArea.Content height={12} {width}>
					{#snippet children({ state: inside })}
						<text>{tell("Content", inside)}</text>
					{/snippet}
				</ScrollArea.Content>
			{/snippet}
		</ScrollArea.Viewport>
	{/snippet}
</ScrollArea.Root>
