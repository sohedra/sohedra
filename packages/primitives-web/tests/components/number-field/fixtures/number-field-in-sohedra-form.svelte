<!--
  A number field in a Field.Root (`data-testid="field"`) in Sohedra's Form, with a Field.Error per
  `errors` entry and a Submit button (`data-testid="submit"`). A submit that gets through is
  prevented and reported through `onSubmit`.
  - `formErrors` / `onFormSubmit`: the Form's `errors` / `onFormSubmit`.
  - `serverError`: on submit, sets the Form's `errors` to this message for the field's name.
  - `field`: the Field.Root props; `input`: the NumberField.Input props.
  - `full`: the whole demo instead of a Root holding the Input.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { NumberField } from "#lib/components/number-field/index.js";
	import type {
		NumberFieldInputProps,
		NumberFieldRootProps,
	} from "#lib/components/number-field/number-field-types.js";

	import NumberFieldDemo from "./number-field-demo.svelte";
	import type { ErrorSpec } from "./number-field-in-field.svelte";

	let {
		formErrors,
		onFormSubmit,
		onSubmit,
		serverError,
		field = {},
		input = {},
		full = false,
		errors = [],
		...rest
	}: {
		formErrors?: Form.Props["errors"];
		onFormSubmit?: Form.Props["onFormSubmit"];
		onSubmit?: (event: SubmitEvent) => void;
		serverError?: string;
		field?: Field.Root.Props;
		input?: NumberFieldInputProps & Record<string, unknown>;
		full?: boolean;
		errors?: ErrorSpec[];
	} & NumberFieldRootProps = $props();

	let submittedErrors = $state<Form.Props["errors"]>();
</script>

<Form
	errors={submittedErrors ?? formErrors}
	{onFormSubmit}
	onsubmit={(event) => {
		event.preventDefault();
		if (serverError !== undefined && field.name) {
			submittedErrors = { [field.name]: serverError };
		}
		onSubmit?.(event);
	}}
>
	<Field.Root data-testid="field" {...field}>
		{#if full}
			<NumberFieldDemo {...rest} />
		{:else}
			<NumberField.Root {...rest}>
				<NumberField.Input {...input} />
			</NumberField.Root>
		{/if}
		{#each errors as error, index (index)}
			{#if error.text !== undefined}
				<Field.Error data-testid={error.testid ?? "error"} match={error.match}
					>{error.text}</Field.Error
				>
			{:else}
				<Field.Error data-testid={error.testid ?? "error"} match={error.match} />
			{/if}
		{/each}
	</Field.Root>
	<button type="submit" data-testid="submit">Submit</button>
</Form>
