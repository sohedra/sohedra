<!--
  A default-open Root on a handle whose detached trigger moves after the first commit, which the demo can't do.
  An initially open handle-backed Root with its parts, then its detached trigger.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type {
		PreviewCardHandle,
		PreviewCardRootProps,
	} from "#lib/components/preview-card/preview-card-types.js";

	let {
		handle,
		onOpenChange,
	}: { handle: PreviewCardHandle; onOpenChange?: PreviewCardRootProps["onOpenChange"] } = $props();
</script>

<PreviewCard.Root {handle} defaultOpen defaultTriggerId="trigger" {onOpenChange}>
	<PreviewCard.Portal>
		<PreviewCard.Positioner>
			<PreviewCard.Popup data-testid="default-open-content">Content</PreviewCard.Popup>
		</PreviewCard.Positioner>
	</PreviewCard.Portal>
</PreviewCard.Root>
<PreviewCard.Trigger {handle} id="trigger" href="#">Trigger</PreviewCard.Trigger>
