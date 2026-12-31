<!--
  Two inline triggers of one controlled card and a "Switch" button that opens it for the second,
  which the demo can't give. `open` and `triggerId` follow each change.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type { PreviewCardRootChangeEventDetails } from "#lib/components/preview-card/preview-card-types.js";

	let open = $state(false);
	let triggerId: string | null = $state(null);

	function onOpenChange(_nextOpen: boolean, eventDetails: PreviewCardRootChangeEventDetails) {
		triggerId = eventDetails.trigger?.id ?? null;
	}
</script>

<div>
	<PreviewCard.Root bind:open {triggerId} {onOpenChange}>
		<PreviewCard.Trigger
			href="#"
			id="trigger-1"
			data-testid="trigger-1"
			delay={0}
			style="display: inline; pointer-events: none"
		>
			Trigger 1
		</PreviewCard.Trigger>
		<PreviewCard.Trigger
			href="#"
			id="trigger-2"
			data-testid="trigger-2"
			delay={0}
			style="display: inline; pointer-events: none"
		>
			Trigger 2
		</PreviewCard.Trigger>
		<PreviewCard.Portal>
			<PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5}>
				<PreviewCard.Popup style="width: 80px; height: 40px">Preview Content</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	</PreviewCard.Root>

	<button
		type="button"
		onclick={() => {
			open = true;
			triggerId = "trigger-2";
		}}
	>
		Switch
	</button>
</div>
