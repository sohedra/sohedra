<!-- An address in an app's own look, with a note after it: alone, or in a form. -->
<script lang="ts">
	import {
		Button,
		Field,
		Fieldset,
		Form,
		type FieldControlProps,
		type FieldErrorProps,
		type FieldRootActions,
		type FieldRootProps,
		type FieldRootState,
		type FormActions,
		type FormProps,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		inForm = false,
		form = {},
		fieldset = {},
		field = {},
		control = {},
		error = {},
		message,
		value = $bindable(),
		mounted = true,
		fieldMounted = true,
	}: {
		log?: string[];
		inForm?: boolean;
		form?: Partial<FormProps>;
		fieldset?: { disabled?: boolean };
		field?: Partial<FieldRootProps>;
		control?: Partial<FieldControlProps>;
		error?: Partial<FieldErrorProps>;
		/** The error's own words. */
		message?: string;
		value?: string | number | null;
		/** Whether the text field is there. */
		mounted?: boolean;
		fieldMounted?: boolean;
	} = $props();

	let formActions: FormActions | undefined = $state();
	let fieldActions: FieldRootActions | undefined = $state();
	export const validate = () => fieldActions?.validate();
	export const reset = () => formActions?.reset();
	export const submit = () => formActions?.submit();
	/** The value the app holds now. */
	export const heldValue = () => value;
</script>

{#snippet ownWords()}{message}{/snippet}

{#snippet address()}
	{#if fieldMounted}
		<Field.Root bind:this={fieldActions} {...field}>
			{#snippet children({ state }: { state: FieldRootState })}
				<Field.Label id="label">
					{#snippet children({ state })}
						<text id="label says">{stateWords(state)}</text>
					{/snippet}
				</Field.Label>
				{#if mounted}
					<Field.Control
						id="address"
						bind:value
						{...control}
						onValueChange={(next, details) => {
							log.push(`${next}:${details.reason}`);
							control.onValueChange?.(next, details);
						}}
					>
						{#snippet render({ props, state })}
							<box border height={3} width={24} borderColor={state.focused ? "cyan" : "gray"}>
								<input {...props} backgroundColor={state.valid === false ? "red" : "black"} />
							</box>
							<text id="control says">{stateWords(state)}</text>
						{/snippet}
					</Field.Control>
				{/if}
				<Field.Description>
					{#snippet children({ state })}
						<text id="description says">{stateWords(state)}</text>
					{/snippet}
				</Field.Description>
				<Field.Error id="error" {...error} children={message ? ownWords : undefined} />
				<text id="field says">{stateWords(state)}</text>
			{/snippet}
		</Field.Root>
	{/if}
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	{#if inForm}
		<Form
			bind:this={formActions}
			{...form}
			onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}
		>
			<Fieldset.Root {...fieldset}>{@render address()}</Fieldset.Root>
			<Button id="submit" type="submit"><text>Send</text></Button>
			<Button id="reset" type="reset"><text>Start over</text></Button>
		</Form>
	{:else}
		{@render address()}
	{/if}
	<input id="elsewhere" width={10} />
</box>
