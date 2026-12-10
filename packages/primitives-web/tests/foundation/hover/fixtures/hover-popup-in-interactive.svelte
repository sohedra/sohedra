<!--
  A PreviewCard inside a focusable element that says it opens a popup, its Portal placing the popup
  in that element: the demo renders nothing around the card. The popup holds text, a button, and
  text that says it opens a popup but takes no press.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let wrapper: HTMLElement | null = $state(null);
</script>

<div bind:this={wrapper} tabindex="0" role="button" aria-haspopup="dialog">
	<PreviewCard.Root>
		<PreviewCard.Trigger data-testid="trigger" delay={0} closeDelay={100}
			>Toggle</PreviewCard.Trigger
		>
		<PreviewCard.Portal container={wrapper ?? undefined}>
			<PreviewCard.Positioner data-testid="positioner">
				<PreviewCard.Popup data-testid="popup">
					<span data-testid="content">Content</span>
					<button type="button" data-testid="action">Action</button>
					<span data-testid="labelled" aria-haspopup="menu">More</span>
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>
</div>
