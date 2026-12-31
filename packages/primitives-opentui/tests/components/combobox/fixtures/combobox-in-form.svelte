<script lang="ts">
	import {
		Button,
		Combobox,
		Field,
		Fieldset,
		Form,
		type ComboboxRootProps,
		type ComboboxTriggerState,
		type FieldRootProps,
		type FieldRootState,
		type FormActions,
		type FormProps,
	} from "../../../../src/index.js";

	type RootProps = Omit<ComboboxRootProps<unknown, boolean>, "itemToStringValue"> & {
		itemToStringValue?: (item: never) => string;
	};

	let {
		log = [],
		form = {},
		fieldset = {},
		field = { name: "size" },
		inField = true,
		root = {},
		inside = false,
		items = ["Small", "Medium", "Large"],
		value = $bindable(),
		mounted = true,
		extra = false,
		chips = false,
	}: {
		log?: string[];
		form?: Partial<FormProps>;
		fieldset?: { disabled?: boolean };
		field?: Partial<FieldRootProps>;
		/** Whether the combobox is in a Field. */
		inField?: boolean;
		root?: RootProps;
		/** Whether the input is in the popup, which the trigger opens. */
		inside?: boolean;
		items?: unknown[];
		value?: unknown;
		mounted?: boolean;
		/** A button in the popup. */
		extra?: boolean;
		/** Whether each value has a chip beside the input. */
		chips?: boolean;
	} = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
	/** The value the app holds now. */
	export const heldValue = () => value;

	const nameOf = (item: unknown) =>
		typeof item === "object" && item !== null && "label" in item ? `${item.label}` : `${item}`;
	const words = (state: FieldRootState) =>
		[
			state.disabled && "disabled",
			state.focused && "focused",
			state.touched && "touched",
			state.dirty && "dirty",
			state.filled && "filled",
			state.valid === null ? false : state.valid ? "valid" : "invalid",
		]
			.filter(Boolean)
			.join(" ");
</script>

{#snippet input()}<Combobox.Input id="input" width={12} />{/snippet}

{#snippet combobox()}
	{#if mounted}
		<Combobox.Root
			bind:value
			{items}
			{...root as ComboboxRootProps<unknown, boolean>}
			onValueChange={(next, details) => {
				log.push(`${JSON.stringify(next)}:${details.reason}`);
				root.onValueChange?.(next, details);
			}}
		>
			{#if chips}
				<Combobox.Chips>
					{#each value as string[] as each (each)}
						<Combobox.Chip id={`chip ${each}`}><text>{each}</text></Combobox.Chip>
					{/each}
					{@render input()}
				</Combobox.Chips>
			{:else if !inside}
				{@render input()}
			{/if}
			<Combobox.Trigger id="trigger">
				{#snippet children({ state }: { state: ComboboxTriggerState })}
					<Combobox.Value id="value" placeholder="Pick a size" />
					<text id="trigger says">{words(state) || "-"}</text>
				{/snippet}
			</Combobox.Trigger>
			<Combobox.Portal>
				<Combobox.Positioner side="right" align="start">
					<Combobox.Popup id="popup">
						{#if inside}{@render input()}{/if}
						<Combobox.List id="list" width={12}>
							<Combobox.Collection>
								{#snippet children(item: unknown)}
									<Combobox.Item id={`item ${nameOf(item)}`} value={item}>
										<text>{nameOf(item)}</text>
									</Combobox.Item>
								{/snippet}
							</Combobox.Collection>
						</Combobox.List>
						{#if extra}
							<Button id="extra"><text>New</text></Button>
						{/if}
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		</Combobox.Root>
	{/if}
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Form
		bind:this={actions}
		{...form}
		onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}
	>
		<Fieldset.Root {...fieldset}>
			{#if inField}
				<Field.Root {...field}>
					{#snippet children({ state }: { state: FieldRootState })}
						<Field.Label id="label"><text>Size</text></Field.Label>
						{@render combobox()}
						<Field.Error id="error" />
						<text id="field says">{words(state) || "-"}</text>
					{/snippet}
				</Field.Root>
			{:else}
				{@render combobox()}
			{/if}
		</Fieldset.Root>
		<Field.Root name="note"><Field.Control id="note" width={10} /></Field.Root>
		<Button id="submit" type="submit"><text>Order</text></Button>
		<Button id="reset" type="reset"><text>Start over</text></Button>
	</Form>
</box>
