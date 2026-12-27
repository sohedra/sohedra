<!--
  Two triggers outside the popover they open, through a handle, and the popover, which shows the
  payload of the trigger that opened it and logs its changes. With `keeps`, a close keeps the popup
  mounted until `unmount()`, which a press on the last row calls.
-->
<script module lang="ts">
	import { Popover } from "../../../../src/index.js";

	const handle = Popover.createHandle<string>();
</script>

<script lang="ts">
	let { changes = [], keeps = false }: { changes?: string[]; keeps?: boolean } = $props();

	let root: { unmount(): void } | undefined = $state();
</script>

<box width="100%" height="100%" flexDirection="column" alignItems="flex-start">
	<Popover.Trigger {handle} payload="first"><text>One</text></Popover.Trigger>
	<Popover.Trigger {handle} payload="second"><text>Two</text></Popover.Trigger>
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
				<Popover.Positioner side="right" sideOffset={2}>
					<Popover.Popup>
						{#snippet children({ state })}<text
								>{payload}{state.instant === "trigger-change" ? " moved" : ""}</text
							>{/snippet}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		{/snippet}
	</Popover.Root>
	<box position="absolute" top={6} onMouseDown={() => root?.unmount()}><text>unmount</text></box>
</box>
