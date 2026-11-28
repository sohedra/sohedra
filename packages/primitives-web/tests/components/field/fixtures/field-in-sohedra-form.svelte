<!--
  A field in a Sohedra Form (see field-form-shell.svelte): Field.Root with a Field.Control, Field.Error parts
  and an optional Field.Validity.
-->
<script lang="ts">
	import type { FormErrors } from "@sohedra/primitives-core/foundation/form";

	import { Field } from "#lib/components/field/index.js";

	import FieldErrors, { type ErrorSpec } from "./field-errors.svelte";
	import FormFixture from "./field-form-shell.svelte";
	import ValidityReport from "./field-validity-report.svelte";

	let {
		formErrors = {},
		root = {},
		control = {},
		errors = [],
		onValidity,
	}: {
		/** The form's `errors`. */
		formErrors?: FormErrors;
		root?: Record<string, unknown>;
		control?: Record<string, unknown>;
		errors?: ErrorSpec[];
		/** Renders a Field.Validity reporting to this callback. */
		onValidity?: (state: Field.Validity.State) => void;
	} = $props();
</script>

<FormFixture errors={formErrors}>
	<Field.Root data-testid="root" {...root}>
		<Field.Control data-testid="control" {...control} />
		<FieldErrors {errors} />
		{#if onValidity}
			<ValidityReport {onValidity} />
		{/if}
	</Field.Root>
</FormFixture>
