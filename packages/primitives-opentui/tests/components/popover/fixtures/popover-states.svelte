<script lang="ts">
	import {
		Popover,
		type PopoverRootActions,
		type PopoverRootProps,
	} from "../../../../src/index.js";

	let {
		told,
		root = {},
		openOnHover = false,
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		root?: Partial<PopoverRootProps>;
		openOnHover?: boolean;
	} = $props();

	let actions: PopoverRootActions | undefined = $state();
	export const unmount = () => actions?.unmount();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Popover.Root bind:this={actions} {...root}>
		<box flexDirection="row" gap={4}>
			<Popover.Trigger id="trigger" {openOnHover} delay={0}>
				{#snippet children({ state })}<text>Info{tell("Trigger", state)}</text>{/snippet}
			</Popover.Trigger>
			<Popover.Trigger id="other"><text>Other</text></Popover.Trigger>
			<Popover.Trigger disabled>
				{#snippet children({ state })}<text>Off{tell("disabled Trigger", state)}</text>{/snippet}
			</Popover.Trigger>
		</box>
		<Popover.Portal>
			<Popover.Backdrop>
				{#snippet children({ state })}<text>{tell("Backdrop", state)}</text>{/snippet}
			</Popover.Backdrop>
			<Popover.Positioner sideOffset={1} align="start">
				{#snippet children({ state })}
					<text>{tell("Positioner", state)}</text>
					<Popover.Popup id="popup">
						{#snippet children({ state: of })}
							<text>{tell("Popup", of)}</text>
							<Popover.Viewport>
								{#snippet children({ state: view })}
									<text>text{tell("Viewport", view)}</text>
								{/snippet}
							</Popover.Viewport>
							<Popover.Arrow>
								{#snippet children({ state: at })}<text>{tell("Arrow", at)}</text>{/snippet}
							</Popover.Arrow>
						{/snippet}
					</Popover.Popup>
				{/snippet}
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</box>
