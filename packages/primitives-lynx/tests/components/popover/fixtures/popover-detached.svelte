<!--
  Two triggers outside the popover they open, through a handle, and the popover, which shows the
  payload of the trigger that opened it and logs its changes. With `keeps`, a close keeps the popup
  mounted until `unmount()`, which `unmountNow` calls.
-->
<script module lang="ts">
	import { Popover } from "../../../../src/index.js";

	const handle = Popover.createHandle<string>();
</script>

<script lang="ts">
	let {
		changes = [],
		keeps = false,
		unmountNow = false,
	}: { changes?: string[]; keeps?: boolean; unmountNow?: boolean } = $props();

	let root: { unmount(): void } | undefined = $state();
	// The test asks for the unmount.
	$effect(() => {
		if (unmountNow) root?.unmount();
	});
</script>

<scroll-view>
	<Popover.Trigger data-testid="one" {handle} payload="first"><text>One</text></Popover.Trigger>
	<Popover.Trigger data-testid="two" {handle} payload="second"><text>Two</text></Popover.Trigger>
	<Popover.Root
		bind:this={root}
		{handle}
		onOpenChange={(open, details) => {
			changes.push(`${open} ${details.reason}`);
			if (keeps) details.preventUnmountOnClose();
		}}
	>
		{#snippet children({ payload })}
			<Popover.Portal>
				<Popover.Positioner>
					<Popover.Popup data-testid="popup"><text>{payload}</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		{/snippet}
	</Popover.Root>
</scroll-view>
