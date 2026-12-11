<!--
  A Popover over a screen-wide box, so every press lands on a box; the props add a nested popover,
  a second one held open, and an inset. Each change is logged as `<name>:<open>:<reason>`.
-->
<script lang="ts">
	import type { Side } from "@sohedra/primitives-core/foundation/position";

	import { Popover } from "../../../../src/index.js";

	let {
		open = $bindable(),
		changes = [],
		side,
		keepMounted,
		nested = false,
		other = false,
		inset = 0,
		triggerLeft = 10,
		triggerTop = 2,
	}: {
		open?: boolean;
		changes?: string[];
		side?: Side;
		keepMounted?: boolean;
		nested?: boolean;
		other?: boolean;
		inset?: number;
		triggerLeft?: number;
		triggerTop?: number;
	} = $props();
</script>

<box width="100%" height="100%" {...{ marginLeft: inset, marginTop: inset }}>
	<Popover.Root
		bind:open
		onOpenChange={(next, details) => changes.push(`outer:${next}:${details.reason}`)}
	>
		<Popover.Trigger id="demo-trigger" position="absolute" left={triggerLeft} top={triggerTop}>
			{#snippet children({ state })}
				<text>{state.open ? "[Open]" : "Open"}</text>
			{/snippet}
		</Popover.Trigger>
		<Popover.Trigger position="absolute" left={0} top={0} disabled>
			<text>Off</text>
		</Popover.Trigger>
		<Popover.Portal {keepMounted}>
			<Popover.Positioner {side} collisionPadding={0}>
				<Popover.Popup flexDirection="row">
					{#snippet children({ state })}
						<text>{`pop:${state.side}`}</text>
						{#if nested}
							<Popover.Root
								onOpenChange={(next, details) => changes.push(`inner:${next}:${details.reason}`)}
							>
								<Popover.Trigger><text>+</text></Popover.Trigger>
								<Popover.Portal>
									<Popover.Positioner side="right" collisionPadding={0}>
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
				<Popover.Positioner side="right" collisionPadding={0}>
					<Popover.Popup><text>other</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{/if}
	<box position="absolute" left={0} top={6}><text>outside</text></box>
</box>
