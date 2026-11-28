<!--
  Inputs as a page renders them: one in a Field with its label, and one on its own, named by
  `aria-label`. Both get the props passed.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Input } from "#lib/components/input/index.js";

	let { disabled }: { disabled?: boolean } = $props();
</script>

<Field.Root name="city">
	<Field.Label>City</Field.Label>
	<Input defaultValue="Ankara" {disabled} />
</Field.Root>
<Input aria-label="Search" {disabled} />
