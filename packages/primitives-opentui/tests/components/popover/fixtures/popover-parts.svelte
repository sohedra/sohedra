<!--
  A Popover with every part: two triggers with payloads, a Backdrop (`backdrop`), and a Popup with
  an Arrow, a Title, a Description, a Viewport and two Close parts, one disabled. Each change is
  logged as `<open>:<reason>`, each content the Viewport creates as `content:<payload>`.
-->
<script lang="ts">
	import { untrack } from "svelte";

	import { Popover } from "../../../../src/index.js";
	import PopoverIds from "./popover-ids.svelte";

	let {
		changes = [],
		backdrop = false,
	}: {
		changes?: string[];
		backdrop?: boolean;
	} = $props();
</script>

<box width="100%" height="100%">
	<Popover.Root onOpenChange={(next, details) => changes.push(`${next}:${details.reason}`)}>
		{#snippet children({ payload })}
			<Popover.Trigger payload="a" position="absolute" left={4} top={1}
				><text>A</text></Popover.Trigger
			>
			<Popover.Trigger payload="b" position="absolute" left={20} top={1}
				><text>B</text></Popover.Trigger
			>
			<Popover.Portal>
				{#if backdrop}
					<Popover.Backdrop>
						{#snippet children({ state })}<text>{`backdrop:${state.open}`}</text>{/snippet}
					</Popover.Backdrop>
				{/if}
				<Popover.Positioner sideOffset={1} arrowPadding={0} collisionPadding={0}>
					<Popover.Popup>
						<Popover.Arrow>
							{#snippet children({ state })}<text>{state.side === "bottom" ? "^" : "v"}</text
								>{/snippet}
						</Popover.Arrow>
						<Popover.Title id="title"><text>Title</text></Popover.Title>
						<Popover.Description><text>Text</text></Popover.Description>
						<Popover.Viewport>
							{#snippet children({ state })}
								<text {@attach () => untrack(() => void changes.push(`content:${payload}`))}
									>{`${payload}:${state.transitioning}:${state.activationDirection}`}</text
								>
							{/snippet}
						</Popover.Viewport>
						<Popover.Close id="close"><text>Close</text></Popover.Close>
						<Popover.Close id="close-off" disabled><text>Off</text></Popover.Close>
						<PopoverIds />
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		{/snippet}
	</Popover.Root>
	<box position="absolute" left={0} top={9}><text>outside</text></box>
</box>
