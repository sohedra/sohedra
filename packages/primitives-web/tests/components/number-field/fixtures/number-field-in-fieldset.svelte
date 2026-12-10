<!--
  The NumberField demo (`defaultValue` 5) directly in a Fieldset.Root, with no Field around it.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";

	import NumberFieldDemo from "./number-field-demo.svelte";

	let { disabled = false }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<NumberFieldDemo defaultValue={5} groupProps={{ "data-testid": "group" }} />
</Fieldset.Root>
