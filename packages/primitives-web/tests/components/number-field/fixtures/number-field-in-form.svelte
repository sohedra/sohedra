<!--
  A number field (a Root of every other prop with the Input, or the demo with `full`) in a plain
  `<form data-testid="form">` with Submit and Reset; an empty form `other` beside it for `form`.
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
		/** Wraps the field in a Field.Root (`data-testid="field"`) with a Field.Error (`error`). */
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
