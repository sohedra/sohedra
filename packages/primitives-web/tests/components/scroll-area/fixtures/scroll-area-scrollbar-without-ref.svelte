<!--
  A kept-mounted scrollbar rendered through a snippet that spreads only the named props, so the
  attachments (the scrollbar's ref) never reach the element: the demo's scrollbars keep them.
-->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";
</script>

<ScrollArea.Root>
	<ScrollArea.Viewport />
	<ScrollArea.Scrollbar data-testid="scrollbar" keepMounted>
		{#snippet render({ props })}
			<div {...Object.fromEntries(Object.entries(props))}></div>
		{/snippet}
	</ScrollArea.Scrollbar>
</ScrollArea.Root>
