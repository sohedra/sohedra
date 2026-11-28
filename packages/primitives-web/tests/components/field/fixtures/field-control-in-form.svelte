<!--
  A Field.Control in a Form, its value bound from `initial`; `submitButton` and `extraInput` shape
  implicit submission, `clearOnKeyDown` empties the value from the Form's own `onkeydown`.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	let {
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
		initial?: string;
		errors?: Form.Props["errors"];
		root?: Field.Root.Props;
		control?: Field.Control.Props;
		submitButton?: "enabled" | "disabled" | "none";
		extraInput?: boolean;
		clearOnKeyDown?: boolean;
		withError?: boolean;
		onSubmit?: (event: SubmitEvent) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
</script>

<Form
	{errors}
	onsubmit={(event) => {
		event.preventDefault();
		onSubmit?.(event);
	}}
	onkeydown={() => {
		if (clearOnKeyDown) {
			value = "";
		}
	}}
>
	<Field.Root {...root}>
		{#if initial === undefined}
			<Field.Control data-testid="control" {...control} />
		{:else}
			<Field.Control data-testid="control" {...control} bind:value />
		{/if}
		{#if withError}
			<Field.Error data-testid="error" />
		{/if}
	</Field.Root>
	{#if extraInput}
		<input data-testid="extra" />
	{/if}
	{#if submitButton !== "none"}
		<button type="submit" disabled={submitButton === "disabled"}>submit</button>
	{/if}
</Form>
