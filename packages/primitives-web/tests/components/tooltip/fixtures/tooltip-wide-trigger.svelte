<!--
  A 300×40 trigger (`delay={100}`) with a 40×20 popup below it in a padded wrapper, which the demo
  can't lay out: the cursor-tracking cases measure where along the trigger the popup sits.
  `disableButton` adds a button that turns `trackCursorAxis` off.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipTrackCursorAxis } from "#lib/components/tooltip/tooltip-types.js";

	let {
		trackCursorAxis = $bindable("x"),
		disableButton = false,
	}: { trackCursorAxis?: TooltipTrackCursorAxis; disableButton?: boolean } = $props();
</script>

<div style="padding-top: 100px; padding-left: 40px">
	{#if disableButton}
		<button type="button" onclick={() => (trackCursorAxis = "none")}>Disable tracking</button>
	{/if}
	<Tooltip.Root {trackCursorAxis}>
		<Tooltip.Trigger delay={100} style="width: 300px; height: 40px">Trigger</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Positioner data-testid="positioner" side="bottom">
				<Tooltip.Popup style="width: 40px; height: 20px">Tooltip</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</div>
