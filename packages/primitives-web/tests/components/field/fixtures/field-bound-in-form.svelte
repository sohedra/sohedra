<!--
  A Field.Control in a plain `<form>` or a Form, bound to `initial`, with the submit button a case
  needs: the in-form demo has a Form only, an unbound control and an enabled submit button. A
  submit that gets through is prevented and reported to `onSubmit`.
-->
<script lang="ts">
	import {
		Field,
		type FieldControlProps,
		type FieldRootProps,
	} from "#lib/components/field/index.js";
	import { Form, type FormProps } from "#lib/components/form/index.js";

	let {
		plain = false,
		initial,
		errors,
		root = {},
		control = {},
		submitButton = "enabled",
		extraInput = false,
		clearOnKeyDown = false,
		withError = false,
		onSubmit,
	}: {
		/** A plain `<form>` instead of a Form. */
		plain?: boolean;
		/** The bound value; a plain form always binds, a Form only when this is given. */
		initial?: string;
		errors?: FormProps["errors"];
		root?: FieldRootProps;
		control?: FieldControlProps;
		submitButton?: "enabled" | "disabled" | "none";
		/** Adds a second text input, so that Enter doesn't submit the form implicitly. */
		extraInput?: boolean;
		/** Empties the value from the Form's own `onkeydown`. */
		clearOnKeyDown?: boolean;
		withError?: boolean;
		onSubmit?: (event: SubmitEvent) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
	const bound = $derived(plain || initial !== undefined);

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onSubmit?.(event);
	}
</script>

{#snippet content()}
	<Field.Root data-testid="root" {...root}>
		{#if bound}
			<Field.Control data-testid="control" {...control} bind:value />
		{:else}
			<Field.Control data-testid="control" {...control} />
		{/if}
		{#if withError}
			<Field.Error data-testid="error" />
		{/if}
	</Field.Root>
	{#if extraInput}
		<input data-testid="extra" />
	{/if}
	{#if submitButton !== "none"}
		<button type="submit" disabled={submitButton === "disabled"}>Submit</button>
	{/if}
	<button type="reset">Reset</button>
{/snippet}

{#if plain}
	<form data-testid="form" onsubmit={handleSubmit}>{@render content()}</form>
{:else}
	<Form
		data-testid="form"
		{errors}
		onsubmit={handleSubmit}
		onkeydown={() => {
			if (clearOnKeyDown) {
				value = "";
			}
		}}
	>
		{@render content()}
	</Form>
{/if}
<output data-testid="value">{String(value)}</output>
