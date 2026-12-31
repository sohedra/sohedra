<!--
  A card portalled into a container before it and anchored to its trigger inside a 300×120
  collision boundary, which the demo can't lay out.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let triggerRef: HTMLAnchorElement | null = $state(null);
	let portalContainer: HTMLDivElement | null = $state(null);
</script>

<div>
	<div bind:this={portalContainer} data-testid="portal-container"></div>
	<PreviewCard.Root>
		<PreviewCard.Trigger
			bind:ref={triggerRef}
			href="#"
			delay={0}
			data-testid="trigger"
			style="pointer-events: none"
		>
			Trigger
		</PreviewCard.Trigger>
		<PreviewCard.Portal keepMounted container={portalContainer}>
			<PreviewCard.Positioner
				anchor={triggerRef}
				collisionBoundary={{ x: 0, y: 0, width: 300, height: 120 }}
				collisionPadding={0}
				data-testid="positioner"
				side="bottom"
				sideOffset={5}
			>
				<PreviewCard.Popup style="width: 80px; height: 40px">Preview Content</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
</div>
