<!--
  A fieldset as a page renders it: a legend "Billing" over two fields, and a nested fieldset with
  its own legend "Shipping". Both fieldsets get the props passed.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let { disabled }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<Fieldset.Legend>Billing</Fieldset.Legend>
	<Field.Root name="name">
		<Field.Label>Name</Field.Label>
		<Field.Control />
	</Field.Root>
	<Fieldset.Root {disabled}>
		<Fieldset.Legend>Shipping</Fieldset.Legend>
		<Field.Root name="street">
			<Field.Label>Street</Field.Label>
			<Field.Control />
		</Field.Root>
	</Fieldset.Root>
</Fieldset.Root>
