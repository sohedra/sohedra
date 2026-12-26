<!--
  A popover whose parts show their state, with the props a test sets, an element to anchor it to,
  and an area outside it. `closeNow` closes it through Popover.Root's `close()`; `backdrop` adds a
  Backdrop. The Viewport logs each content it creates in `contents`.
-->
<script lang="ts">
	import type { Align } from "@sohedra/primitives-core/foundation/position";
	import type { LynxElement } from "@sohedra/svelte-lynx";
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
		onOpenChangeComplete,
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
		onOpenChangeComplete?: (open: boolean) => void;
		backdrop?: boolean;
		contents?: string[];
	} = $props();

	let root: Popover.Root.Actions | undefined = $state();
	let anchor: LynxElement | null = $state.raw(null);

	// Closes the popover through its Root once a test asks.
	$effect(() => {
		if (closeNow) root?.close();
	});
</script>

<scroll-view
	data-testid="page"
	scroll-orientation="vertical"
	onlayoutchange={keepPage}
	onscroll={keepScroll}
	onscrollend={keepScroll}
>
	<Popover.Root bind:this={root} {onOpenChange} {onOpenChangeComplete}>
		{#snippet children({ payload })}
			<text data-testid="payload">{payload ?? "none"}</text>
			<Popover.Trigger data-testid="outer-trigger" payload="from the trigger" {disabled}>
				{#snippet children({ state })}
					<text data-testid="trigger-state">{state.open ? "open" : "closed"}</text>
				{/snippet}
			</Popover.Trigger>
			<Popover.Trigger data-testid="other-trigger" payload="from the other"
				><text>Other</text></Popover.Trigger
			>
			<Popover.Portal {keepMounted}>
				{#if backdrop}
					<Popover.Backdrop data-testid="backdrop">
						{#snippet children({ state })}
							<text data-testid="backdrop-state">{state.open ? "open" : "closed"}</text>
						{/snippet}
					</Popover.Backdrop>
				{/if}
				<Popover.Positioner
					data-testid="outer-positioner"
					anchor={anchored ? anchor : undefined}
					{sideOffset}
					{align}
					{disableAnchorTracking}
				>
					{#snippet children({ state })}
						<text data-testid="positioner-state">{state.side} {state.align}</text>
						<Popover.Popup>
							{#snippet children({ state })}
								<text data-testid="popup-state">{state.open ? "open" : "closed"}</text>
								<Popover.Arrow data-testid="outer-arrow">
									{#snippet children({ state })}
										<text data-testid="arrow-state">{state.side}</text>
									{/snippet}
								</Popover.Arrow>
								<Popover.Title id="title" data-testid="title"><text>Title</text></Popover.Title>
								<Popover.Description id="description" data-testid="description"
									><text>Text</text></Popover.Description
								>
								<Popover.Viewport>
									{#snippet children({ state })}
										<text
											data-testid="viewport-state"
											{@attach () => untrack(() => void contents.push(`${payload}`))}
											>{`${payload}:${state.transitioning}:${state.activationDirection}`}</text
										>
									{/snippet}
								</Popover.Viewport>
								<Popover.Close data-testid="close"><text>Close</text></Popover.Close>
								<Popover.Close data-testid="close-off" disabled><text>Off</text></Popover.Close>
								<PopoverIds />
							{/snippet}
						</Popover.Popup>
					{/snippet}
				</Popover.Positioner>
			</Popover.Portal>
		{/snippet}
	</Popover.Root>

	<view
		data-testid="anchor"
		{@attach (node) => {
			anchor = node;
			return () => (anchor = null);
		}}><text>Anchor</text></view
	>
	<view data-testid="outside"><text>Outside</text></view>
</scroll-view>
