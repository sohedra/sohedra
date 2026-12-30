<script lang="ts">
	import {
		Tooltip,
		type TooltipRootActions,
		type TooltipRootProps,
	} from "../../../../src/index.js";

	let {
		told,
		root = {},
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		root?: Partial<TooltipRootProps>;
	} = $props();

	let actions: TooltipRootActions | undefined = $state();
	export const unmount = () => actions?.unmount();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Tooltip.Provider delay={0} timeout={400}>
		<box flexDirection="row" gap={4} marginTop={4}>
			<Tooltip.Root bind:this={actions} {...root}>
				<Tooltip.Trigger id="trigger">
					{#snippet children({ state })}<text>Info{tell("Trigger", state)}</text>{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Portal>
					<Tooltip.Positioner align="start" sideOffset={1}>
						{#snippet children({ state })}
							<text>{tell("Positioner", state)}</text>
							<Tooltip.Popup id="popup">
								{#snippet children({ state: of })}
									<text>{tell("Popup", of)}</text>
									<Tooltip.Viewport>
										{#snippet children({ state: view })}
											<text>text{tell("Viewport", view)}</text>
										{/snippet}
									</Tooltip.Viewport>
									<Tooltip.Arrow>
										{#snippet children({ state: at })}<text>{tell("Arrow", at)}</text>{/snippet}
									</Tooltip.Arrow>
								{/snippet}
							</Tooltip.Popup>
						{/snippet}
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
			<Tooltip.Root>
				<Tooltip.Trigger id="next"><text>Next</text></Tooltip.Trigger>
			</Tooltip.Root>
		</box>
	</Tooltip.Provider>
</box>
