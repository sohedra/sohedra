<!--
  A number field in a plain `<form data-testid="form">` with Submit and Reset buttons; submitting is
  prevented and reported through `onFormSubmit`. A second, empty form with the id `other` sits
  beside it, for a field whose `form` prop names it, with its own "Submit other" button.
  - The Root takes every other prop and holds the Input, or the whole demo with `full`.
  - `field`: wraps it in a Field.Root (`data-testid="field"`) with these props and a Field.Error
    (`data-testid="error"`).
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { NumberField, type NumberFieldRootProps } from "#lib/components/number-field/index.js";

	import NumberFieldDemo from "./number-field-demo.svelte";

	let {
		onFormSubmit,
		onOtherSubmit,
		full = false,
		field,
		...rest
	}: {
		onFormSubmit?: (event: SubmitEvent) => void;
		onOtherSubmit?: (event: SubmitEvent) => void;
		full?: boolean;
		field?: Field.Root.Props;
	} & NumberFieldRootProps = $props();

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onFormSubmit?.(event);
	}

	function handleOtherSubmit(event: SubmitEvent) {
		event.preventDefault();
		onOtherSubmit?.(event);
	}
</script>

{#snippet control()}
	{#if full}
		<NumberFieldDemo {...rest} />
	{:else}
		<NumberField.Root {...rest}>
			<NumberField.Input aria-label="Amount" />
		</NumberField.Root>
	{/if}
{/snippet}

<form id="other" onsubmit={handleOtherSubmit}></form>
<form data-testid="form" onsubmit={handleSubmit}>
	{#if field}
		<Field.Root data-testid="field" {...field}>
			{@render control()}
			<Field.Error data-testid="error" />
		</Field.Root>
	{:else}
		{@render control()}
	{/if}
	<button type="submit">Submit</button>
	<button type="reset">Reset</button>
</form>
<button type="submit" form="other">Submit other</button>
