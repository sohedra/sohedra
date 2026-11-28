<!-- Inputs as a page renders them, for the axe checks: named by Field.Label, by `aria-label`, and
  in an invalid field. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Input } from "#lib/components/input/index.js";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Field.Root>
	<Field.Label>Name</Field.Label>
	<Input {disabled} />
</Field.Root>
<Input aria-label="Search" type="search" {disabled} />
<Field.Root invalid>
	<Field.Label>City</Field.Label>
	<Input {disabled} />
	<Field.Error match>Required.</Field.Error>
</Field.Root>
