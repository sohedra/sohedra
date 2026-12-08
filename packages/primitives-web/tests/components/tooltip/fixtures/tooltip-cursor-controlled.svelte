<!--
  A 300×40 trigger (`delay={0}`) tracking the cursor along x, with a 40×20 popup below it, whose
  `open` the page holds and its "Open" and "Close" buttons set, which the demo can't lay out;
  `keepMounted` keeps the popup mounted while closed.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";

	let { keepMounted = false }: { keepMounted?: boolean } = $props();

	let open = $state(false);
</script>

<div style="padding-top: 100px; padding-left: 40px">
	<button type="button" onclick={() => (open = true)}>Open</button>
	<button type="button" onclick={() => (open = false)}>Close</button>
	<Tooltip.Root bind:open trackCursorAxis="x">
		<Tooltip.Trigger delay={0} style="width: 300px; height: 40px">Trigger</Tooltip.Trigger>
		<Tooltip.Portal {keepMounted}>
			<Tooltip.Positioner data-testid="positioner" side="bottom">
				<Tooltip.Popup style="width: 40px; height: 20px">Tooltip</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</div>
