<!--
	A card whose popup holds another card, which the demo can't nest. `parentDefaultOpen` /
	`childDefaultOpen` are the Roots' `defaultOpen`; `outside` renders the "Outside" button before
	the parent.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let {
		parentDefaultOpen = false,
		childDefaultOpen = false,
		outside = false,
	}: { parentDefaultOpen?: boolean; childDefaultOpen?: boolean; outside?: boolean } = $props();
</script>

<div>
	{#if outside}
		<button type="button" data-testid="outside">Outside</button>
	{/if}

	<PreviewCard.Root defaultOpen={parentDefaultOpen}>
		<PreviewCard.Trigger href="#" data-testid="parent-trigger">Parent</PreviewCard.Trigger>
		<PreviewCard.Portal>
			<PreviewCard.Positioner data-testid="parent-positioner">
				<PreviewCard.Popup data-testid="parent-popup">
					<div>Parent content</div>
					<PreviewCard.Root defaultOpen={childDefaultOpen}>
						<PreviewCard.Trigger href="#" data-testid="child-trigger">Child</PreviewCard.Trigger>
						<PreviewCard.Portal>
							<PreviewCard.Positioner>
								<PreviewCard.Popup data-testid="child-popup">Child content</PreviewCard.Popup>
							</PreviewCard.Positioner>
						</PreviewCard.Portal>
					</PreviewCard.Root>
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
</div>
