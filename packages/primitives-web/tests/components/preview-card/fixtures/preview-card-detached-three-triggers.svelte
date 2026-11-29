<!--
  Three detached triggers on one handle, the third a bystander whose element the cases watch, which the demo's two triggers can't give.
  The "does not re-render inactive triggers" tree: three detached triggers (the third through a
  `render` snippet) and a Root on one handle.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type { PreviewCardHandle } from "#lib/components/preview-card/preview-card-types.js";

	let { handle }: { handle: PreviewCardHandle } = $props();
</script>

<div>
	<PreviewCard.Trigger {handle} id="trigger-1" href="#" delay={0} closeDelay={0}
		>Trigger 1</PreviewCard.Trigger
	>
	<PreviewCard.Trigger {handle} id="trigger-2" href="#" delay={0} closeDelay={0}
		>Trigger 2</PreviewCard.Trigger
	>
	<PreviewCard.Trigger {handle} id="trigger-3">
		{#snippet render({ props, children })}
			<a {...props}>{@render children?.()}</a>
		{/snippet}
		Trigger 3
	</PreviewCard.Trigger>
	<PreviewCard.Root {handle}>
		<PreviewCard.Portal>
			<PreviewCard.Positioner>
				<PreviewCard.Popup data-testid="popup">Content</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
</div>
