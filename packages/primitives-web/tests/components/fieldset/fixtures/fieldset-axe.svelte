<!-- A fieldset as a page renders it, for the axe checks: a legend and two fields. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<Fieldset.Legend>Billing details</Fieldset.Legend>
	<Field.Root>
		<Field.Label>Company</Field.Label>
		<Field.Control />
	</Field.Root>
	<Field.Root>
		<Field.Label>Tax ID</Field.Label>
		<Field.Control />
	</Field.Root>
</Fieldset.Root>
