<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		DirectionProvider,
		Popover,
		type PopoverPositionerProps,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		left = 16,
		top = 4,
		width = 6,
		scrolls = false,
		direction = "ltr",
		positioner = {},
		arrow = false,
		anchored = false,
		note = "",
		keepMounted = false,
	}: {
		log?: string[];
		left?: number;
		top?: number;
		/** The trigger's width. */
		width?: number;
		/** Whether the trigger is in a list of five rows that scrolls. */
		scrolls?: boolean;
		direction?: TextDirection;
		positioner?: Partial<PopoverPositionerProps>;
		arrow?: boolean;
		/** Whether the popup is placed against the summary at 2, 1 instead of its trigger. */
		anchored?: boolean;
		/** A third line in the popup. */
		note?: string;
		keepMounted?: boolean;
	} = $props();

	let summary: OpenTUIElement | null = $state.raw(null);
</script>

{#snippet trigger()}
	<Popover.Trigger id="trigger" position="absolute" {left} {top} {width} height={1}
		><text>Help</text></Popover.Trigger
	>
{/snippet}

<box width="100%" height="100%">
	<box bind:this={summary} position="absolute" left={2} top={1}><text>Summary</text></box>
	<DirectionProvider {direction}>
		<Popover.Root>
			{#if scrolls}
				<scrollbox id="list" position="absolute" left={0} top={0} width={30} height={5}>
					<box height={12}>{@render trigger()}</box>
				</scrollbox>
			{:else}
				{@render trigger()}
			{/if}
			<Popover.Portal {keepMounted}>
				<Popover.Positioner anchor={anchored ? summary : undefined} {...positioner}>
					{#snippet children({ state })}
						<Popover.Popup id="popup" minWidth={8} backgroundColor="black">
							<text id="place">{state.side} {state.align}</text>
							<text id="hidden">{state.anchorHidden ? "hidden" : "in view"}</text>
							{#if note}<text>{note}</text>{/if}
							{#if arrow}
								<Popover.Arrow id="arrow" width={1} height={1}>
									{#snippet children({ state: at })}
										<text>{at.uncentered ? "x" : at.side === "bottom" ? "^" : "v"}</text>
									{/snippet}
								</Popover.Arrow>
							{/if}
						</Popover.Popup>
					{/snippet}
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	</DirectionProvider>
</box>
