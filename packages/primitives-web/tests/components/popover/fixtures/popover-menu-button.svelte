<!--
  A non-modal Popover opening on hover with no delays, whose popup holds a "More" button that opens
  a menu (`aria-haspopup`), which the demo's text content can't hold.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
</script>

<Popover.Root modal={false}>
	<Popover.Trigger openOnHover delay={0} closeDelay={0}>Toggle</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner data-testid="positioner">
			<Popover.Popup data-testid="popup">
				<button type="button" aria-haspopup="menu">More</button>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
