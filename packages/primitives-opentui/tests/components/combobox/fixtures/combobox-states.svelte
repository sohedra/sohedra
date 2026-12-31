<script lang="ts">
	import {
		Combobox,
		Field,
		type ComboboxRootActions,
		type ComboboxRootProps,
	} from "../../../../src/index.js";

	let {
		told,
		root = {},
		open = $bindable(),
		value = $bindable(),
		chips = false,
		keepMounted = false,
		disabled = false,
	}: {
		log?: string[];
		/** By part: each state it was given. */
		told: Record<string, object[]>;
		root?: Partial<ComboboxRootProps<string, boolean>>;
		open?: boolean;
		value?: unknown;
		/** Whether each value has a chip. */
		chips?: boolean;
		/** Whether the clear button and the marks that aren't needed stay. */
		keepMounted?: boolean;
		/** Whether the parts that can be are disabled one by one. */
		disabled?: boolean;
	} = $props();

	let actions: ComboboxRootActions | undefined = $state();
	export const unmount = () => actions?.unmount();

	function tell(part: string, state: object) {
		(told[part] ??= []).push({ ...state });
		return "";
	}
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Field.Root>
		<Combobox.Root
			bind:this={actions}
			bind:open
			bind:value
			items={["Small", "Large"]}
			{...root as ComboboxRootProps<unknown, boolean>}
		>
			<Combobox.Label>
				{#snippet children({ state })}<text>{tell("Label", state)}</text>{/snippet}
			</Combobox.Label>
			<Combobox.InputGroup id="group">
				{#snippet children({ state })}
					<text>{tell("InputGroup", state)}</text>
					{#if chips}
						<Combobox.Chips>
							{#each value as string[] as each (each)}
								<Combobox.Chip>
									{#snippet children({ state: of })}
										<text>{tell("Chip", of)}</text>
										<Combobox.ChipRemove>
											{#snippet children({ state: at })}
												<text>{tell("ChipRemove", at)}x</text>
											{/snippet}
										</Combobox.ChipRemove>
									{/snippet}
								</Combobox.Chip>
							{/each}
						</Combobox.Chips>
					{/if}
					<Combobox.Input id="input" width={8} {disabled}>
						{#snippet render({ props, state: of })}
							{tell("Input", of)}<input {...props} />
						{/snippet}
					</Combobox.Input>
					<Combobox.Trigger id="trigger" {disabled}>
						{#snippet children({ state: of })}
							<text>{tell("Trigger", of)}</text>
							<Combobox.Icon id="icon" />
						{/snippet}
					</Combobox.Trigger>
					<Combobox.Clear id="clear" {keepMounted} {disabled}>
						{#snippet children({ state: of })}<text>{tell("Clear", of)}clear</text>{/snippet}
					</Combobox.Clear>
				{/snippet}
			</Combobox.InputGroup>
			<Combobox.Portal>
				<Combobox.Backdrop>
					{#snippet children({ state })}<text>{tell("Backdrop", state)}</text>{/snippet}
				</Combobox.Backdrop>
				<Combobox.Positioner sideOffset={1}>
					{#snippet children({ state })}
						<text>{tell("Positioner", state)}</text>
						<Combobox.Popup id="popup">
							{#snippet children({ state: of })}
								<text>{tell("Popup", of)}</text>
								<Combobox.List id="list" width={8}>
									{#snippet children({ state: at })}
										<text>{tell("List", at)}</text>
										<Combobox.Collection>
											{#snippet children(size: string)}
												<Combobox.Item
													id={`item ${size}`}
													value={size}
													{disabled}
													flexDirection="row"
												>
													{#snippet children({ state: item })}
														<text>{tell(`item ${size}`, item)}{size}</text>
														<Combobox.ItemIndicator id={`mark ${size}`} {keepMounted}>
															{#snippet children({ state: mark })}
																<text>
																	{tell(`mark ${size}`, mark)}{mark.selected ? "on" : "off"}
																</text>
															{/snippet}
														</Combobox.ItemIndicator>
													{/snippet}
												</Combobox.Item>
											{/snippet}
										</Combobox.Collection>
									{/snippet}
								</Combobox.List>
								<Combobox.Separator id="separator">
									{#snippet children({ state: line })}
										<text>{tell("Separator", line)}--</text>
									{/snippet}
								</Combobox.Separator>
								<Combobox.Arrow>
									{#snippet children({ state: at })}<text>{tell("Arrow", at)}</text>{/snippet}
								</Combobox.Arrow>
							{/snippet}
						</Combobox.Popup>
					{/snippet}
				</Combobox.Positioner>
			</Combobox.Portal>
		</Combobox.Root>
	</Field.Root>
</box>
