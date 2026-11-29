<!--
  An open Root with a part outside the one it must be placed within, which the demo never renders:
  `variant` picks a Popup or a Viewport without a Positioner, or a Positioner without a Portal;
  "children" is a popup holding "Content".
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";

	let {
		variant,
	}: {
		variant:
			| "children"
			| "popup-without-positioner"
			| "viewport-without-positioner"
			| "positioner-without-portal";
	} = $props();
</script>

<PreviewCard.Root open>
	{#if variant === "children"}
		<PreviewCard.Portal>
			<PreviewCard.Positioner>
				<PreviewCard.Popup>Content</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	{:else if variant === "popup-without-positioner"}
		<PreviewCard.Portal>
			<PreviewCard.Popup />
		</PreviewCard.Portal>
	{:else if variant === "viewport-without-positioner"}
		<PreviewCard.Portal>
			<PreviewCard.Viewport />
		</PreviewCard.Portal>
	{:else}
		<PreviewCard.Positioner />
	{/if}
</PreviewCard.Root>
