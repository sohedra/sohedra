<!--
  A cursor-tracking tooltip on a handle with two detached triggers, which the demo can't combine.
  Two detached triggers and a Root that tracks the cursor on both axes.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipHandle } from "#lib/components/tooltip/tooltip-types.js";

	let { handle }: { handle: TooltipHandle } = $props();
</script>

<div>
	<Tooltip.Trigger {handle} id="trigger-1">Trigger 1</Tooltip.Trigger>
	<Tooltip.Trigger {handle} id="trigger-2">Trigger 2</Tooltip.Trigger>
	<Tooltip.Root {handle} trackCursorAxis="both">
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</div>
