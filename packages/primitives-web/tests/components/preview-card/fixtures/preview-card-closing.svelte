<!--
  An open PreviewCard whose popup takes 10 s to animate out, with a link inside it, which the demo
  cannot do: it has no exit animation.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
</script>

<PreviewCard.Root defaultOpen>
	<PreviewCard.Trigger href="#card">Card</PreviewCard.Trigger>
	<PreviewCard.Portal>
		<PreviewCard.Positioner data-testid="positioner">
			<PreviewCard.Popup class="closing-popup" data-testid="popup">
				<a href="#inside">Inside</a>
			</PreviewCard.Popup>
		</PreviewCard.Positioner>
	</PreviewCard.Portal>
</PreviewCard.Root>

<style>
	:global(.closing-popup[data-ending-style]) {
		opacity: 0;
		transition: opacity 10s linear;
	}
</style>
