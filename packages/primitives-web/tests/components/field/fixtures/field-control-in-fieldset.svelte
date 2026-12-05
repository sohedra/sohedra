<!--
  A Field.Control directly in a Fieldset.Root, with no Field around it.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<Field.Control aria-label="Name" />
</Fieldset.Root>
