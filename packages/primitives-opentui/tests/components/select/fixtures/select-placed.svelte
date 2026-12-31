<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		DirectionProvider,
		Select,
		type SelectPositionerProps,
		type SelectRootProps,
		type SelectTriggerState,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		left = 16,
		top = 4,
		width = 6,
		direction = "ltr",
		root = {},
		positioner = {},
		arrow = false,
		anchored = false,
		rows = 2,
		hasList = false,
		hasTrigger = true,
	}: {
		log?: string[];
		left?: number;
		top?: number;
		/** The trigger's width. */
		width?: number;
		direction?: TextDirection;
		root?: Partial<SelectRootProps<string>>;
		positioner?: Partial<SelectPositionerProps>;
		arrow?: boolean;
		/** Whether the popup is placed against the summary at 2, 1 instead of its trigger. */
		anchored?: boolean;
		/** How many plans there are. */
		rows?: number;
		/** Whether the plans are in a Select.List. */
		hasList?: boolean;
		hasTrigger?: boolean;
	} = $props();

	let summary: OpenTUIElement | null = $state.raw(null);
</script>

{#snippet plans()}
	{#each { length: rows }, index (index)}
		<Select.Item id={`item ${index}`} value={`${index}`} flexShrink={0}>
			<Select.ItemText>Plan {index}</Select.ItemText>
		</Select.Item>
	{/each}
{/snippet}

<box width="100%" height="100%">
	<box id="summary" bind:this={summary} position="absolute" left={2} top={1}>
		<text>Summary</text>
	</box>
	<DirectionProvider {direction}>
		<Select.Root {...root}>
			{#if hasTrigger}
				<Select.Trigger id="trigger" position="absolute" {left} {top} {width} height={1}>
					{#snippet children({ state }: { state: SelectTriggerState })}
						<text id="says">{state.popupSide ?? "none"}</text>
					{/snippet}
				</Select.Trigger>
			{/if}
			<Select.Portal>
				<Select.Positioner id="positioner" anchor={anchored ? summary : undefined} {...positioner}>
					{#snippet children({ state })}
						<Select.Popup id="popup" width={8}>
							<text id="place" flexShrink={0}>{state.side.replace("inline", "i")}</text>
							{#if hasList}
								<Select.List id="list">{@render plans()}</Select.List>
							{:else}
								{@render plans()}
							{/if}
							{#if arrow}
								<Select.Arrow id="arrow" width={1} height={1}>
									{#snippet children({ state: at })}
										<text>{at.uncentered ? "x" : "^"}</text>
									{/snippet}
								</Select.Arrow>
							{/if}
						</Select.Popup>
					{/snippet}
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</DirectionProvider>
</box>
