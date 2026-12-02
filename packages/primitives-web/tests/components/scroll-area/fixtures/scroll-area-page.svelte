<!--
  A scroll area as a page renders it: content overflowing both ways (unless `overflow` is off),
  both scrollbars and the corner.
-->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	let { overflow = true }: { overflow?: boolean } = $props();
</script>

<ScrollArea.Root style="width: 200px; height: 120px">
	<ScrollArea.Viewport style="width: 100%; height: 100%">
		<ScrollArea.Content>
			<p style={overflow ? "width: 400px; height: 400px; margin: 0" : "margin: 0"}>
				A long list of release notes.
			</p>
		</ScrollArea.Content>
	</ScrollArea.Viewport>
	<ScrollArea.Scrollbar orientation="vertical"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
	<ScrollArea.Scrollbar orientation="horizontal"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
	<ScrollArea.Corner />
</ScrollArea.Root>
