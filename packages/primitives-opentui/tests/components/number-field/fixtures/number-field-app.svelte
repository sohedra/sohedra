<script lang="ts">
	import type { ComponentProps } from "svelte";

	import {
		Button,
		Field,
		Fieldset,
		Form,
		type FieldRootProps,
		type FieldRootState,
		type FormActions,
		type FormProps,
	} from "../../../../src/index.js";
	import AmountField from "./amount-field.svelte";

	let {
		log = [],
		value: given,
		accepts = () => true,
		form = {},
		fieldset = {},
		field = { name: "amount" },
		inField = true,
		mounted = true,
		...amount
	}: Omit<ComponentProps<typeof AmountField>, "form"> & {
		log?: string[];
		/** Whether the app takes a value the field writes. */
		accepts?: (next: number | null | undefined) => boolean;
		form?: Partial<FormProps>;
		fieldset?: { disabled?: boolean };
		field?: Partial<FieldRootProps>;
		inField?: boolean;
		mounted?: boolean;
	} = $props();

	const givenNow = $derived(given);
	let value = $derived(givenNow);

	let actions: FormActions | undefined = $state();
	export const reset = () => actions?.reset();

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

{#snippet amountField()}
	{#if mounted}
		<AmountField
			bind:value={() => value, (next) => void (accepts(next) && (value = next))}
			{...amount}
			onValueChange={(next, details) => {
				log.push(`${next}:${details.reason}`);
				amount.onValueChange?.(next, details);
			}}
			onValueCommitted={(next, details) => {
				log.push(`commit ${next}:${details.reason}`);
				amount.onValueCommitted?.(next, details);
			}}
		/>
	{/if}
{/snippet}

<scrollbox id="page" width="100%" height="100%">
	<Form
		bind:this={actions}
		alignItems="flex-start"
		{...form}
		onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}
	>
		<Fieldset.Root {...fieldset}>
			{#if inField}
				<Field.Root {...field}>
					{#snippet children({ state }: { state: FieldRootState })}
						<Field.Label id="label"><text>How much</text></Field.Label>
						{@render amountField()}
						{#if form.errors}
							<Field.Error id="error" />
						{:else}
							<Field.Error id="error" match="valueMissing">Enter an amount</Field.Error>
							<Field.Error id="error" match="rangeOverflow">Too much</Field.Error>
							<Field.Error id="error" match="rangeUnderflow">Too little</Field.Error>
							<Field.Error id="error" match="stepMismatch">Not a whole step</Field.Error>
							<Field.Error id="error" match="customError" />
						{/if}
						<text id="field says">{words(state) || "-"}</text>
					{/snippet}
				</Field.Root>
			{:else}
				{@render amountField()}
			{/if}
		</Fieldset.Root>
		<Field.Root name="note"><Field.Control id="note" width={10} /></Field.Root>
		<Button id="submit" type="submit"><text>Order</text></Button>
		<Button id="reset" type="reset"><text>Start over</text></Button>
	</Form>
	<text id="value">{value === undefined ? "undefined" : String(value)}</text>
	<box height={30}></box>
</scrollbox>
