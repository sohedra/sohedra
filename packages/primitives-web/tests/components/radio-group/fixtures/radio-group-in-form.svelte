<!--
  The demo group in Sohedra's Form (`form`) or a native `<form>`, in a Field when `field` is given,
  with Submit, Reset (`reset`) and an external form before it; every submit is prevented.
-->
<script lang="ts">
	import { Form } from "#lib/components/form/index.js";

	import RadioGroupDemo from "./radio-group-demo.svelte";
	import RadioGroupInField, { type RadioGroupInFieldProps } from "./radio-group-in-field.svelte";

	let {
		form,
		nativeForm,
		externalForm = false,
		nativeFieldset = false,
		reset = false,
		...rest
	}: RadioGroupInFieldProps & {
		form?: Record<string, unknown>;
		nativeForm?: Record<string, unknown>;
		/** An empty `<form id="external-form">` before the form. */
		externalForm?: boolean;
		/** A native `<fieldset>` around the group. */
		nativeFieldset?: { disabled: boolean } | false;
		reset?: boolean;
	} = $props();

	let inField: ReturnType<typeof RadioGroupInField> | undefined = $state();
	let demoGroup: ReturnType<typeof RadioGroupDemo> | undefined = $state();

	export function validateField() {
		inField?.validateField();
	}

	export function getInputRef() {
		return (rest.field ? inField?.getInputRef() : demoGroup?.getInputRef()) ?? null;
	}
</script>

<svelte:window onsubmit={(event) => event.preventDefault()} />

{#snippet fields()}
	{#if rest.field}
		<RadioGroupInField bind:this={inField} {...rest} />
	{:else}
		<RadioGroupDemo bind:this={demoGroup} {...rest} />
	{/if}
{/snippet}

{#snippet content()}
	{#if nativeFieldset}
		<fieldset disabled={nativeFieldset.disabled}>{@render fields()}</fieldset>
	{:else}
		{@render fields()}
	{/if}
	<button type="submit">Submit</button>
	{#if reset}
		<button type="reset">Reset</button>
	{/if}
{/snippet}

{#if externalForm}
	<form id="external-form"></form>
{/if}
{#if form}
	<Form {...form}>{@render content()}</Form>
{:else}
	<form {...nativeForm}>{@render content()}</form>
{/if}
