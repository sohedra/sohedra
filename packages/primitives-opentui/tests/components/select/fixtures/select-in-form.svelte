<script lang="ts">
	import {
		Button,
		Field,
		Fieldset,
		Form,
		Select,
		type FieldRootProps,
		type FieldRootState,
		type FormActions,
		type FormProps,
		type SelectRootProps,
		type SelectTriggerProps,
		type SelectTriggerState,
	} from "../../../../src/index.js";

	type RootProps = Omit<
		SelectRootProps<unknown, boolean>,
		"itemToStringLabel" | "itemToStringValue" | "isItemEqualToValue"
	> & {
		itemToStringLabel?(item: unknown): string;
		itemToStringValue?(item: unknown): string;
		isItemEqualToValue?(item: unknown, value: unknown): boolean;
	};

	let {
		log = [],
		form = {},
		fieldset = {},
		field = { name: "size" },
		inField = true,
		root = {},
		trigger = {},
		items = [
			{ value: "s", label: "Small" },
			{ value: "m", label: "Medium" },
			{ value: "l", label: "Large" },
		],
		value = $bindable(),
		mounted = true,
		filters = false,
	}: {
		log?: string[];
		form?: Partial<FormProps>;
		fieldset?: { disabled?: boolean };
		field?: Partial<FieldRootProps>;
		/** Whether the select is in a Field. */
		inField?: boolean;
		root?: RootProps;
		trigger?: Partial<SelectTriggerProps>;
		items?: { value: unknown; label: string }[];
		value?: unknown;
		mounted?: boolean;
		/** Whether the select has a search field. */
		filters?: boolean;
	} = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
	/** The value the app holds now. */
	export const heldValue = () => value;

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

{#snippet select()}
	{#if mounted}
		<Select.Root
			bind:value
			{...root}
			onValueChange={(next, details) => {
				log.push(`${JSON.stringify(next)}:${details.reason}`);
				root.onValueChange?.(next, details);
			}}
		>
			<Select.Label id="own label"><text>Size of the shirt</text></Select.Label>
			<Select.Trigger id="trigger" {...trigger}>
				{#snippet children({ state }: { state: SelectTriggerState })}
					<Select.Value id="value" placeholder="Pick a size" />
					<text id="trigger says">{words(state) || "-"}</text>
				{/snippet}
			</Select.Trigger>
			<Select.Portal>
				<Select.Positioner side="right" align="start">
					<Select.Popup id="popup">
						{#if filters}<Select.Input id="input" width={10} />{/if}
						{#each items as item (item.value)}
							<Select.Item id={`item ${item.label}`} value={item.value} flexDirection="row">
								{#snippet children({ state })}
									<text>{state.highlighted ? "›" : " "}</text>
									<Select.ItemText>{item.label}</Select.ItemText>
									<Select.ItemIndicator><text>✓</text></Select.ItemIndicator>
								{/snippet}
							</Select.Item>
						{/each}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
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
						{#if filters}
							<Select.FilterProvider>{@render select()}</Select.FilterProvider>
						{:else}
							{@render select()}
						{/if}
						<Field.Error id="error" />
						<text id="field says">{words(state) || "-"}</text>
					{/snippet}
				</Field.Root>
			{:else}
				{@render select()}
			{/if}
		</Fieldset.Root>
		<Field.Root name="note"><Field.Control id="note" width={10} /></Field.Root>
		<Button id="submit" type="submit"><text>Order</text></Button>
		<Button id="reset" type="reset"><text>Start over</text></Button>
	</Form>
</box>
