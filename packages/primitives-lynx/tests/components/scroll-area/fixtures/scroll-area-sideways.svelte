<!-- A scroll area that scrolls sideways in a right-to-left text, and the state its Root hands on. -->
<script lang="ts">
	import { DirectionProvider, ScrollArea } from "../../../../src/index.js";
</script>

<DirectionProvider direction="rtl">
	<ScrollArea.Root>
		{#snippet children({ state })}
			<ScrollArea.Viewport data-testid="viewport" scroll-orientation="horizontal">
				<ScrollArea.Content><text>One long line</text></ScrollArea.Content>
			</ScrollArea.Viewport>
			<text data-testid="state"
				>{Object.entries(state)
					.filter(([name, isOn]) => isOn && name !== "cornerHidden")
					.map(([name]) => name)
					.join(" ") || "nothing"}</text
			>
		{/snippet}
	</ScrollArea.Root>
</DirectionProvider>
