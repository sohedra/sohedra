<!--
  A hoverable tooltip whose popup sits right below its trigger, both 120×40, and a button outside
  them, which the demo can't place: the trip between them is measured.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";

	let { disableHoverablePopup }: { disableHoverablePopup?: boolean } = $props();
</script>

<div style="padding-top: 100px; padding-left: 100px">
	<Tooltip.Root {disableHoverablePopup}>
		<Tooltip.Trigger delay={0} closeDelay={0} style="width: 120px; height: 40px">
			Trigger
		</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Positioner data-testid="positioner" side="bottom" sideOffset={0}>
				<Tooltip.Popup data-testid="popup" style="width: 120px; height: 40px">
					Content
				</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
	<button type="button">Outside</button>
</div>
