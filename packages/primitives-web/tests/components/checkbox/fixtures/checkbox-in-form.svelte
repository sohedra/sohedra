<!--
  A checkbox in a plain `<form>` with Submit and Reset, sized for a real pointer; a submit is prevented
  and reported (`onFormSubmit`). `form` puts the checkbox outside the form.
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/checkbox-types.js";

	let {
		form,
		binding,
		initial,
		get = () => false,
		set = () => {},
		nativeCheckbox,
		onFormSubmit,
		onFormReset,
		style = "display: inline-block; width: 16px; height: 16px",
		...rest
	}: {
		/** Binds `checked` to a `$state` starting at `initial`, or to `get` and `set`. */
		binding?: "state" | "function";
		initial?: boolean;
		get?: () => boolean;
		set?: (value: boolean) => void;
		/** Adds a native checkbox of this name to the form. */
		nativeCheckbox?: string;
		onFormSubmit?: (event: SubmitEvent) => void;
		onFormReset?: (event: Event) => void;
	} & CheckboxRootProps = $props();

	// svelte-ignore state_referenced_locally
	let checked = $state(initial);

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onFormSubmit?.(event);
	}
</script>

{#snippet control()}
	{#if binding === "state"}
		<CheckboxRoot bind:checked {form} {style} {...rest} />
	{:else if binding === "function"}
		<CheckboxRoot bind:checked={get, set} {form} {style} {...rest} />
	{:else}
		<CheckboxRoot {form} {style} {...rest} />
	{/if}
{/snippet}

<form id={form} onsubmit={handleSubmit} onreset={onFormReset}>
	{#if !form}
		{@render control()}
	{/if}
	{#if nativeCheckbox}
		<input type="checkbox" name={nativeCheckbox} />
	{/if}
	<button type="submit">Submit</button>
	<button type="reset">Reset</button>
</form>
{#if form}
	{@render control()}
{/if}
<!-- Outside the form: an `<output>` inside it would be reset too. -->
<span data-testid="bound">{String(checked)}</span>
