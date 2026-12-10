<!--
  A default-open Root on a handle whose detached trigger moves to another place after the first commit, which the demo can't do.
  An initially open handle-backed Root with its parts, then its detached trigger.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipHandle, TooltipRootProps } from "#lib/components/tooltip/tooltip-types.js";

	let {
		handle,
		onOpenChange,
	}: { handle: TooltipHandle; onOpenChange?: TooltipRootProps["onOpenChange"] } = $props();
</script>

<Tooltip.Root {handle} defaultOpen defaultTriggerId="trigger" {onOpenChange}>
	<Tooltip.Portal>
		<Tooltip.Positioner>
			<Tooltip.Popup data-testid="default-open-content">Content</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
<Tooltip.Trigger {handle} id="trigger">Trigger</Tooltip.Trigger>
