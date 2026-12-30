<!--
  A Popover over a screen-wide box, so every press lands on a box; the props add a nested popover,
  a second one held open, and an inset. Each change is logged as `<name>:<open>:<reason>`.
-->
<script lang="ts">
	import type { Side } from "@sohedra/primitives-core/foundation/position";

	import { Button, Popover } from "../../../../src/index.js";

	let {
		open = $bindable(),
		changes = [],
		side,
		keepMounted,
		nested = false,
		letsEscapeOn = false,
		other = false,
		removes = false,
		inset = 0,
		triggerLeft = 10,
		triggerTop = 2,
	}: {
		open?: boolean;
		changes?: string[];
		side?: Side;
		keepMounted?: boolean;
		nested?: boolean;
		/** Whether the nested popover lets the Escape that closes it go on. */
		letsEscapeOn?: boolean;
		other?: boolean;
		/** Whether a button in the popup removes the trigger. */
		removes?: boolean;
		inset?: number;
		triggerLeft?: number;
		triggerTop?: number;
	} = $props();

	let isRemoved = $state(false);
</script>

<box width="100%" height="100%" {...{ marginLeft: inset, marginTop: inset }}>
	<Popover.Root
		bind:open
		onOpenChange={(next, details) => changes.push(`outer:${next}:${details.reason}`)}
	>
		{#if !isRemoved}
			<Popover.Trigger id="demo-trigger" position="absolute" left={triggerLeft} top={triggerTop}>
				{#snippet children({ state })}
					<text>{state.open ? "[Open]" : "Open"}</text>
				{/snippet}
			</Popover.Trigger>
		{/if}
		<Popover.Trigger position="absolute" left={0} top={0} disabled>
			<text>Off</text>
		</Popover.Trigger>
		<Popover.Portal {keepMounted}>
			<Popover.Positioner {side}>
				<Popover.Popup flexDirection="row">
					{#snippet children({ state })}
						<text>{`pop:${state.side}`}</text>
						{#if removes}
							<Button id="remove" onPress={() => (isRemoved = true)}><text>-</text></Button>
						{/if}
						{#if nested}
							<Popover.Root
								onOpenChange={(next, details) => {
									changes.push(`inner:${next}:${details.reason}`);
									if (letsEscapeOn) {
										details.allowPropagation();
									}
								}}
							>
								<Popover.Trigger><text>+</text></Popover.Trigger>
								<Popover.Portal>
									<Popover.Positioner side="right">
										<Popover.Popup><text>inner</text></Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
						{/if}
					{/snippet}
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
	{#if other}
		<Popover.Root
			defaultOpen
			onOpenChange={(next, details) => {
				changes.push(`other:${next}:${details.reason}`);
				details.cancel();
			}}
		>
			<Popover.Trigger position="absolute" left={0} top={4}><text>Other</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="right">
					<Popover.Popup><text>other</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{/if}
	<box position="absolute" left={0} top={6}><text>outside</text></box>
</box>
