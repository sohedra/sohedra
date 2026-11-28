<!--
  Field.Root with a Field.Control, Field.Error parts, and an optional Field.Label,
  Field.Description and Field.Validity. With `form`, it sits in Sohedra's Form with a "submit"
  button (field-form-shell.svelte: a submit that gets through is prevented and reported to `onSubmit`).
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	import FieldCommitReader from "./field-commit-reader.svelte";
	import FieldErrors, { type ErrorSpec } from "./field-errors.svelte";
	import FormFixture from "./field-form-shell.svelte";
	import ValidityReport from "./field-validity-report.svelte";

	let {
		root = {},
		control = {},
		mounted = true,
		label,
		description,
		errors = [],
		onValidity,
		onCommit,
		form,
	}: {
		root?: Record<string, unknown>;
		control?: Record<string, unknown>;
		/** Renders a Field.Label (test id `label`) before the control with these props. */
		label?: Record<string, unknown>;
		/** Renders a Field.Description (test id `description`) after the control with these props. */
		description?: Record<string, unknown>;
		/** Whether the control is rendered. */
		mounted?: boolean;
		/** A Field.Error for each entry. */
		errors?: ErrorSpec[];
		/** Renders a Field.Validity reporting to this callback. */
		onValidity?: (state: Field.Validity.State) => void;
		/** Receives the field's `validation.commit`. */
		onCommit?: (commit: (value: unknown) => Promise<void>) => void;
		/** Renders the field in a Form with these props. */
		form?: Record<string, unknown> & { onSubmit?: (event: SubmitEvent) => void };
	} = $props();

	let fieldRoot: Field.Root.Actions | undefined = $state();

	export function validate() {
		fieldRoot?.validate();
	}
</script>

{#snippet field()}
	<Field.Root data-testid="root" {...root} bind:this={fieldRoot}>
		{#if label}
			<Field.Label data-testid="label" {...label}>Label</Field.Label>
		{/if}
		{#if mounted}
			<Field.Control data-testid="control" {...control} />
		{/if}
		{#if description}
			<Field.Description data-testid="description" {...description}>Description</Field.Description>
		{/if}
		<FieldErrors {errors} />
		{#if onValidity}
			<ValidityReport {onValidity} />
		{/if}
		{#if onCommit}
			<FieldCommitReader {onCommit} />
		{/if}
	</Field.Root>
{/snippet}

{#if form}
	<FormFixture {...form}>{@render field()}</FormFixture>
{:else}
	{@render field()}
{/if}
<button type="button" data-testid="outside">outside</button>
