<!-- A form of named text fields, each in the app's own field, with a switch when it is asked for. -->
<script lang="ts" module>
	import type { FieldControlProps, FieldRootProps } from "../../../../src/index.js";

	export interface Entry {
		/** The id of its text field. */
		id: string;
		field?: Partial<FieldRootProps>;
		control?: Partial<FieldControlProps>;
	}
</script>

<script lang="ts">
	import {
		Button,
		Field,
		Form,
		Input,
		Switch,
		type ButtonProps,
		type FormActions,
		type FormProps,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		form = {},
		entries,
		terms = false,
		buttons = [{}],
		first = null,
	}: {
		log?: string[];
		form?: Partial<FormProps>;
		entries: Entry[];
		/** Whether there is a switch that must be on. */
		terms?: boolean;
		/** The submit buttons: `submit`, then `submit 1` and so on. */
		buttons?: Partial<ButtonProps>[];
		/** Another submit button, before the fields. */
		first?: Partial<ButtonProps> | null;
	} = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
	export const reset = () => actions?.reset();
	export const validate = (name?: string) => actions?.validate(name);
</script>

<Form
	bind:this={actions}
	{...form}
	onFormSubmit={(values, details) => {
		log.push(JSON.stringify(values));
		form.onFormSubmit?.(values, details);
	}}
>
	{#if first}
		<Button id="first" {...first} type="submit"><text>Save</text></Button>
	{/if}
	{#each entries as { id, field, control } (id)}
		<Field.Root {...field}>
			{#snippet children({ state })}
				<box flexDirection="row" gap={1}>
					<Field.Label width={8}><text>{id}</text></Field.Label>
					<Input {id} width={12} {...control} />
					<text id={`${id} says`}>{stateWords(state)}</text>
				</box>
				<Field.Error id={`${id} error`} />
			{/snippet}
		</Field.Root>
	{/each}
	{#if terms}
		<Field.Root name="terms">
			<Switch.Root id="terms" required><text>Terms</text></Switch.Root>
			<Field.Error id="terms error" match="valueMissing">Accept the terms</Field.Error>
		</Field.Root>
	{/if}
	{#each buttons as button, index (index)}
		<Button id={index === 0 ? "submit" : `submit ${index}`} type="submit" {...button}>
			<text>Send</text>
		</Button>
	{/each}
	<Button id="reset" type="reset"><text>Start over</text></Button>
</Form>
<input id="elsewhere" width={10} />
