<!--
  A popover whose parts show their state, with the props a test sets, an element to anchor it to,
  and an area outside it. `closeNow` closes it through Popover.Root's `close()`; `backdrop` adds a
  Backdrop. The Viewport logs each content it creates in `contents`.
-->
<script lang="ts">
	import type { LynxNode } from "@sohedra/lynx/elements";
	import type { Align } from "@sohedra/primitives-core/foundation/position";
	import { untrack } from "svelte";

	import { keepPage, keepScroll, Popover } from "../../../../src/index.js";
	import PopoverIds from "./popover-ids.svelte";

	let {
		keepMounted = false,
		disabled = false,
		sideOffset,
		align,
		disableAnchorTracking = false,
		anchored = false,
		closeNow = false,
		onOpenChange,
		backdrop = false,
		contents = [],
	}: {
		keepMounted?: boolean;
		disabled?: boolean;
		sideOffset?: number;
		align?: Align;
		disableAnchorTracking?: boolean;
		anchored?: boolean;
		closeNow?: boolean;
		onOpenChange?: (open: boolean, details: { reason: string }) => void;
		backdrop?: boolean;
		contents?: string[];
	} = $props();

	let root: Popover.Root.Actions | undefined = $state();
	let anchor: LynxNode | null = $state.raw(null);

	// Closes the popover through its Root once a test asks.
	$effect(() => {
		if (closeNow) root?.close();
	});
</script>

<scroll-view
	id="page"
	scroll-orientation="vertical"
	onlayoutchange={keepPage}
	onscroll={keepScroll}
	onscrollend={keepScroll}
>
	<Popover.Root bind:this={root} {onOpenChange}>
		{#snippet children({ payload })}
			<text id="payload">{payload ?? "none"}</text>
			<Popover.Trigger id="outer-trigger" payload="from the trigger" {disabled}>
				{#snippet children({ state })}
					<text id="trigger-state">{state.open ? "open" : "closed"}</text>
				{/snippet}
			</Popover.Trigger>
			<Popover.Trigger id="other-trigger" payload="from the other"
				><text>Other</text></Popover.Trigger
			>
			<Popover.Portal {keepMounted}>
				{#if backdrop}
					<Popover.Backdrop id="backdrop">
						{#snippet children({ state })}
							<text id="backdrop-state">{state.open ? "open" : "closed"}</text>
						{/snippet}
					</Popover.Backdrop>
				{/if}
				<Popover.Positioner
					id="outer-positioner"
					anchor={anchored ? anchor : undefined}
					{sideOffset}
					{align}
					{disableAnchorTracking}
				>
					{#snippet children({ state })}
						<text id="positioner-state">{state.side} {state.align}</text>
						<Popover.Popup>
							{#snippet children({ state })}
								<text id="popup-state">{state.open ? "open" : "closed"}</text>
								<Popover.Arrow id="outer-arrow">
									{#snippet children({ state })}
										<text id="arrow-state">{state.side}</text>
									{/snippet}
								</Popover.Arrow>
								<Popover.Title id="title"><text>Title</text></Popover.Title>
								<Popover.Description id="description"><text>Text</text></Popover.Description>
								<Popover.Viewport>
									{#snippet children({ state })}
										<text
											id="viewport-state"
											{@attach () => untrack(() => void contents.push(`${payload}`))}
											>{`${payload}:${state.transitioning}:${state.activationDirection}`}</text
										>
									{/snippet}
								</Popover.Viewport>
								<Popover.Close id="close"><text>Close</text></Popover.Close>
								<Popover.Close id="close-off" disabled><text>Off</text></Popover.Close>
								<PopoverIds />
							{/snippet}
						</Popover.Popup>
					{/snippet}
				</Popover.Positioner>
			</Popover.Portal>
		{/snippet}
	</Popover.Root>

	<view
		id="anchor"
		{@attach (node) => {
			anchor = node;
			return () => (anchor = null);
		}}><text>Anchor</text></view
	>
	<view id="outside"><text>Outside</text></view>
</scroll-view>
