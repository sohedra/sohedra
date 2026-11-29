<!--
	An open PreviewCard (a `lite` portal) whose popup holds a field, portalled into a container
	between two page fields, so Tab leaves the content for a page element and Shift+Tab returns.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let container: HTMLElement | undefined = $state();
</script>

<PreviewCard.Root defaultOpen>
	<PreviewCard.Trigger href="#trigger">Trigger</PreviewCard.Trigger>
	<input aria-label="Before" />
	<div
		{@attach (node) => {
			container = node;
		}}
	></div>
	<input aria-label="After" />
	{#if container}
		<PreviewCard.Portal {container}>
			<PreviewCard.Positioner>
				<PreviewCard.Popup>
					<input aria-label="Inside" data-testid="inside" />
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	{/if}
</PreviewCard.Root>
