<script lang="ts">
	import { ScrollArea } from "../../../../src/index.js";
</script>

<ScrollArea.Root data-testid="outer">
	<ScrollArea.Viewport data-testid="outer-viewport">
		<ScrollArea.Content>
			<ScrollArea.Root data-testid="inner">
				<ScrollArea.Viewport data-testid="inner-viewport">
					<ScrollArea.Content><text data-testid="row">One row</text></ScrollArea.Content>
				</ScrollArea.Viewport>
			</ScrollArea.Root>
		</ScrollArea.Content>
	</ScrollArea.Viewport>
</ScrollArea.Root>
