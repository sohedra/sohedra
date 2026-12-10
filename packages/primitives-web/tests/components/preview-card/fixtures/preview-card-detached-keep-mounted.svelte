<!--
  A kept-mounted card on a handle with two detached triggers far apart, which the demo can't lay out.
  Two detached triggers and a handle-backed Root whose portal is kept mounted.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type { PreviewCardHandle } from "#lib/components/preview-card/preview-card-types.js";

	let { handle }: { handle: PreviewCardHandle } = $props();
</script>

<div style="margin: 50px">
	<PreviewCard.Trigger href="#" {handle} delay={0}>Trigger 1</PreviewCard.Trigger>
	<PreviewCard.Trigger href="#" {handle} delay={0}>Trigger 2</PreviewCard.Trigger>

	<PreviewCard.Root {handle}>
		<PreviewCard.Portal keepMounted>
			<PreviewCard.Positioner data-testid="positioner" side="bottom" align="start">
				<PreviewCard.Popup>Content</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
</div>
