<script lang="ts">
	import {
		DirectionProvider,
		type TextDirection,
		Tooltip,
		type TooltipPositionerProps,
	} from "../../../../src/index.js";

	let {
		left = 16,
		top = 4,
		width = 6,
		direction = "ltr",
		positioner = {},
	}: {
		log?: string[];
		left?: number;
		top?: number;
		/** The trigger's width. */
		width?: number;
		direction?: TextDirection;
		positioner?: Partial<TooltipPositionerProps>;
	} = $props();
</script>

<box width="100%" height="100%">
	<DirectionProvider {direction}>
		<Tooltip.Root>
			<Tooltip.Trigger id="trigger" delay={0} position="absolute" {left} {top} {width} height={1}
				><text>Save</text></Tooltip.Trigger
			>
			<Tooltip.Portal>
				<Tooltip.Positioner sideOffset={1} {...positioner}>
					<Tooltip.Popup id="popup" width={8}>
						{#snippet children({ state })}
							<text id="place">{state.side}</text>
							<Tooltip.Arrow id="arrow" width={1} height={1}>
								{#snippet children({ state: at })}
									<text>{at.uncentered ? "x" : at.side === "top" ? "v" : "^"}</text>
								{/snippet}
							</Tooltip.Arrow>
						{/snippet}
					</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	</DirectionProvider>
</box>
