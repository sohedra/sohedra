<!-- A field in a plain `<form>` (no Sohedra Form), with a bound value. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import FieldErrors, { type ErrorSpec } from "./field-errors.svelte";

	let {
		initial,
		root = {},
		control = {},
		submitButton = "enabled",
		extraInput = false,
		onSubmit,
		onValueChange,
		errors = [],
	}: {
		initial?: string;
		root?: Record<string, unknown>;
		control?: Record<string, unknown>;
		submitButton?: "enabled" | "disabled" | "none";
		/** Adds a second text input, so that Enter doesn't submit the form implicitly. */
		extraInput?: boolean;
		onSubmit?: (event: SubmitEvent) => void;
		onValueChange?: (value: string) => void;
		errors?: ErrorSpec[];
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
</script>

<form
	data-testid="form"
	onsubmit={(event) => {
		event.preventDefault();
		onSubmit?.(event);
	}}
>
	<Field.Root data-testid="root" {...root}>
		<Field.Control data-testid="control" {...control} {onValueChange} bind:value />
		<FieldErrors {errors} />
	</Field.Root>
	{#if extraInput}
		<input data-testid="extra" />
	{/if}
	{#if submitButton !== "none"}
		<button type="submit" disabled={submitButton === "disabled"}>submit</button>
	{/if}
	<button type="reset">reset</button>
</form>
<output data-testid="value">{String(value)}</output>
