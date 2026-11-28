<!-- A Field.Root with a Field.Control and a Field.Error, in a Sohedra Form. -->
<script lang="ts">
	import type { FormErrors } from "@sohedra/primitives-core/foundation/form";

	import { Field } from "#lib/components/field/index.js";

	import FormFixture from "./field-form-shell.svelte";

	let {
		errors = {},
		root = {},
		control = {},
	}: {
		errors?: FormErrors;
		root?: Record<string, unknown>;
		control?: Record<string, unknown>;
	} = $props();
</script>

<FormFixture {errors}>
	<Field.Root data-testid="root" name="email" {...root}>
		<Field.Control data-testid="control" {...control} />
		<Field.Error data-testid="error" />
	</Field.Root>
</FormFixture>
