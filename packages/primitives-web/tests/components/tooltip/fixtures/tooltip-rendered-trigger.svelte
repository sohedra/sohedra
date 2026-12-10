<!--
  A tooltip whose trigger renders, through its `render` snippet, a `<button>` with an id of its own
  (`custom-button`), which the demo's trigger can't carry.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
</script>

<Tooltip.Root>
	<Tooltip.Trigger delay={0} closeDelay={0}>
		Trigger
		{#snippet render({ props, children })}
			<button {...props} id="custom-button" data-testid="trigger" type="button"
				>{@render children?.()}</button
			>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Portal>
		<Tooltip.Positioner>
			<Tooltip.Popup data-testid="popup">Content</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
