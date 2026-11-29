<!--
  A checkbox in a Field.Root in Sohedra's Form, with a Field.Error, an optional Field.Description,
  and Submit and Reset buttons. A submit that gets through is prevented and reported through
  `onSubmit`.
-->
<script lang="ts">
	import type { CheckboxRootProps } from "#lib/components/checkbox/index.js";
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	import CheckboxDemo from "./checkbox-demo.svelte";

	let {
		errors,
		onSubmit,
		root = {},
		control = {},
		error = {},
		errorText,
		description = false,
	}: {
		errors?: Form.Props["errors"];
		onSubmit?: (event: SubmitEvent) => void;
		root?: Field.Root.Props;
		control?: CheckboxRootProps;
		error?: Field.Error.Props;
		/** Content shown instead of the field's error message. */
		errorText?: string;
		description?: boolean;
	} = $props();
</script>

<Form
	{errors}
	onsubmit={(event) => {
		event.preventDefault();
		onSubmit?.(event);
	}}
>
	<Field.Root data-testid="field" {...root}>
		<CheckboxDemo data-testid="checkbox" {...control} />
		{#if description}
			<Field.Description data-testid="description">Choose a setting</Field.Description>
		{/if}
		{#if errorText !== undefined}
			<Field.Error data-testid="error" {...error}>{errorText}</Field.Error>
		{:else}
			<Field.Error data-testid="error" {...error} />
		{/if}
	</Field.Root>
	<button type="submit">Submit</button>
	<button type="reset">Reset</button>
</Form>
