<!--
  Three detached triggers on one handle, the third a bystander whose element the cases watch, which the demo's two triggers can't give.
  The tree of "does not re-render inactive triggers": three detached triggers (the third through
  a `render` snippet) and a Root on one handle.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipHandle } from "#lib/components/tooltip/tooltip-types.js";

	let { handle }: { handle: TooltipHandle } = $props();
</script>

<div>
	<Tooltip.Trigger {handle} id="trigger-1" delay={0} closeDelay={0}>Trigger 1</Tooltip.Trigger>
	<Tooltip.Trigger {handle} id="trigger-2" delay={0} closeDelay={0}>Trigger 2</Tooltip.Trigger>
	<Tooltip.Trigger {handle} id="trigger-3">
		{#snippet render({ props, children })}
			<button {...props}>{@render children?.()}</button>
		{/snippet}
		Trigger 3
	</Tooltip.Trigger>
	<Tooltip.Root {handle}>
		<Tooltip.Portal>
			<Tooltip.Positioner>
				<Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
</div>
