<!--
  A Content whose `render` snippet spreads the props but leaves out the attachments, which carry
  the ref (and the Content's resize observer): the demo's render snippet always keeps them.
-->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	/** The props without their attachments (symbol keys). */
	function withoutAttachments(props: object): Record<string, unknown> {
		return Object.fromEntries(Object.entries(props));
	}
</script>

<ScrollArea.Root>
	<ScrollArea.Viewport>
		<ScrollArea.Content data-testid="content">
			{#snippet render({ props })}
				<div {...withoutAttachments(props)}></div>
			{/snippet}
		</ScrollArea.Content>
	</ScrollArea.Viewport>
</ScrollArea.Root>
