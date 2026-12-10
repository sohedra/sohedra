<!-- `count` scroll areas, each a Root and a Viewport. -->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	let { count = 1 }: { count?: number } = $props();
</script>

{#each { length: count }, index (index)}
	<ScrollArea.Root>
		<ScrollArea.Viewport data-testid="viewport" style="height: 50px">
			<div style="height: 200px">Content</div>
		</ScrollArea.Viewport>
	</ScrollArea.Root>
{/each}
