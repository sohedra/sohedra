<!--
  A detached trigger, buttons that open and close the tooltip through its handle, and a Root that
  unmounts and mounts again open, which the demo can't do: its Root always stays. The first close
  calls `preventUnmountOnClose()`.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";

	const tooltip = Tooltip.createHandle();
	let showRoot = $state(true);
	let remountOpen = $state(false);
	let preventNextUnmount = true;
</script>

<Tooltip.Trigger handle={tooltip} id="trigger" delay={0}>Toggle</Tooltip.Trigger>
<button type="button" onclick={() => tooltip.open("trigger")}>Open tooltip</button>
<button type="button" onclick={() => tooltip.close()}>Close tooltip</button>
<button type="button" onclick={() => (showRoot = false)}>Unmount root</button>
<button
	type="button"
	onclick={() => {
		remountOpen = true;
		showRoot = true;
	}}
>
	Remount open
</button>
{#if showRoot}
	<Tooltip.Root
		handle={tooltip}
		defaultOpen={remountOpen}
		defaultTriggerId="trigger"
		onOpenChange={(open, details) => {
			if (!open && preventNextUnmount) {
				preventNextUnmount = false;
				details.preventUnmountOnClose();
			}
		}}
	>
		<Tooltip.Portal>
			<Tooltip.Positioner data-testid="positioner">
				<Tooltip.Popup>Content</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	</Tooltip.Root>
{/if}
