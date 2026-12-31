<script lang="ts">
	import {
		Select,
		type SelectRootActions,
		type SelectRootProps,
		type SelectTriggerProps,
	} from "../../../../src/index.js";

	let {
		told,
		root = {},
		trigger = {},
		open = $bindable(),
		value = $bindable(),
		keepMounted = false,
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		root?: Partial<SelectRootProps<unknown, boolean>>;
		trigger?: Partial<SelectTriggerProps>;
		open?: boolean;
		value?: unknown;
		/** Whether the marks of items that aren't chosen stay. */
		keepMounted?: boolean;
	} = $props();

	let actions: SelectRootActions | undefined = $state();
	export const unmount = () => actions?.unmount();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Select.Root bind:this={actions} bind:open bind:value {...root}>
		<Select.Trigger id="trigger" {...trigger}>
			{#snippet children({ state })}
				<text>Size{tell("Trigger", state)}</text>
				<Select.Value id="value" placeholder="Pick a size">
					{#snippet render({ props, state: of })}
						<text {...props}>{tell("Value", of)}{of.placeholder ? "no size" : "a size"}</text>
					{/snippet}
				</Select.Value>
				<Select.Icon id="icon">
					{#snippet children({ state: of })}
						{tell("Icon", of)}{of.open ? "open" : "closed"}
					{/snippet}
				</Select.Icon>
			{/snippet}
		</Select.Trigger>
		<Select.Icon id="default icon" />
		<Select.Portal>
			<Select.Backdrop>
				{#snippet children({ state })}<text>{tell("Backdrop", state)}</text>{/snippet}
			</Select.Backdrop>
			<Select.Positioner sideOffset={1}>
				{#snippet children({ state })}
					<text>{tell("Positioner", state)}</text>
					<Select.Popup id="popup">
						{#snippet children({ state: of })}
							<text>{tell("Popup", of)}</text>
							{#each ["small", "large"] as size (size)}
								<Select.Item id={`item ${size}`} value={size} flexDirection="row">
									<Select.ItemText>{size}</Select.ItemText>
									<Select.ItemIndicator id={`mark ${size}`} {keepMounted}>
										{#snippet children({ state: mark })}
											<text>{tell(`mark ${size}`, mark)}{mark.selected ? "on" : "off"}</text>
										{/snippet}
									</Select.ItemIndicator>
								</Select.Item>
							{/each}
							<Select.Separator id="separator">
								{#snippet children({ state: line })}
									<text>{tell("Separator", line)}--</text>
								{/snippet}
							</Select.Separator>
							<Select.Arrow>
								{#snippet children({ state: at })}<text>{tell("Arrow", at)}</text>{/snippet}
							</Select.Arrow>
						{/snippet}
					</Select.Popup>
				{/snippet}
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</box>
