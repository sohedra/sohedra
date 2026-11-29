<!--
  The demo group in Sohedra's Form (`form`), in a Field when `field` is given, with Submit, Reset
  (`reset`) and an empty `<form id="external-form">` before it; every submit is prevented.
-->
<script lang="ts">
	import { Form } from "#lib/components/form/index.js";

	import CheckboxGroupDemo from "./checkbox-group-demo.svelte";
	import CheckboxGroupInField, {
		type CheckboxGroupInFieldProps,
	} from "./checkbox-group-in-field.svelte";

	let {
		form = {},
		externalForm = false,
		reset = false,
		...rest
	}: CheckboxGroupInFieldProps & {
		form?: Record<string, unknown>;
		externalForm?: boolean;
		reset?: boolean;
	} = $props();

	let inField: ReturnType<typeof CheckboxGroupInField> | undefined = $state();

	export function validateField() {
		inField?.validateField();
	}
</script>

<svelte:window onsubmit={(event) => event.preventDefault()} />

{#if externalForm}
	<form id="external-form"></form>
{/if}
<Form {...form}>
	{#if rest.field}
		<CheckboxGroupInField bind:this={inField} {...rest} />
	{:else}
		<CheckboxGroupDemo {...rest} />
	{/if}
	<button type="submit">Submit</button>
	{#if reset}
		<button type="reset">Reset</button>
	{/if}
</Form>
