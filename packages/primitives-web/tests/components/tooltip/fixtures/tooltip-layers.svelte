<!--
  An open Tooltip and a Popover beside it, opened later through its binding, which the demo cannot
  do: it has one popup. The popover's popup holds a button to press inside it.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import { Tooltip } from "#lib/components/tooltip/index.js";

	let { popoverOpen = $bindable(false) }: { popoverOpen?: boolean } = $props();
</script>

<Tooltip.Root defaultOpen>
	<Tooltip.Trigger>Hint</Tooltip.Trigger>
	<Tooltip.Portal>
		<Tooltip.Positioner>
			<Tooltip.Popup data-testid="tooltip">Tooltip</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
<Popover.Root bind:open={popoverOpen}>
	<Popover.Trigger>Details</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popover">
				<button type="button">Inside</button>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
